import type { CompleteRequest } from '@/api/contract';
import { storage } from '@/utils/storage';

export type Answer = CompleteRequest['answers'][number];

// One day's answers so far. Saved after every swipe, so a killed app can resume.
type Progress = {
  answers: Answer[];
  lastAnswerAt: string;
  // Made once with the first answer. Every try to finish the day sends the same id, so the
  // server can tell a retry from a second finish.
  requestId: string;
};

const keyFor = (userId: string, day: string) => `answers:${userId}:${day}`;

const read = (userId: string, day: string) => storage.getJson<Progress>(keyFor(userId, day));

const newRequestId = (day: string) => `${day}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function countAnswers(userId: string, day: string): number {
  return read(userId, day)?.answers.length ?? 0;
}

// The one guard against grading a card twice: only the next unanswered card can be saved.
// Returns false when the answer was ignored.
export function saveAnswer(userId: string, day: string, index: number, answer: Answer): boolean {
  if (index !== countAnswers(userId, day)) return false;
  const { answers, requestId } = read(userId, day) ?? { answers: [], requestId: newRequestId(day) };
  storage.setJson(keyFor(userId, day), {
    answers: [...answers, answer],
    lastAnswerAt: new Date().toISOString(),
    requestId,
  } satisfies Progress);
  return true;
}

export function buildCompleteRequest(userId: string, day: string): CompleteRequest {
  const progress = read(userId, day);
  if (!progress) throw new Error(`No saved answers for ${day}`);
  return {
    day,
    answers: progress.answers,
    completedAt: progress.lastAnswerAt,
    requestId: progress.requestId,
  };
}

export function clearAnswers(userId: string, day: string) {
  storage.remove(keyFor(userId, day));
}
