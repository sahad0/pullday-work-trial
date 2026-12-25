// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { formatCount, formatPrice, formatSetName } = await import('./format.ts');

test('a set name loses the game before it and keeps its codes', () => {
  const names = {
    'POKEMON EX SANDSTORM': 'EX Sandstorm',
    'POKEMON SSP EN-SURGING SPARKS': 'SSP EN-Surging Sparks',
    "POKEMON M23 EN-MCDONALD'S COLLECTION": "M23 EN-Mcdonald's Collection",
    'ONE PIECE OP11-A FIST OF DIVINE SPEED': 'OP11-A Fist Of Divine Speed',
    'Pokemon SWSH Black Star Promo': 'SWSH Black Star Promo',
    'POKEMON JAPANESE SV8a-TERASTAL FEST ex': 'Japanese SV8a-Terastal Fest ex',
  };
  for (const [name, shown] of Object.entries(names)) assert.equal(formatSetName(name), shown);
});

test('the game stays when it is a part of the name', () => {
  assert.equal(formatSetName('POKEMON GO'), 'Pokémon GO');
  assert.equal(formatSetName('ADO X ONE PIECE FILM RED'), 'Ado X One Piece Film Red');
});

test('a count has a comma between the thousands', () => {
  const counts = { 0: '0', 7: '7', 999: '999', 1000: '1,000', 12345: '12,345', 100000: '100,000' };
  for (const [count, shown] of Object.entries(counts))
    assert.equal(formatCount(Number(count)), shown);
});

test('a price is in whole dollars', () => {
  assert.equal(formatPrice(25310), '$253');
  assert.equal(formatPrice(472744), '$4,727');
});
