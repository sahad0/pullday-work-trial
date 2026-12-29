import type { CompleteRequest } from '@/api/contract';
import { answersFile, userKey } from '@/utils/storage';
import { getDayAt } from '@/utils/today';

import { finishDay } from './cardsDay';
import { addPending } from './pending';

type Answer = CompleteRequest['answers'][number];

// One day's answers so far. Saved with every swipe, so a killed app can resume.
type Progress = {
  answers: Answer[];
  // Made once with the first answer. Every try to finish the day sends the same id, so the
  // server can tell a retry from a second finish.
  requestId: string;
  // Only on a complete day: the phone's clock and timezone at the last swipe. They decide which day it counts for.
  finished?: { at: number; timeZone: string | null };
};

const START = 'answers:';

const keyFor = (userId: string, day: string) => {
  'worklet';
  return userKey(userId, START + day);
};

const read = (userId: string, day: string): Progress | undefined => {
  'worklet';
  const text = answersFile.getString(keyFor(userId, day));
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // A broken value counts as no answers, and the next swipe replaces it. It is read at every start of the app, so
    // an error here would close the app each time.
    return undefined;
  }
};

const save = (userId: string, day: string, progress: Progress) => {
  'worklet';
  answersFile.set(keyFor(userId, day), JSON.stringify(progress));
};

const newRequestId = (day: string) => {
  'worklet';
  return `${day}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

export const countAnswers = (userId: string, day: string) => read(userId, day)?.answers.length ?? 0;

// saveAnswer and removeAnswer run on the UI thread, and only there. So they never wait for JS, and there is one
// writer. JS reads the answers, and deletes them when they are sent or when the user signs out.

// The one guard against grading a card twice: only the next unanswered card can be saved.
// Returns false when the answer was ignored.
export function saveAnswer(
  userId: string,
  day: string,
  index: number,
  answer: Answer,
  total: number,
  timeZone: string | null,
): boolean {
  'worklet';
  const { answers: earlier, requestId } = read(userId, day) ?? {
    answers: [],
    requestId: newRequestId(day),
  };
  if (index !== earlier.length) return false;
  const answers = [...earlier, answer];
  const finished = answers.length === total ? { at: Date.now(), timeZone } : undefined;
  save(userId, day, { answers, requestId, finished });
  return true;
}

// Takes an answer back. Returns false when it is not the most recent one, or when the day is complete: that day
// is going to the server.
export function removeAnswer(userId: string, day: string, index: number): boolean {
  'worklet';
  const saved = read(userId, day);
  if (!saved || saved.finished || index !== saved.answers.length - 1) return false;
  save(userId, day, { ...saved, answers: saved.answers.slice(0, -1) });
  return true;
}

// Puts a complete day in the list to send. Safe to call again: the list takes each day once, and a day that was
// sent has no answers any more (see sendOne: they go before the day leaves the list).
export function addFinishedDay(userId: string, day: string) {
  const saved = read(userId, day);
  if (!saved?.finished) return;
  const { answers, requestId, finished } = saved;
  addPending(userId, {
    deckDay: day,
    day: finishDay(day, getDayAt(finished.at, finished.timeZone ?? undefined)),
    requestId,
    completedAt: new Date(finished.at).toISOString(),
    answers,
  });
}

// When the app starts and after signing in. The last swipe was saved, but the app can be killed before JS heard of it.
export function addFinishedDays(userId: string) {
  const start = keyFor(userId, '');
  answersFile
    .getAllKeys()
    .filter((key) => key.startsWith(start))
    .forEach((key) => addFinishedDay(userId, key.slice(start.length)));
}

export function clearAnswers(userId: string, day: string) {
  answersFile.remove(keyFor(userId, day));
}
