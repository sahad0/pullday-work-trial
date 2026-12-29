// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { formatCount, formatDifference, formatPrice, formatSetName } = await import('./format.ts');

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

test('a price has its cents', () => {
  const prices = { 5: '$0.05', 1487: '$14.87', 25310: '$253.10', 472744: '$4,727.44' };
  for (const [cents, shown] of Object.entries(prices))
    assert.equal(formatPrice(Number(cents)), shown);
});

test('a difference is short: cents alone, and no cents from $1,000', () => {
  const differences = { 20: '20¢', 101: '$1.01', 99999: '$999.99', 120811: '$1,208' };
  for (const [cents, shown] of Object.entries(differences))
    assert.equal(formatDifference(Number(cents)), shown);
});
