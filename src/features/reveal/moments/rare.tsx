import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { middleAt } from '@/features/onboarding/Page';
import { useTheme } from '@/theme';

import { RARE, STILL } from '../timing';
import {
  bump,
  easeIn,
  easeInOut,
  easeOut,
  progress,
  REST,
  type BehindProps,
  type Frame,
  type Moment,
} from './moment';

const LIFT = { y: -64, scale: 0.24 };

// How high the card is: 0 lies on the page.
function height(ms: number) {
  'worklet';
  return easeOut(progress(ms, RARE.lift)) - easeIn(progress(ms, RARE.drop));
}

// The card has weight: it is lifted, waits, turns in the air and drops. The word is thrown up by the landing.
function play(ms: number): Frame {
  'worklet';
  const up = height(ms);
  return {
    ...REST,
    y: LIFT.y * up,
    scale: 1 + LIFT.scale * up,
    turn: easeInOut(progress(ms, RARE.turn)),
    dent: bump(progress(ms, RARE.dent)),
    words: progress(ms, RARE.words),
    hop: bump(easeOut(progress(ms, RARE.hop))),
  };
}

const SHADOW = { x: 212, y: 672, width: 330, height: 130 };

// The shadow stays on the page while the card is in the air. That is what makes the card look high.
function Shadow({ time, still }: BehindProps) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => ({ opacity: still ? 0 : height(time.value) }));
  const { x, y, width, height: tall } = SHADOW;

  return (
    <Animated.View style={[middleAt(x, y, width, tall), style]}>
      <Svg width={width} height={tall} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="soft">
            <Stop offset="0" stopColor={theme.primaryEdge} stopOpacity={0.45} />
            <Stop offset="1" stopColor={theme.primaryEdge} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={50} cy={50} rx={50} ry={50} fill="url(#soft)" />
      </Svg>
    </Animated.View>
  );
}

export const rare: Moment = {
  play,
  total: RARE.total,
  hit: RARE.hit,
  still: STILL.rare,
  restScale: 1,
  Behind: Shadow,
  ink: 'textPrimary',
};
