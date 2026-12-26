// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
// It runs the real hook with a small stand-in for React: `render()` runs it again, and then its effect when the
// values it depends on have changed.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

let kept; // the state and the effect stay the same in every render
let place;
let effect;
globalThis.stubs = {
  react: {
    useState: (first) => {
      const at = place++;
      if (!(at in kept)) kept[at] = first;
      const set = (next) => (kept[at] = typeof next === 'function' ? next(kept[at]) : next);
      return [kept[at], set];
    },
    useEffect: (run, deps) => {
      if (effect && deps.every((dep, index) => dep === effect.deps[index])) return;
      effect?.stop?.();
      effect = { deps, stop: run() };
    },
  },
  './useScreenReader': { useScreenReader: () => globalThis.screenReader },
};
registerHooks({
  resolve(name, context, next) {
    if (!(name in globalThis.stubs)) return next(name, context);
    const names = Object.keys(globalThis.stubs[name]).join(', ');
    const code = `export const { ${names} } = globalThis.stubs[${JSON.stringify(name)}];`;
    return { url: `data:text/javascript,${encodeURIComponent(code)}`, shortCircuit: true };
  },
});
const { UNDO_MS, useUndoWindow: runWindow } = await import('./useUndoWindow.ts');

const TOTAL = 8;

function open(t, { screenReader = false } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.screenReader = screenReader;
  kept = [];
  effect = undefined;
  const render = () => {
    place = 0;
    return runWindow(TOTAL);
  };
  render();
  return {
    swipe: (index) => {
      render().openUndo(index, false);
      render();
    },
    undo: () => {
      render().closeUndo();
      render();
    },
    wait: (ms) => t.mock.timers.tick(ms),
    canUndo: () => render().canUndo,
    render,
  };
}

test('a swipe opens it, and it closes when the time is up', (t) => {
  const { swipe, wait, canUndo } = open(t);
  assert.equal(canUndo(), false);
  swipe(0);
  wait(UNDO_MS - 1);
  assert.equal(canUndo(), true);
  wait(1);
  assert.equal(canUndo(), false);
});

test('the next swipe starts the full time again', (t) => {
  const { swipe, wait, canUndo } = open(t);
  swipe(0);
  wait(UNDO_MS - 1);
  swipe(1);
  wait(UNDO_MS - 1);
  assert.equal(canUndo(), true);
  wait(1);
  assert.equal(canUndo(), false);
});

test('an undo closes it', (t) => {
  const { swipe, undo, canUndo } = open(t);
  swipe(0);
  undo();
  assert.equal(canUndo(), false);
});

test('the same card swiped again after an undo gets the full time, also before React draws', (t) => {
  const { swipe, wait, canUndo, render } = open(t);
  swipe(3);
  wait(UNDO_MS - 1);
  const { closeUndo, openUndo } = render();
  closeUndo();
  openUndo(3, false);
  render();
  wait(UNDO_MS - 1);
  assert.equal(canUndo(), true);
});

test('the last card closes it', (t) => {
  const { swipe, canUndo } = open(t);
  swipe(TOTAL - 2);
  assert.equal(canUndo(), true);
  swipe(TOTAL - 1);
  assert.equal(canUndo(), false);
});

test('with a screen reader there is no time limit', (t) => {
  const { swipe, wait, canUndo } = open(t, { screenReader: true });
  swipe(0);
  wait(10 * UNDO_MS);
  assert.equal(canUndo(), true);
});
