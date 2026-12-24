import { useState } from 'react';

import { clearUnrevealed, loadUnrevealed, saveUnrevealed } from './unrevealed';

// The celebration is four beats, always in this order.
//   streak     the flame lights and the number goes up. Moves on by itself.
//   ready      the card waits face down. Only the user moves on from here.
//   revealing  the card turns over. Moves on by itself.
//   revealed   the card can be tilted, and put in the binder.
export type Beat = 'streak' | 'ready' | 'revealing' | 'revealed';

export const NEXT: Record<Beat, Beat> = {
  streak: 'ready',
  ready: 'revealing',
  revealing: 'revealed',
  revealed: 'revealed',
};

// `finish` is the only way forward. A beat can be finished twice, by a tap that skips it and by its
// own animation. Only the first one counts.
export function useBeat(userId: string, day: string) {
  const [beat, setBeat] = useState<Beat>(() => loadUnrevealed(userId)?.beat ?? 'revealed');

  const finish = (finished: Beat) => {
    const next = NEXT[finished];
    const saved = loadUnrevealed(userId);
    // Nothing is saved any more after the card is seen. And it never touches the card of another day.
    if (saved?.day === day) {
      if (next === 'revealed') clearUnrevealed(userId);
      // Half way through the turn is not seen yet.
      else if (next !== 'revealing') saveUnrevealed(userId, { ...saved, beat: next });
    }
    setBeat((current) => (current === finished ? next : current));
  };

  return { beat, finish };
}
