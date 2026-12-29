// yarn test. What the page of a card says about its copies, its story and its set.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const src = new URL('../../', import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith('@/')) return next(new URL(`${name.slice(2)}.ts`, src).href, context);
    return next(name, context);
  },
});

const { copyCards, rarerPercent, rarityShare } = await import('./copies/copies.ts');
const { splitStory } = await import('./story/splitStory.ts');
const { setTitle } = await import('./set/setTitle.ts');

test('one small card stands for 1, 10, 100 or 1,000 copies', () => {
  const expected = {
    0: { each: 1, whole: 0, hasRest: false },
    1: { each: 1, whole: 1, hasRest: false },
    8: { each: 1, whole: 8, hasRest: false },
    10: { each: 1, whole: 10, hasRest: false },
    11: { each: 10, whole: 1, hasRest: true },
    84: { each: 10, whole: 8, hasRest: true },
    1000: { each: 100, whole: 10, hasRest: false },
    13279: { each: 1000, whole: 13, hasRest: true },
  };
  for (const [copies, cards] of Object.entries(expected))
    assert.deepEqual(copyCards(Number(copies)), cards, copies);
});

test('rarer than a percentage of all cards', () => {
  const percent = (moreCopies) => rarerPercent({ cards: 1993, sameRarity: 193, moreCopies });
  assert.equal(percent(1811), 91);
  assert.equal(percent(1992), 99); // never 100
  assert.equal(percent(0), undefined);
  assert.equal(percent(5), undefined); // 0% says nothing
});

test('the share of a rarity', () => {
  const share = (sameRarity) => rarityShare({ cards: 1993, sameRarity, moreCopies: 0 });
  assert.equal(share(193), '1 in 10');
  assert.equal(share(314), '1 in 6');
  assert.equal(share(1486), '7 in 10');
});

test('the story: its last sentence is the large one, and names get normal letters', () => {
  assert.deepEqual(
    splitStory({
      cardName: 'MONKEY D. LUFFY',
      setName: 'ONE PIECE OP02-PARAMOUNT WAR',
      variety: 'ALTERNATE ART',
      grader: 'PSA',
      grade: 9.5,
      story:
        'MONKEY D. LUFFY was printed in 2023 as part of ONE PIECE OP02-PARAMOUNT WAR. This is the ALTERNATE ART version, which is easy to spot under light. This copy is graded PSA 9.5. Only 1 copies exist at this grade. Rare pulls like this one usually sell within days of being listed.',
    }),
    {
      best: 'Rare pulls like this one usually sell within days of being listed.',
      rest: 'Monkey D. Luffy was printed in 2023 as part of OP02-Paramount War. This is the Alternate Art version, which is easy to spot under light. This copy is graded 9.5. Only 1 copy exists at this grade.',
    },
  );
});

test('a story of one sentence has only the large part', () => {
  const card = { cardName: 'A', setName: 'B', variety: null, grader: 'C', grade: 1 };
  assert.deepEqual(splitStory({ ...card, story: 'Short.' }), { best: 'Short.', rest: '' });
});

test('the title of the set', () => {
  const others = (...populations) => populations.map((population) => ({ population }));
  assert.equal(setTitle(8, others(35, 39, 50, 90)), 'rarest of 5');
  assert.equal(setTitle(35, others(8, 39)), 'one of 3');
  assert.equal(setTitle(8, others(8, 39)), 'one of 3'); // two cards with as few copies
  assert.equal(setTitle(8, []), 'the only one');
});
