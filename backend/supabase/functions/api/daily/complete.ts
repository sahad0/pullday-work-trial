import { readString, type Body } from '../shared/body.ts';
import { findCard } from '../shared/card.ts';
import { addDays, isDay } from '../shared/days.ts';
import type { Sql, TransactionSql } from '../shared/db.ts';
import { apiError, invalidRequest } from '../shared/errors.ts';
import { CARDS_PER_DAY, OFFLINE_WINDOW_DAYS, RARITIES, type Rarity } from '../shared/settings.ts';
import { loadUser } from '../shared/users.ts';
import { getDeck, pickReward } from './deck.ts';
import { currentStreak, latestCompletion, nextStreak, recomputeLaterStreaks } from './streak.ts';

const MAX_REQUEST_ID_LENGTH = 100;

type Answer = { cardId: string; guess: Rarity };

type CompleteRequest = {
  requestId: string;
  day: string;
  completedAt: string;
  answers: Answer[];
};

type Completion = { day: string; reward_card_id: string | null };

// Step 1: check the shape of the request.
export function readCompleteRequest(body: Body): CompleteRequest {
  const requestId = readString(body, 'requestId');
  if (requestId.length > MAX_REQUEST_ID_LENGTH) {
    throw invalidRequest(`requestId can be at most ${MAX_REQUEST_ID_LENGTH} characters.`);
  }

  const day = readString(body, 'day');
  if (!isDay(day)) throw invalidRequest('day must be a date like 2026-01-31.');

  const completedAt = readString(body, 'completedAt');
  if (!/^\d{4}-\d{2}-\d{2}T/.test(completedAt) || Number.isNaN(Date.parse(completedAt))) {
    throw invalidRequest('completedAt must be an ISO 8601 time.');
  }

  const answers = body.answers;
  if (!Array.isArray(answers) || answers.length !== CARDS_PER_DAY || !answers.every(isAnswer)) {
    throw invalidRequest(`answers must be ${CARDS_PER_DAY} items of { cardId, guess }.`);
  }

  return {
    requestId,
    day,
    completedAt: new Date(completedAt).toISOString(),
    answers: answers.map(({ cardId, guess }) => ({ cardId, guess })),
  };
}

function isAnswer(value: unknown): value is Answer {
  const answer = value as Answer | null;
  return typeof answer?.cardId === 'string' && RARITIES.includes(answer.guess);
}

// The step numbers match SPEC.md.
export async function completeDay(sql: Sql, userId: string, request: CompleteRequest) {
  const { requestId, day, answers, completedAt } = request;

  return sql.begin(async (tx) => {
    // Two requests at once: the second waits here until the first is saved.
    await tx`select 1 from users where id = ${userId} for update`;
    const user = await loadUser(tx, userId);

    // 2. A retry of a request we already saved gets the first result again.
    const [sameRequest] = await tx<Completion[]>`
      select day, reward_card_id from completions
      where user_id = ${userId} and request_id = ${requestId}`;
    if (sameRequest) {
      if (sameRequest.day !== day) {
        throw apiError(409, 'request_id_reused', 'This requestId was used for another day.');
      }
      return alreadyCompleted(tx, userId, user.today, sameRequest);
    }

    // 3. The day must be today, or recent enough to have been played offline.
    if (day > user.today) {
      throw apiError(422, 'day_in_future', 'This day has not started yet.');
    }
    if (day < addDays(user.today, -OFFLINE_WINDOW_DAYS)) {
      throw apiError(422, 'day_too_old', 'This day is too long ago to finish.');
    }

    // 4. The day is already finished, for example on another phone.
    const [sameDay] = await tx<Completion[]>`
      select day, reward_card_id from completions
      where user_id = ${userId} and day = ${day}`;
    if (sameDay) return alreadyCompleted(tx, userId, user.today, sameDay);

    // 5. The answers must be for this day's cards, or the day before's if midnight passed.
    const deckDay = await findDeckDay(tx, userId, day, answers);
    if (!deckDay) {
      throw apiError(422, 'cards_mismatch', 'These are not the cards for this day.');
    }

    // 6. Those cards must have been sent to this user, and not have finished another day.
    const issued = await tx`
      select 1 from daily_issues where user_id = ${userId} and day = ${deckDay}`;
    if (issued.length === 0) {
      throw apiError(422, 'not_issued', 'These cards were never downloaded.');
    }
    const usedDeck = await tx`
      select 1 from completions where user_id = ${userId} and deck_day = ${deckDay}`;
    if (usedDeck.length > 0) {
      throw apiError(422, 'deck_already_used', 'These cards already finished another day.');
    }

    // 7. Pick the reward.
    const reward = await pickReward(tx, userId, day);

    // 8. Save the finished day, the card and the streak.
    const streakAfter = nextStreak(await latestCompletion(tx, userId, day), day);
    await tx`
      insert into completions (
        user_id, day, request_id, deck_day, answers,
        completed_at_client, timezone, reward_card_id, streak_after
      ) values (
        ${userId}, ${day}, ${requestId}, ${deckDay}, ${tx.json(answers)},
        ${completedAt}, ${user.timezone}, ${reward?.id ?? null}, ${streakAfter}
      )`;
    if (reward) {
      await tx`
        insert into user_cards (user_id, card_id, acquired_day, source)
        values (${userId}, ${reward.id}, ${day}, 'daily')`;
    }
    await recomputeLaterStreaks(tx, userId, day, streakAfter);

    // 9. Finishing an older day can change today's streak, so read it again.
    const latest = await latestCompletion(tx, userId, user.today);
    return { reward, streak: currentStreak(latest, user.today), alreadyCompleted: false };
  });
}

async function alreadyCompleted(
  tx: TransactionSql,
  userId: string,
  today: string,
  completion: Completion,
) {
  const reward = completion.reward_card_id ? await findCard(tx, completion.reward_card_id) : null;
  const latest = await latestCompletion(tx, userId, today);
  return { reward, streak: currentStreak(latest, today), alreadyCompleted: true };
}

async function findDeckDay(tx: TransactionSql, userId: string, day: string, answers: Answer[]) {
  for (const deckDay of [day, addDays(day, -1)]) {
    const deck = await getDeck(tx, userId, deckDay);
    if (deck.every((card, index) => card.id === answers[index].cardId)) return deckDay;
  }
  return null;
}
