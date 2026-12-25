import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Sparkle } from '@/components/Shapes';
import { middleAt } from '@/features/onboarding/Page';
import { PAGE } from '@/features/onboarding/frames';
import { RARITIES, useTheme } from '@/theme';

import { HOLO, STILL } from '../timing';
import {
  easeIn,
  easeInOut,
  easeOut,
  progress,
  REST,
  type BehindProps,
  type Frame,
  type Moment,
} from './moment';

const COLOR = RARITIES.holo.mark; // of the star, and of the page it becomes
const HELD_SCALE = 1.15; // while the page is still
const REST_SCALE = 1.07;

// The largest moment. The card comes closer while a star grows behind it, until the whole page is violet.
// Then nothing moves for a beat, and the card turns once, slowly.
function play(ms: number): Frame {
  'worklet';
  const turned = progress(ms, HOLO.turn);
  return {
    ...REST,
    scale:
      1 +
      (HELD_SCALE - 1) * easeOut(progress(ms, HOLO.closer)) -
      (HELD_SCALE - REST_SCALE) * easeInOut(turned),
    turn: easeInOut(turned),
    words: progress(ms, HOLO.words),
  };
}

const STAR = { x: 206, y: 462, width: PAGE.width, from: 0.3, to: 5.5, turns: 40 };

// The star starts hidden behind the card. It cannot reach the corners of the screen, so a plain page of the
// same colour fades in when the star covers nearly everything, and replaces it.
function StarPage({ time, still }: BehindProps) {
  const theme = useTheme();

  const starStyle = useAnimatedStyle(() => {
    const grown = easeIn(progress(time.value, HOLO.star));
    const seen = !still && time.value > 0 && time.value < HOLO.page.at + HOLO.page.duration;
    return {
      opacity: seen ? 1 : 0,
      transform: [
        { rotate: `${STAR.turns * grown}deg` },
        { scale: STAR.from + (STAR.to - STAR.from) * grown },
      ],
    };
  });
  const pageStyle = useAnimatedStyle(() => ({
    opacity: progress(time.value, still ? STILL.holoPage : HOLO.page),
  }));

  return (
    <>
      <Animated.View style={[middleAt(STAR.x, STAR.y, STAR.width, STAR.width * 1.15), starStyle]}>
        <Sparkle width={STAR.width} color={COLOR} />
      </Animated.View>
      {/* Larger than the page of the drawing, so it covers every shape of screen. */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: -PAGE.width,
            top: -PAGE.height,
            backgroundColor: theme[COLOR],
          },
          pageStyle,
        ]}
      >
        <View style={{ width: PAGE.width * 3, height: PAGE.height * 3 }} />
      </Animated.View>
    </>
  );
}

export const holoStar: Moment = {
  play,
  total: HOLO.total,
  hit: HOLO.hit,
  still: STILL.holo,
  restScale: REST_SCALE,
  Behind: StarPage,
  darkAt: { play: HOLO.page.at, still: STILL.holoPage.duration / 2 },
  ink: 'textOnPrimary',
};
