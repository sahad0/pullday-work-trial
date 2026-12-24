import { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUser } from '@/features/auth/session';
import { heroMiddles } from '@/features/daily/heroPlaces';
import { expectsHeroCards } from '@/features/daily/useDaily';

import { GOLD_GONE, VIOLET_GONE, type Pose } from './frames';

// Where the two cards fly to after signing in: their places on Today. They are measured, because the text
// above them grows with the font size of the phone. `ready` when that is done.
export function useHome(entering: boolean, toPage: (pose: Pose) => Pose) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [artTop, setArtTop] = useState<number>();
  const [laidOut, setLaidOut] = useState(false);

  const user = entering ? getUser() : undefined;
  const cards = user !== undefined && expectsHeroCards(user);
  const [violet, gold] = useMemo(
    () =>
      cards && artTop !== undefined
        ? heroMiddles(width, insets.top + artTop).map(toPage)
        : [VIOLET_GONE, GOLD_GONE], // Today has no cards now, for example because the day is finished.
    [cards, artTop, width, insets.top, toPage],
  );

  // The session ended during the flight: the next flight measures again.
  useEffect(() => {
    if (entering) return;
    setArtTop(undefined);
    setLaidOut(false);
  }, [entering]);

  return {
    user,
    violet,
    gold,
    ready: entering && laidOut && (!cards || artTop !== undefined),
    onArtTop: setArtTop,
    onLayout: () => setLaidOut(true),
  };
}
