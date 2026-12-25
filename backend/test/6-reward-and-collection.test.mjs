import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { connectToDatabase, newUser } from './helpers.mjs';

const sql = connectToDatabase();
after(() => sql.end());

test('each reward is a new card with a working image, and the collection grows by exactly one', async () => {
  const user = await newUser();
  let owned = [];

  for (let i = 0; i < 6; i++) {
    const { day } = await user.daily();
    const { reward } = await user.finishToday();
    assert.ok(!owned.includes(reward.id), 'the reward was not owned before');
    assert.equal(reward.imageOk, true);

    const { cardIds, items } = await user.collection();
    assert.deepEqual(new Set(cardIds), new Set([...owned, reward.id]));
    assert.equal(cardIds.length, owned.length + 1);
    assert.equal(items.find((item) => item.cardId === reward.id).acquiredDay, day);
    owned = cardIds;
    await user.moveDays(1);
  }
});

// Gives the user every card with a working image, except the ones in `except`.
async function giveAllWorkingCards(user, except = []) {
  await sql`
    insert into user_cards (user_id, card_id, acquired_day, source)
    select ${user.userId}, card_id, '2026-01-01', 'seed' from card_images
    where image_ok and card_id <> all(${except})`;
}

test('the reward is the one working card the user does not own yet', async () => {
  const user = await newUser();
  const [{ id }] =
    await sql`select card_id as id from card_images where image_ok order by random() limit 1`;
  await giveAllWorkingCards(user, [id]);

  assert.equal((await user.finishToday()).reward.id, id);
});

test('a card with a known missing image is never given, even when nothing else is left', async () => {
  const user = await newUser();
  await giveAllWorkingCards(user);
  const before = (await user.collection()).cardIds.length;

  const result = await user.finishToday();

  assert.equal(result.reward, null);
  assert.equal(result.streak, 1, 'the day still counts');
  assert.equal((await user.collection()).cardIds.length, before);
  const daily = await user.daily();
  assert.equal(daily.completed, true);
  assert.equal(daily.reward, null);
});
