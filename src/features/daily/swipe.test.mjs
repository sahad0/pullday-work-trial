// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
// It runs the real hook of the swipe with stand-ins for React and the animations: an animation waits until
// `land()` finishes it.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const SCREEN = { width: 412, height: 915 };
const CARD = { x: 206, y: 484, width: 250, height: 400 };

const PILE_SIZE = 3;

const animations = new Map(); // the running animation of each shared value
function sharedValue(value) {
  const shared = {
    get value() {
      return value;
    },
    set value(next) {
      const before = animations.get(shared);
      animations.delete(shared);
      before?.callback?.(false);
      if (next?.animatesTo === undefined) value = next;
      else animations.set(shared, next);
    },
  };
  return shared;
}
const animate = (animatesTo, options, callback) => ({
  animatesTo,
  duration: options.duration,
  callback,
});
function land() {
  for (const [shared, { animatesTo, callback }] of [...animations]) {
    if (!animations.delete(shared)) continue;
    shared.value = animatesTo;
    callback?.(true);
  }
}

globalThis.stubs = {
  react: { useEffect: () => {}, useEffectEvent: (run) => (globalThis.tellPile = run) },
  'react-native-gesture-handler': { usePanGesture: (callbacks) => callbacks },
  'react-native-reanimated': {
    cancelAnimation: (shared) => (shared.value = shared.value),
    Easing: {},
    ReduceMotion: {},
    useDerivedValue: (read) => ({
      get value() {
        return read();
      },
    }),
    useReducedMotion: () => globalThis.reducedMotion,
    useSharedValue: sharedValue,
    withDelay: () => {},
    withSequence: () => {},
    withSpring: animate,
    withTiming: animate,
  },
  'react-native-safe-area-context': { useSafeAreaFrame: () => SCREEN },
  'react-native-worklets': {
    scheduleOnRN: (run, ...args) => run(...args),
    scheduleOnUI: (run, ...args) => run(...args),
  },
  './useCardPlace': { useCardPlace: () => CARD },
  './layout': { PILE_SIZE },
};
registerHooks({
  resolve(name, context, next) {
    if (name === './swipeRules') return next('./swipeRules.ts', context);
    if (!(name in globalThis.stubs)) return next(name, context);
    const names = Object.keys(globalThis.stubs[name]).join(', ');
    const code = `export const { ${names} } = globalThis.stubs[${JSON.stringify(name)}];`;
    return { url: `data:text/javascript,${encodeURIComponent(code)}`, shortCircuit: true };
  },
});
const { isOnCard } = await import('./swipeRules.ts');
const { useSwipeCard: startSwiping } = await import('./useSwipeCard.ts');

// With `busy`, React draws no new cards until `draw()`.
function open({ total = 8, reducedMotion = false, busy = false } = {}) {
  globalThis.reducedMotion = reducedMotion;
  animations.clear();
  const graded = [];
  const swipe = startSwiping({
    cardIndex: 0,
    total,
    nudge: false,
    onGraded: (index, guess) => graded.push([index, guess]),
  });
  const draw = () =>
    globalThis.tellPile(graded.length, Math.min(graded.length + PILE_SIZE, total) - 1);
  // A finger goes down in the middle of the screen or at `from`, moves by dx and dy, and lets go.
  const drag = (
    dx,
    dy,
    { from = CARD, speed = 0, canceled = false, fingers = 1, activeAt = from } = {},
  ) => {
    swipe.gesture.onBegin({ absoluteX: from.x, absoluteY: from.y });
    swipe.gesture.onActivate({
      absoluteX: activeAt.x,
      absoluteY: activeAt.y,
      numberOfPointers: fingers,
    });
    swipe.gesture.onUpdate({ translationX: dx, translationY: dy });
    swipe.gesture.onDeactivate({ canceled, velocityX: speed, velocityY: 0 });
    swipe.gesture.onFinalize({ canceled });
    if (!busy) draw();
  };
  return { swipe, graded, drag, draw };
}

const LEFT = -150;
const RIGHT = 150;
// Not on a card that was let go 150 to the left, or 150 to the right.
const NEXT_TO_LEFT = { x: 350, y: 484 };
const NEXT_TO_RIGHT = { x: 60, y: 484 };

test('a touch on the card, at its edge, and next to it', () => {
  assert.equal(isOnCard(0, 0, 0, CARD), true);
  assert.equal(isOnCard(-125, 200, 0, CARD), true);
  assert.equal(isOnCard(126, 0, 0, CARD), false);
  assert.equal(isOnCard(0, -201, 0, CARD), false);
});

test('left, right, left, up without waiting grades four cards, each once and in order', () => {
  const { graded, drag } = open();
  drag(LEFT, 0);
  drag(RIGHT, 0, { from: NEXT_TO_LEFT });
  drag(LEFT, 0, { from: NEXT_TO_RIGHT });
  drag(0, -150, { from: NEXT_TO_LEFT });
  land();
  assert.deepEqual(graded, [
    [0, 'common'],
    [1, 'rare'],
    [2, 'common'],
    [3, 'holo'],
  ]);
});

test('a tilted card: its swung-out lower part is on it, the empty space beside that is not', () => {
  assert.equal(isOnCard(160, 130, -20, CARD), true); // tilted to the left, so the lower part is further right
  assert.equal(isOnCard(-120, 180, -20, CARD), false);
});

test('a finger on the swung-out lower part of a flying card catches it', () => {
  const { graded, drag } = open();
  drag(LEFT, 0);
  drag(RIGHT, 0, { from: { x: CARD.x + LEFT + 160, y: CARD.y + 130 } });
  land();
  assert.deepEqual(graded, []);
});

for (const reducedMotion of [false, true]) {
  const how = reducedMotion ? 'fading' : 'flying';

  test(`${how}: a finger next to the card grades it once and has the next one`, () => {
    const { swipe, graded, drag } = open({ reducedMotion });
    drag(LEFT, 0);
    assert.deepEqual(graded, []);
    drag(RIGHT, 0, { from: NEXT_TO_LEFT });
    assert.deepEqual(graded, [[0, 'common']]);
    assert.equal(swipe.index.value, 1);
    land();
    assert.deepEqual(graded, [
      [0, 'common'],
      [1, 'rare'],
    ]);
    assert.equal(swipe.index.value, 2);
  });

  test(`${how}: a finger on the card catches it, and letting go decides again`, () => {
    const { graded, drag } = open({ reducedMotion });
    drag(LEFT, 0);
    drag(300, 0, { from: { x: 100, y: 484 } });
    land();
    assert.deepEqual(graded, [[0, 'rare']]);
  });
}

test('a caught card that is brought back is not graded', () => {
  const { swipe, graded, drag } = open();
  drag(LEFT, 0);
  drag(RIGHT, 0, { from: { x: 100, y: 484 } });
  land();
  assert.deepEqual(graded, []);
  assert.equal(swipe.index.value, 0);
});

test('without a next card, more touches do not grade the last one again', () => {
  const { graded, drag } = open({ total: 1, busy: true });
  drag(LEFT, 0);
  drag(RIGHT, 0, { from: NEXT_TO_LEFT });
  land();
  drag(RIGHT, 0);
  land();
  assert.deepEqual(graded, [[0, 'common']]);
});

test('a button does nothing while a card is flying', () => {
  const { swipe, graded } = open();
  swipe.grade('holo');
  swipe.grade('rare');
  land();
  assert.deepEqual(graded, [[0, 'holo']]);
});

test('React is behind: three drawn cards are graded, a fourth touch does nothing, then card 3 is on top', () => {
  const { swipe, graded, drag, draw } = open({ busy: true });
  drag(LEFT, 0);
  drag(RIGHT, 0, { from: NEXT_TO_LEFT });
  drag(LEFT, 0, { from: NEXT_TO_RIGHT });
  drag(RIGHT, 0, { from: NEXT_TO_LEFT });
  land();
  const three = [
    [0, 'common'],
    [1, 'rare'],
    [2, 'common'],
  ];
  assert.deepEqual(graded, three);
  draw();
  assert.equal(swipe.index.value, 3);
  assert.equal(swipe.x.value, 0);
  land();
  assert.deepEqual(graded, three);
});

test('a short flick counts, and a fast one keeps the speed of the finger', () => {
  const { swipe, graded, drag } = open();
  drag(60, 0, { speed: 4000 });
  assert.equal(animations.get(swipe.x).duration, ((SCREEN.width - 60) / 4000) * 1000);
  land();
  assert.deepEqual(graded, [[0, 'rare']]);
});

test('a canceled touch brings the card back and grades nothing', () => {
  const { swipe, graded, drag } = open();
  drag(RIGHT, 0, { canceled: true });
  land();
  assert.deepEqual(graded, []);
  assert.equal(swipe.x.value, 0);
});

test('a second finger does not make the card jump', () => {
  const { graded, drag } = open();
  drag(20, 0, { fingers: 2, activeAt: { x: CARD.x + 120, y: CARD.y } });
  land();
  assert.deepEqual(graded, []);
});

test('a key throws the card also when a finger rests on it', () => {
  const { swipe, graded } = open();
  swipe.gesture.onBegin({ absoluteX: CARD.x, absoluteY: CARD.y });
  swipe.grade('holo');
  swipe.gesture.onUpdate({ translationX: 5, translationY: 0 });
  swipe.gesture.onFinalize({ canceled: true });
  land();
  assert.deepEqual(graded, [[0, 'holo']]);
});
