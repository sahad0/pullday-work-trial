import { useState } from 'react';

import { storage } from '@/utils/storage';

// The celebration is four beats, always in this order.
//   streak     the flame lights and the number goes up. Moves on by itself.
//   ready      the card waits face down. Only the user moves on from here.
//   revealing  the card turns over. Moves on by itself.
//   revealed   the card can be tilted, and put in the binder.
export type Beat = 'streak' | 'ready' | 'revealing' | 'revealed';

const NEXT: Record<Beat, Beat> = {
  streak: 'ready',
  ready: 'revealing',
  revealing: 'revealed',
  revealed: 'revealed',
};

// Where the user is, saved on the phone, so a killed app shows the same card again. It cannot add or
// lose a card: the server saved the card when the day was finished. A day that was not finished on
// this phone has nothing saved, so its card counts as seen.
const keyFor = (userId: string) => `celebration:${userId}`;

const saveBeat = (userId: string, day: string, beat: Beat) => storage.setJson(keyFor(userId), { day, beat });

function savedBeat(userId: string, day: string): Beat {
  const saved = storage.getJson<{ day: string; beat: Beat }>(keyFor(userId));
  return saved?.day === day ? saved.beat : 'revealed';
}

export const prepareReveal = (userId: string, day: string) => saveBeat(userId, day, 'streak');

export const hasSeenReveal = (userId: string, day: string) => savedBeat(userId, day) === 'revealed';

// `finish` is the only way forward. A beat can be finished twice, by a tap that skips it and by its
// own animation. Only the first one counts.
export function useBeat(userId: string, day: string) {
  const [beat, setBeat] = useState(() => savedBeat(userId, day));

  const finish = (finished: Beat) => {
    const next = NEXT[finished];
    // Half way through the turn is not seen yet.
    if (next !== 'revealing') saveBeat(userId, day, next);
    setBeat((current) => (current === finished ? next : current));
  };

  return { beat, finish };
}
