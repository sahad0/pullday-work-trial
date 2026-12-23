import { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CARD_RATIO } from '@/components/BlankCard';
import { EASE_OUT } from '@/theme';

const OPEN_MS = 350;
const CLOSE_MS = 260;
const FADE_MS = 200;
const SHAPE_START = 0.9; // the size of the giant shape before it grows
const LONGEST_WAIT_MS = 100; // for the small picture, before the card flies without it

type Place = { x: number; y: number; width: number }; // of a card on the screen

type Options = {
  from?: Place; // the tile that was tapped
  to: Place; // where this page shows the card
  rotation: number; // of the card in its place, in degrees
  leave: () => void;
};

// The card flies from its tile to its place on this page, and back. It is laid out at the end place,
// and a transform moves it back over the tile while `progress` is 0. The page is see-through, so the
// binder stays visible below until the background is there.
// Without a tile, or with reduced motion, nothing flies and the whole page fades.
export function useCardFlight({ from, to, rotation, leave }: Options) {
  const reducedMotion = useReducedMotion();
  const flies = from !== undefined && !reducedMotion;
  const progress = useSharedValue(flies ? 0 : 1);
  const page = useSharedValue(flies ? 1 : 0); // the opacity of the whole page
  const [landed, setLanded] = useState(!flies); // stays true, so the large picture stays
  const [inFlight, setInFlight] = useState(flies);
  const started = useRef(!flies);
  const closing = useRef(false);

  const land = () => {
    if (closing.current) return;
    setLanded(true);
    setInFlight(false);
  };

  // Called when the small picture is on the screen, and by the timer below. The first one counts.
  const open = () => {
    if (started.current || closing.current) return;
    started.current = true;
    progress.value = withTiming(1, { duration: OPEN_MS, easing: EASE_OUT }, (finished) => {
      if (finished) scheduleOnRN(land);
    });
  };

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (!flies) {
      page.value = withTiming(0, { duration: FADE_MS }, (finished) => {
        if (finished) scheduleOnRN(leave);
      });
      return;
    }
    setInFlight(true);
    // From where the card is now, also in the middle of opening. A shorter way takes less time.
    const duration = CLOSE_MS * progress.value;
    progress.value = withTiming(0, { duration, easing: EASE_OUT }, (finished) => {
      if (finished) scheduleOnRN(leave);
    });
  };

  // Both use only refs and shared values, so the functions of the first render stay correct.
  useEffect(() => {
    if (!flies) page.value = withTiming(1, { duration: FADE_MS });
    const timer = setTimeout(open, LONGEST_WAIT_MS);
    const backButton = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => {
      clearTimeout(timer);
      backButton.remove();
    };
  }, []);

  // The distance between the middles, because a scale works from the middle.
  const start = from ?? to;
  const startScale = start.width / to.width;
  const moveX = start.x + start.width / 2 - (to.x + to.width / 2);
  const moveY = start.y + start.width / CARD_RATIO / 2 - (to.y + to.width / CARD_RATIO / 2);

  const flightStyle = useAnimatedStyle(() => {
    const left = 1 - progress.value;
    return {
      opacity: left === 1 ? 0 : 1, // Its picture may not be ready, and the tile is still in this place.
      transform: [
        { translateX: moveX * left },
        { translateY: moveY * left },
        { scale: 1 - (1 - startScale) * left },
        { rotate: `${rotation * progress.value}deg` },
      ],
    };
  });
  const pageStyle = useAnimatedStyle(() => ({ opacity: page.value }));
  // The background and the back arrow.
  const backgroundStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [0, 1], 'clamp'),
  }));
  // The giant shape grows the last bit while the card lands.
  const shapeStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: interpolate(progress.value, [0, 1], [SHAPE_START, 1]) }],
  }));
  // The light on the card.
  const lightStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  // The grey layer over a missing card: as strong as on the tile, then lighter.
  const veilStyle = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 1], [0.72, 0.35]) }));
  // The words come last and go first, so the card does not fly over them.
  const wordsStyle = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0.5, 1], [0, 1], 'clamp') }));

  return {
    landed,
    inFlight,
    open,
    close,
    pageStyle,
    backgroundStyle,
    shapeStyle,
    flightStyle,
    lightStyle,
    veilStyle,
    wordsStyle,
  };
}
