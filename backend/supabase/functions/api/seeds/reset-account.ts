import { addDays } from '../shared/days.ts';
import type { Sql, TransactionSql } from '../shared/db.ts';
import { loadUser, type User } from '../shared/users.ts';

const COLLECTOR_CARDS = 300;

// Clears the user's history. A seed account then gets its starting state back.
export async function resetAccount(sql: Sql, userId: string) {
  await sql.begin(async (tx) => {
    await tx`
      update users
      set debug_offset_days = 0, day_high_water = null
      where id = ${userId}`;
    await tx`delete from completions where user_id = ${userId}`;
    await tx`delete from user_cards where user_id = ${userId}`;
    await tx`delete from daily_issues where user_id = ${userId}`;

    const user = await loadUser(tx, userId);
    if (user.seed_kind === 'today') await addFinishedDays(tx, user, 12, addDays(user.today, -1));
    if (user.seed_kind === 'done') await addFinishedDays(tx, user, 30, user.today);
    if (user.seed_kind === 'missed') await addFinishedDays(tx, user, 40, addDays(user.today, -2));
    if (user.seed_kind === 'collector') await addCollectorCards(tx, user);
  });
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
