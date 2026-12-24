import { COMMON, STILL } from '../timing';
import { bump, easeInOut, progress, REST, type Frame, type Moment } from './moment';

const PAST_FLAT = 0.05; // The card turns a little too far, and comes back.

// One quick turn on the spot.
function play(ms: number): Frame {
  'worklet';
  return {
    ...REST,
    turn: easeInOut(progress(ms, COMMON.turn)) + PAST_FLAT * bump(progress(ms, COMMON.settle)),
    words: progress(ms, COMMON.words),
  };
}

export const common: Moment = {
  play,
  total: COMMON.total,
  hit: COMMON.hit,
  still: STILL.common,
  restScale: 1,
  ink: 'textPrimary',
};
