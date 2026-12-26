import type { CompleteRequest } from '@/api/contract';
import { storage, userKey } from '@/utils/storage';
import { getToday } from '@/utils/today';

import { finishDay } from './cardsDay';
import { addPending } from './pending';

type Answer = CompleteRequest['answers'][number];

// One day's answers so far. Saved after every swipe, so a killed app can resume.
type Progress = {
  answers: Answer[];
  // Made once with the first answer. Every try to finish the day sends the same id, so the
  // server can tell a retry from a second finish.
  requestId: string;
};

const keyFor = (userId: string, day: string) => userKey(userId, `answers:${day}`);

const read = (userId: string, day: string) => storage.getJson<Progress>(keyFor(userId, day));

const newRequestId = (day: string) =>
  `${day}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export const countAnswers = (userId: string, day: string) => read(userId, day)?.answers.length ?? 0;

// The one guard against grading a card twice: only the next unanswered card can be saved.
// Returns false when the answer was ignored. The last answer also puts the day in the list to send.
export function saveAnswer(
  userId: string,
  day: string,
  index: number,
  answer: Answer,
  total: number,
): boolean {
  if (index !== countAnswers(userId, day)) return false;
  const { answers: earlier, requestId } = read(userId, day) ?? {
    answers: [],
    requestId: newRequestId(day),
  };
  const answers = [...earlier, answer];

  // First the list: if the app is killed between these two lines, the day still counts as finished.
  if (answers.length === total) {
    addPending(userId, {
      deckDay: day,
      day: finishDay(day, getToday()),
      requestId,
      completedAt: new Date().toISOString(),
      answers,
    });
  }
  storage.setJson(keyFor(userId, day), { answers, requestId } satisfies Progress);
  return true;
}

// Takes the most recent answer back. Returns false when there is none, or when the day is complete: that day is
// already in the list to send.
export function removeAnswer(userId: string, day: string, total: number): boolean {
  const saved = read(userId, day);
  if (!saved?.answers.length || saved.answers.length === total) return false;
  storage.setJson(keyFor(userId, day), {
    ...saved,
    answers: saved.answers.slice(0, -1),
  } satisfies Progress);
  return true;
}

export function clearAnswers(userId: string, day: string) {
  storage.remove(keyFor(userId, day));
}
