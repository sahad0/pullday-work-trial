import type { Query } from '@tanstack/react-query';

import { api } from '@/api/client';
import { ApiError, unreachable } from '@/api/errors';
import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerCompleteResponse, ServerDaily } from '@/api/types';
import { sendTimezone } from '@/features/auth/sendTimezone';
import { getUser } from '@/features/auth/session';
import { setMe } from '@/features/auth/useMe';
import { loadCollection, saveCollection } from '@/features/collection/savedCollection';
import { refreshBinder } from '@/features/collection/useBinder';
import { saveUnrevealed } from '@/features/reveal/unrevealed';
import { laterDay } from '@/utils/day';
import { getToday } from '@/utils/today';

import {
  changePendingDay,
  clearRefused,
  markRefused,
  readPending,
  removePending,
  type PendingCompletion,
} from './pending';
import { clearAnswers } from './progress';
import { loadDaily, saveDaily } from './savedDaily';

// The server looked at the finish and said no. It will say the same next time.
const REFUSED = [
  'invalid_request',
  'request_id_reused',
  'day_in_future',
  'cards_mismatch',
  'not_issued',
  'deck_already_used',
];

let sending: Promise<void> | null = null;

// Sends the finished days that are saved on the phone, oldest first. Fails when there is no clear answer:
// then they stay saved. Safe to call at any time: two calls at once share one request.
export function sendPending(): Promise<void> {
  sending ??= sendAll().finally(() => {
    sending = null;
  });
  return sending;
}

async function sendAll() {
  const userId = getUser()?.userId;
  if (!userId) return;
  // An older message goes away. A day refused below gets a new one.
  if (readPending(userId).length > 0) clearRefused(userId);
  await sendDays(userId);
  // After the finished days, because the server judges and saves them with the timezone it has. For a day
  // finished before a flight, that must be the old one.
  await sendTimezone();
  await sendDays(userId); // A day that was finished during the request above.
}

async function sendDays(userId: string) {
  let [item] = readPending(userId);
  // Each request uses the token of who is signed in now, so stop when that is no longer this user.
  while (item && getUser()?.userId === userId) {
    await sendOne(userId, item);
    // Read again: the user can finish a day while an older one is being sent.
    [item] = readPending(userId);
  }
}

async function sendOne(userId: string, item: PendingCompletion) {
  const { deckDay, ...request } = item;
  try {
    const { data } = await api.post<ServerCompleteResponse>('/daily/complete', request);
    // Another server can answer with other JSON. Only our own answer may remove the saved day.
    if (typeof data.streak !== 'number') throw unreachable();
    await showFinishedDay(userId, item.day, data);
  } catch (error) {
    if (!(error instanceof ApiError && REFUSED.includes(error.code))) throw error;
    // Midnight passed during the challenge, or a flight east made it a day later. If the server still had the
    // old timezone, sendDays sends the same finish again.
    if (error.code === 'day_in_future' && (await sendTimezone())) return;
    if (getUser()?.userId !== userId) return; // The login ended while it was sending.
    // The phone's clock was ahead. The day of the cards came from the server, so that one is right.
    if (error.code === 'day_in_future' && item.day !== deckDay) {
      changePendingDay(userId, item.requestId, deckDay);
      return;
    }
    markRefused(userId, getToday());
    queryClient.invalidateQueries({ queryKey: queryKeys.me });
    queryClient.invalidateQueries({ queryKey: queryKeys.allDaily });
  }
  // The login ended while it was sending. After an expired login the day is still saved, and is sent again
  // after signing in: the server then gives the same card.
  if (getUser()?.userId !== userId) return;
  clearAnswers(userId, deckDay);
  // Last: if the app is killed before this line, the day is sent again and gets the same card.
  removePending(userId, item.requestId);
}

// Puts the answer of the server on every screen, and saves it on the phone.
async function showFinishedDay(
  userId: string,
  day: string,
  { reward, streak }: ServerCompleteResponse,
) {
  const thisDay = {
    queryKey: queryKeys.allDaily,
    predicate: (query: Query) => (query.state.data as ServerDaily | undefined)?.day === day,
  };
  const me = getUser();
  if (me?.userId !== userId) return; // Before the cancelling: these can be the questions of the next user.

  // An answer that was asked for before the finish would undo it. What was cancelled is set or asked again below.
  const asked = [queryKeys.me, queryKeys.allDaily, queryKeys.collection, queryKeys.binder];
  await Promise.all(asked.map((queryKey) => queryClient.cancelQueries({ queryKey })));

  const bestStreak = Math.max(streak, me.bestStreak);
  if (reward) {
    // A late finish can come back with a broken streak. Then there is no streak to celebrate, only the card.
    saveUnrevealed(userId, {
      day,
      card: reward,
      streak,
      bestStreak,
      beat: streak > 0 ? 'streak' : 'ready',
    });
  }

  const finish = (daily: ServerDaily): ServerDaily => ({ ...daily, completed: true, reward });
  const saved = loadDaily(day);
  if (saved?.day === day) saveDaily(finish(saved));
  queryClient.setQueriesData<ServerDaily>(thisDay, (daily) => daily && finish(daily));
  // Asks again only for a day that has no answer yet, because it was cancelled above. In the normal case
  // nothing is old, so this sends nothing.
  queryClient.refetchQueries({ queryKey: queryKeys.allDaily, type: 'active', stale: true });

  const lastCompletedDay = laterDay(day, me.lastCompletedDay ?? day);
  const today = laterDay(day, me.today);
  setMe({
    ...me,
    streak,
    bestStreak,
    lastCompletedDay,
    today,
    todayCompleted: lastCompletedDay === today,
  });
  // A finish sent on a later day: the saved user can be from the day before, so ask.
  if (day !== getToday()) queryClient.invalidateQueries({ queryKey: queryKeys.me });

  const wonCards = loadCollection();
  if (reward && wonCards && !wonCards.some((card) => card.cardId === reward.id)) {
    const withReward = [{ cardId: reward.id, acquiredDay: day }, ...wonCards];
    saveCollection(userId, withReward);
    queryClient.setQueryData(queryKeys.collection, withReward);
  }
  queryClient.invalidateQueries({ queryKey: queryKeys.collection });
  refreshBinder();
}
