import type { ComponentType } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import type { ColorName } from '@/theme';

import type { Step } from '../timing';

// How the reveal looks at one point in time.
export type Frame = {
  y: number; // how far the card is from its place
  scale: number;
  dent: number; // 1 is pressed flat by a landing
  turn: number; // 0 is face down, 0.5 is edge on, 1 is face up
  opacity: number; // of the card
  words: number; // how much "yours" and the name are seen
  hop: number; // 1 is "yours" thrown up by a landing
};

export const REST: Frame = { y: 0, scale: 1, dent: 0, turn: 1, opacity: 1, words: 1, hop: 0 };

// What is behind the card. `time` is in milliseconds since the tap.
export type BehindProps = { time: SharedValue<number>; still: boolean };

// The reveal of one rarity.
export type Moment = {
  play: (ms: number) => Frame; // a worklet
  total: number; // how long it takes, in milliseconds
  hit: number; // when the phone taps
  still: { fade: Step; words: Step }; // instead of `play`, with reduced motion
  restScale: number; // the size of the card at the end, where 1 is the size of the waiting card
  Behind?: ComponentType<BehindProps>;
  // Only for a moment that makes the page dark. It is dark after this time.
  darkAt?: { play: number; still: number };
  ink: ColorName; // the words, on the page at the end
};

// ---- Small helpers for a `play` ----

// How far a step is, from 0 to 1.
export function progress(ms: number, { at, duration }: Step) {
  'worklet';
  return Math.min(1, Math.max(0, (ms - at) / duration));
}

export function easeOut(x: number) {
  'worklet';
  return 1 - (1 - x) ** 3;
}

export function easeIn(x: number) {
  'worklet';
  return x ** 3;
}

export function easeInOut(x: number) {
  'worklet';
  return x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
}

// Goes up and comes back to 0.
export function bump(x: number) {
  'worklet';
  return Math.sin(x * Math.PI);
}
