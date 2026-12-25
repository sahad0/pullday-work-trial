import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertError, logIn, newUser, PASSWORD, request } from './helpers.mjs';

test('a new account has not seen the introduction', async () => {
  const user = await newUser();
  assert.equal((await user.me()).onboarded, false);
});

test('POST /me/onboarded sets it, twice is fine, and it stays after signing in again', async () => {
  const user = await newUser();
  const before = await user.me();
  for (let i = 0; i < 2; i++) {
    const { serverTime, ...me } = await user.post('/me/onboarded');
    assert.deepEqual({ ...me, serverTime: before.serverTime }, { ...before, onboarded: true });
  }
  const again = await logIn(user.email, PASSWORD);
  assert.equal((await again.me()).onboarded, true);
});

test('it can only set true, and only for the signed-in user', async () => {
  const [a, b] = await Promise.all([newUser(), newUser()]);
  assert.equal(
    (await a.post('/me/onboarded', { onboarded: false, userId: b.userId })).onboarded,
    true,
  );
  assert.equal((await b.me()).onboarded, false);
});

test('POST /me/onboarded needs a login', async () => {
  assertError(await request('POST', '/me/onboarded'), 401, 'unauthorized');
});

test('POST /debug/reset-account clears it, the other debug routes do not', async () => {
  const user = await newUser();
  await user.post('/me/onboarded');
  assert.equal((await user.post('/debug/time', { deltaDays: 1 })).onboarded, true);
  assert.equal((await user.post('/debug/reset-today')).onboarded, true);
  assert.equal((await user.post('/debug/reset-account')).onboarded, false);
  assert.equal((await user.me()).onboarded, false);
});
