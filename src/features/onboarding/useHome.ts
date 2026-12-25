import { useMemo, useState } from 'react';
import { useWindowDimensions, type LayoutRectangle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUser } from '@/features/auth/session';
import { pairMiddles } from '@/features/daily/pullLayout';
import { expectedDay } from '@/features/daily/useDaily';

import { GOLD_GONE, VIOLET_GONE, type Pose } from './frames';

// Where the two cards fly to after signing in: their places on Today. They are measured, because what is
// above them grows with the font size of the phone. `ready` when that is done.
export function useHome(entering: boolean, toPage: (pose: Pose) => Pose) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [art, setArt] = useState<LayoutRectangle>(); // the room of the poster they lie on
  const [laidOut, setLaidOut] = useState(false);

  // The session ended during the flight: the next flight measures again.
  if (!entering && (art || laidOut)) {
    setArt(undefined);
    setLaidOut(false);
  }

  const user = entering ? getUser() : undefined;
  const cards = user !== undefined && expectedDay(user) === 'pull';
  const [gold, violet] = useMemo(
    () =>
      cards && art
        ? pairMiddles(width, { top: insets.top + art.y, height: art.height }).map(toPage)
        : [GOLD_GONE, VIOLET_GONE], // Today has no cards now, for example because the day is finished.
    [cards, art, width, insets.top, toPage],
  );

  return {
    user,
    violet,
    gold,
    ready: entering && laidOut && (!cards || art !== undefined),
    onArtLayout: setArt,
    onLayout: () => setLaidOut(true),
  };
}
