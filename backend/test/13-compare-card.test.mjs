// GET /cards/:id also says how the card stands among all cards, and which other cards its set has.
// Every number is counted again here from data/cards.json.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { ALL_CARDS, newUser } from './helpers.mjs';

const findCard = (id) => ALL_CARDS.find((card) => card.id === id);
const countCards = (fits) => ALL_CARDS.filter(fits).length;
const othersOf = (card) =>
  ALL_CARDS.filter(
    (other) => other.game === card.game && other.setName === card.setName && other !== card,
  );

// The ends of the catalogue, a full set, and a set of one card.
const byCopies = [...ALL_CARDS].sort((a, b) => a.population - b.population);
const CARDS = {
  'a card with the fewest copies': byCopies[0],
  'the card with the most copies': byCopies.at(-1),
  'a card of a set of five': findCard('c_1248'),
  'the only card of its set': ALL_CARDS.find((card) => othersOf(card).length === 0),
};

let user;
before(async () => {
  user = await newUser();
});

for (const [name, card] of Object.entries(CARDS)) {
  test(`compared and setCards of ${name}`, async () => {
    const { compared, setCards } = await user.get(`/cards/${card.id}`);

    assert.deepEqual(compared, {
      cards: ALL_CARDS.length,
      sameRarity: countCards((other) => other.rarity === card.rarity),
      moreCopies: countCards((other) => other.population > card.population),
    });

    const expected = othersOf(card)
      .sort((a, b) => a.population - b.population || (a.id < b.id ? -1 : 1))
      .map(({ id, cardName, rarity, priceCents, population }) => ({
        id,
        cardName,
        rarity,
        priceCents,
        population,
      }));
    assert.deepEqual(
      setCards.map(({ thumbUrl, ...rest }) => rest),
      expected,
    );
    for (const { thumbUrl } of setCards)
      assert.ok(thumbUrl === null || typeof thumbUrl === 'string');
  });
}

test('the lists and the challenge do not carry these fields', async () => {
  const { items } = await user.get('/cards?limit=1');
  const { cards } = await user.daily();
  for (const card of [items[0], cards[0]])
    assert.ok(!('compared' in card) && !('setCards' in card));
});
