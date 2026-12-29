// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
// It opens storage.ts the way an update of the app does: the first file still has the answers of an older build.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const makeFile = (entries) => {
  const map = new Map(entries);
  return {
    map,
    getAllKeys: () => [...map.keys()],
    getString: (key) => map.get(key),
    contains: (key) => map.has(key),
    set: (key, value) => map.set(key, value),
    remove: (key) => map.delete(key),
  };
};
const first = makeFile([
  ['user:a:answers:2026-12-24', 'five answers'],
  ['user:b:answers:2026-12-24', 'old'],
  ['user:a:pending', 'a list'],
  ['hasSortedACard', 'yes'],
]);
const answers = makeFile([['user:b:answers:2026-12-24', 'new']]);
globalThis.stubs = {
  'react-native-mmkv': { createMMKV: (options) => (options?.id === 'answers' ? answers : first) },
  'expo-secure-store': { getItem: () => null, setItemAsync: () => {}, deleteItemAsync: () => {} },
};
registerHooks({
  resolve(name, context, next) {
    if (!(name in globalThis.stubs)) return next(name, context);
    const names = Object.keys(globalThis.stubs[name]).join(', ');
    const code = `export const { ${names} } = globalThis.stubs[${JSON.stringify(name)}];`;
    return { url: `data:text/javascript,${encodeURIComponent(code)}`, shortCircuit: true };
  },
});
const { storage } = await import('./storage.ts');

test('the answers of an older build move to their own file, never over newer ones, and nothing else moves', () => {
  assert.deepEqual(
    [...answers.map],
    [
      ['user:b:answers:2026-12-24', 'new'],
      ['user:a:answers:2026-12-24', 'five answers'],
    ],
  );
  assert.deepEqual([...first.map.keys()], ['user:a:pending', 'hasSortedACard']);
});

test('signing out removes the files of that user from both', () => {
  storage.removeUserFiles('a');
  assert.deepEqual([...answers.map.keys()], ['user:b:answers:2026-12-24']);
  assert.deepEqual([...first.map.keys()], ['hasSortedACard']);
});
