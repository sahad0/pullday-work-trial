import { addDays } from '../shared/days.ts';
import type { Sql, TransactionSql } from '../shared/db.ts';
import { loadUser, type User } from '../shared/users.ts';

const COLLECTOR_CARDS = 300;

// Clears the user's history. A seed account then gets its starting state back.
export async function resetAccount(sql: Sql, userId: string) {
  await sql.begin((tx) => rebuild(tx, userId));
}

// Runs when a seed account signs in. Its state is made relative to today, so it is rebuilt when it was
// built on an earlier day. A second sign-in on the same day changes nothing. It is also kept when a phone that
// was still signed in finished a challenge today. Only loading today's cards is not enough.
// The epoch is what `npm run setup` writes to ask for a rebuild, so that one always happens.
// This compares real days. received_at includes the debug days, so they are taken off again.
export async function resetOldSeedAccount(sql: Sql, userId: string) {
  await sql.begin(async (tx) => {
    // The lock makes a second sign-in at the same moment wait, and then see the new created_at.
    const [old] = await tx`
      select 1 from users
      where id = ${userId}
        and (created_at at time zone timezone)::date < (now() at time zone timezone)::date
        and (created_at = 'epoch' or not exists (
          select 1 from completions
          where user_id = users.id
            and request_id not like 'seed-%'
            and ((received_at - users.debug_offset_days * interval '1 day') at time zone users.timezone)::date
              = (now() at time zone users.timezone)::date
        ))
      for update`;
    if (old) await rebuild(tx, userId);
  });
}

// created_at is when this state was made. The old players among the seeds have seen the introduction.
async function rebuild(tx: TransactionSql, userId: string) {
  await tx`
    update users
    set debug_offset_days = 0, day_high_water = null, created_at = now(),
      onboarded = coalesce(seed_kind, 'new') <> 'new'
    where id = ${userId}`;
  await tx`delete from completions where user_id = ${userId}`;
  await tx`delete from user_cards where user_id = ${userId}`;
  await tx`delete from daily_issues where user_id = ${userId}`;

  const user = await loadUser(tx, userId);
  if (user.seed_kind === 'today') await addFinishedDays(tx, user, 12, addDays(user.today, -1));
  if (user.seed_kind === 'done') await addFinishedDays(tx, user, 30, user.today);
  if (user.seed_kind === 'missed') await addFinishedDays(tx, user, 40, addDays(user.today, -2));
  if (user.seed_kind === 'collector') await addCollectorCards(tx, user);
}

// Adds `count` finished days in a row, newest first, each with its own reward card.
async function addFinishedDays(tx: TransactionSql, user: User, count: number, lastDay: string) {
  const rewards = await tx<{ id: string }[]>`
    select id from cards
    left join card_images on card_id = cards.id
    where coalesce(image_ok, true)
    order by md5(${user.id} || id)
    limit ${count}`;
  if (rewards.length < count) throw new Error('Load the cards before using a seed account.');

  const completions = [];
  const userCards = [];
  for (let i = 0; i < count; i++) {
    const day = addDays(lastDay, -i);
    completions.push({
      user_id: user.id,
      day,
      request_id: `seed-${day}`,
      deck_day: day,
      answers: tx.json([]),
      completed_at_client: user.effective_now,
      timezone: user.timezone,
      reward_card_id: rewards[i].id,
    });
    userCards.push({
      user_id: user.id,
      card_id: rewards[i].id,
      acquired_day: day,
      source: 'daily',
    });
  }

  await tx`insert into completions ${tx(completions)}`;
  await tx`
    update completions
    set completed_at_client = (day + time '12:00') at time zone timezone,
      received_at = (day + time '12:00') at time zone timezone
    where user_id = ${user.id}`;
  await tx`insert into user_cards ${tx(userCards)}`;
}

// Every sixth card, the same rule as the starter's data/owned.ts.
async function addCollectorCards(tx: TransactionSql, user: User) {
  await tx`
    insert into user_cards (user_id, card_id, acquired_day, source)
    select ${user.id}, id, ${user.today}, 'seed'
    from cards
    where substring(id from 3)::int % 6 = 1
    order by id
    limit ${COLLECTOR_CARDS}`;
}
