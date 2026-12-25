// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lookOf } from './keyLook.ts';

const looks = (result) => ['common', 'holo', 'rare'].map((key) => lookOf(key, result));

test('before a guess every key is a question', () => {
  assert.deepEqual(looks(null), ['question', 'question', 'question']);
});

test('a right guess: one win, and the other two are pale', () => {
  assert.deepEqual(looks({ guess: 'holo', card: { rarity: 'holo' } }), ['pale', 'win', 'pale']);
});

test('a wrong guess: the guess is missed, the true key is the answer, and nothing is a win', () => {
  assert.deepEqual(looks({ guess: 'common', card: { rarity: 'rare' } }), [
    'missed',
    'pale',
    'answer',
  ]);
  assert.deepEqual(looks({ guess: 'rare', card: { rarity: 'common' } }), [
    'answer',
    'pale',
    'missed',
  ]);
});
