import type { CompleteRequest } from '@/api/contract';
import { laterDay } from '@/utils/day';
import { storage, userKey } from '@/utils/storage';
import { getToday } from '@/utils/today';

import { addPending, readPending } from './pending';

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

const newRequestId = (day: string) => `${day}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function countAnswers(userId: string, day: string): number {
  // After midnight a day can be finished with the cards of the day before. Then its own cards are not sorted.
  const finished = readPending(userId).find((item) => item.day === day);
  return (finished ?? read(userId, day))?.answers.length ?? 0;
}

// The one guard against grading a card twice: only the next unanswered card can be saved.
// Returns false when the answer was ignored. The last answer also puts the day in the list to send.
export function saveAnswer(userId: string, day: string, index: number, answer: Answer, total: number): boolean {
  if (index !== countAnswers(userId, day)) return false;
  const { answers: earlier, requestId } = read(userId, day) ?? { answers: [], requestId: newRequestId(day) };
  const answers = [...earlier, answer];

  // First the list: if the app is killed between these two lines, the day still counts as finished.
  if (answers.length === total) {
    addPending(userId, {
      deckDay: day,
      // The day of the last swipe counts. Never before the day of the cards, whatever the clock says.
      day: laterDay(day, getToday()),
      requestId,
      completedAt: new Date().toISOString(),
      answers,
    });
  }
  storage.setJson(keyFor(userId, day), { answers, requestId } satisfies Progress);
  return true;
}

export function clearAnswers(userId: string, day: string) {
  storage.remove(keyFor(userId, day));
}
