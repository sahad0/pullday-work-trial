// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
// It runs the real saving of the answers, with a Map in the place of each of the two files on the phone.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

const files = new Map();
const answers = new Map();
globalThis.stubs = {
  'react-native-mmkv': { useMMKVObject: () => {}, useMMKVString: () => {} },
  '@/utils/storage': {
    answersFile: {
      getString: (key) => answers.get(key),
      set: (key, value) => answers.set(key, value),
      remove: (key) => answers.delete(key),
      getAllKeys: () => [...answers.keys()],
    },
    userKey: (userId, name) => `${userId}:${name}`,
    storage: {
      getJson: (key) => (files.has(key) ? JSON.parse(files.get(key)) : undefined),
      setJson: (key, value) => files.set(key, JSON.stringify(value)),
      remove: (key) => files.delete(key),
    },
  },
  '@/utils/today': { getDayAt: (time, zone) => dayKey(time, zone), useToday: () => DAY },
};
// Node does not know the "@/" of tsconfig.json, or an import without ".ts".
const src = new URL('../../', import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name in globalThis.stubs) {
      const names = Object.keys(globalThis.stubs[name]).join(', ');
      const code = `export const { ${names} } = globalThis.stubs[${JSON.stringify(name)}];`;
      return { url: `data:text/javascript,${encodeURIComponent(code)}`, shortCircuit: true };
    }
    if (name.startsWith('@/')) return next(new URL(`${name.slice(2)}.ts`, src).href, context);
    return next(name.startsWith('./') && !name.endsWith('.ts') ? `${name}.ts` : name, context);
  },
});
const { addFinishedDay, addFinishedDays, clearAnswers, countAnswers, removeAnswer, saveAnswer } =
  await import('./progress.ts');
const { readPending, removePending } = await import('./pending.ts');
const { dayKey } = await import('../../utils/day.ts');

const USER = 'user';
const DAY = '2026-12-24';
const TOTAL = 2;

const ZONE = 'Asia/Kolkata';

// What the UI thread does. JS hears of it later, or never when the app is killed.
const save = (index, guess) =>
  saveAnswer(USER, DAY, index, { cardId: `card-${index}`, guess }, TOTAL, ZONE);
const undo = (index) => removeAnswer(USER, DAY, index);

beforeEach((t) => {
  files.clear();
  answers.clear();
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-24T12:00:00Z') });
});

test('a card that is taken back and sorted again has one answer: the new one', () => {
  save(0, 'common');
  assert.equal(undo(0), true);
  assert.equal(countAnswers(USER, DAY), 0);
  save(0, 'rare');
  save(1, 'holo');
  addFinishedDay(USER, DAY);
  assert.deepEqual(readPending(USER)[0].answers, [
    { cardId: 'card-0', guess: 'rare' },
    { cardId: 'card-1', guess: 'holo' },
  ]);
});

test('without an answer there is nothing to take back', () => {
  assert.equal(undo(0), false);
  save(0, 'common');
  undo(0);
  assert.equal(undo(0), false);
});

test('only the next card can be saved, and only the most recent one taken back', () => {
  assert.equal(save(0, 'common'), true);
  assert.equal(save(0, 'rare'), false);
  assert.equal(undo(1), false);
  assert.equal(countAnswers(USER, DAY), 1);
});

test('a complete day cannot be taken back, and stays in the list to send as it was', () => {
  save(0, 'common');
  save(1, 'common');
  addFinishedDay(USER, DAY);
  const before = [new Map(files), new Map(answers)];
  assert.equal(readPending(USER).length, 1);
  assert.equal(undo(1), false);
  assert.deepEqual([files, answers], before);
});

test('killed right after the last swipe: the next start puts the day in the list to send, once', () => {
  save(0, 'common');
  addFinishedDays(USER);
  assert.deepEqual(readPending(USER), []);
  save(1, 'common');
  assert.deepEqual(readPending(USER), []);
  addFinishedDays('someone else');
  addFinishedDays(USER);
  addFinishedDays(USER);
  addFinishedDay(USER, DAY);
  assert.equal(readPending(USER).length, 1);
  assert.equal(readPending(USER)[0].deckDay, DAY);
});

test('a day that is not complete is never put in the list to send', () => {
  save(0, 'common');
  addFinishedDay(USER, DAY);
  addFinishedDays(USER);
  assert.deepEqual(readPending(USER), []);
});

test('a broken value counts as no answers, does not stop the other days, and the next swipe replaces it', () => {
  answers.set(`${USER}:answers:2026-12-20`, '{"answers":[');
  answers.set(`${USER}:answers:${DAY}`, '{"answers":[');
  assert.equal(countAnswers(USER, DAY), 0);
  assert.equal(undo(0), false);
  addFinishedDays(USER);
  assert.deepEqual(readPending(USER), []);
  save(0, 'common');
  save(1, 'common');
  addFinishedDays(USER);
  assert.equal(readPending(USER).length, 1);
});

// See storage.ts, which moves them. Such a build put a complete day in the list to send itself.
test('answers of an older build: half a day goes on, and a complete one is not added again', () => {
  const old = (count) => {
    const list = Array.from({ length: count }, (_, i) => ({ cardId: `card-${i}`, guess: 'rare' }));
    answers.set(`${USER}:answers:${DAY}`, JSON.stringify({ answers: list, requestId: 'old' }));
  };
  old(TOTAL);
  addFinishedDays(USER);
  assert.deepEqual(readPending(USER), []);
  old(1);
  assert.equal(countAnswers(USER, DAY), 1);
  assert.equal(save(1, 'holo'), true);
  addFinishedDay(USER, DAY);
  assert.equal(readPending(USER)[0].requestId, 'old');
  assert.equal(readPending(USER)[0].answers.length, TOTAL);
});

test('a day that was sent does not come back', () => {
  save(0, 'common');
  save(1, 'common');
  addFinishedDay(USER, DAY);
  const [{ requestId }] = readPending(USER);
  // The order of sendOne. The app can be killed after each line.
  clearAnswers(USER, DAY);
  addFinishedDays(USER);
  assert.equal(readPending(USER).length, 1);
  removePending(USER, requestId);
  addFinishedDays(USER);
  assert.deepEqual(readPending(USER), []);
});

test('the day is the one of the last swipe, also when the app starts again on a later day', (t) => {
  save(0, 'common');
  t.mock.timers.setTime(Date.parse('2026-12-24T18:31:00Z')); // one minute after midnight in India
  save(1, 'common');
  t.mock.timers.setTime(Date.parse('2026-12-27T12:00:00Z'));
  addFinishedDays(USER);
  const [{ deckDay, day, completedAt }] = readPending(USER);
  assert.deepEqual([deckDay, day], [DAY, '2026-12-25']);
  assert.equal(completedAt, '2026-12-24T18:31:00.000Z');
});
