// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
// It runs the real saving of the answers, with a Map in the place of the phone's storage.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

const files = new Map();
globalThis.stubs = {
  'react-native-mmkv': { useMMKVObject: () => {}, useMMKVString: () => {} },
  '@/utils/storage': {
    userKey: (userId, name) => `${userId}:${name}`,
    storage: {
      getJson: (key) => (files.has(key) ? JSON.parse(files.get(key)) : undefined),
      setJson: (key, value) => files.set(key, JSON.stringify(value)),
      remove: (key) => files.delete(key),
    },
  },
  '@/utils/today': { getToday: () => DAY, useToday: () => DAY },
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
const { countAnswers, removeAnswer, saveAnswer } = await import('./progress.ts');
const { readPending } = await import('./pending.ts');

const USER = 'user';
const DAY = '2026-12-24';
const TOTAL = 2;

const save = (index, guess) =>
  saveAnswer(USER, DAY, index, { cardId: `card-${index}`, guess }, TOTAL);
const undo = () => removeAnswer(USER, DAY, TOTAL);

beforeEach(() => files.clear());

test('a card that is taken back and sorted again has one answer: the new one', () => {
  save(0, 'common');
  assert.equal(undo(), true);
  assert.equal(countAnswers(USER, DAY), 0);
  save(0, 'rare');
  save(1, 'holo');
  assert.deepEqual(readPending(USER)[0].answers, [
    { cardId: 'card-0', guess: 'rare' },
    { cardId: 'card-1', guess: 'holo' },
  ]);
});

test('without an answer there is nothing to take back', () => {
  assert.equal(undo(), false);
  save(0, 'common');
  undo();
  assert.equal(undo(), false);
});

test('a complete day cannot be taken back, and stays in the list to send as it was', () => {
  save(0, 'common');
  save(1, 'common');
  const before = new Map(files);
  assert.equal(readPending(USER).length, 1);
  assert.equal(undo(), false);
  assert.deepEqual(files, before);
});
