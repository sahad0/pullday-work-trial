// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { focusManager, onlineManager } from '@tanstack/react-query';

import { keepTrying } from './retryPending.ts';

// Starts it with a clock we move by hand. `passes` moves it and lets the answers come in.
function start(t, answer = () => Promise.reject(new Error('lost'))) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = { count: 0 };
  const stop = keepTrying(() => {
    sent.count += 1;
    return answer();
  });
  t.after(() => {
    stop();
    focusManager.setFocused(undefined);
    onlineManager.setOnline(true);
  });
  const passes = async (seconds) => {
    t.mock.timers.tick(seconds * 1000);
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
  };
  return { sent, stop, passes };
}

test('tries after 3, 6 and 12 seconds, then every 15', async (t) => {
  const { sent, passes } = start(t);
  let expected = 0;
  for (const wait of [3, 6, 12, 15, 15]) {
    await passes(wait - 1);
    assert.equal(sent.count, expected);
    await passes(1);
    assert.equal(sent.count, (expected += 1));
  }
});

test('does nothing offline or in the background, and starts with 3 seconds after it', async (t) => {
  const { sent, passes } = start(t);
  onlineManager.setOnline(false);
  await passes(60);
  assert.equal(sent.count, 0);
  onlineManager.setOnline(true);
  await passes(3);
  assert.equal(sent.count, 1);
  focusManager.setFocused(false);
  await passes(60);
  assert.equal(sent.count, 1);
  focusManager.setFocused(true);
  await passes(3);
  assert.equal(sent.count, 2);
});

test('waits for the answer, and never tries again after it is stopped', async (t) => {
  let answer;
  const { sent, stop, passes } = start(t, () => new Promise((resolve) => (answer = resolve)));
  await passes(3);
  await passes(60);
  assert.equal(sent.count, 1);
  stop();
  answer();
  await passes(60);
  assert.equal(sent.count, 1);
});
