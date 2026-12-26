import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { UNDO_KEY } from './keyLook';
import { UNDO_MS } from './useUndoWindow';

const LINE = 3;
const WIDTH = UNDO_KEY.width;
const HEIGHT = UNDO_KEY.height + UNDO_KEY.edge;

// Along the lower edge of the key, from halfway one round corner to halfway the other.
const BEND = UNDO_KEY.radius - LINE / 2;
const SIDE = UNDO_KEY.radius - BEND * Math.SQRT1_2;
const TOP = HEIGHT - SIDE;
const BOTTOM = HEIGHT - LINE / 2;
const PATH = `M${SIDE} ${TOP}A${BEND} ${BEND} 0 0 0 ${UNDO_KEY.radius} ${BOTTOM}H${WIDTH - UNDO_KEY.radius}A${BEND} ${BEND} 0 0 0 ${WIDTH - SIDE} ${TOP}`;

// The time that is left to undo: it runs out from right to left. `swipes` also restarts the timer itself, see
// useUndoWindow, so the two end together.
export function UndoTimeLine({ swipes }: { swipes: number }) {
  const theme = useTheme();
  const gone = useSharedValue(0); // from 0, the whole line, to 1
  useEffect(() => {
    gone.value = 0;
    gone.value = withTiming(1, { duration: UNDO_MS, easing: Easing.linear });
  }, [gone, swipes]);

  // A window slides away to the left, and the line in it goes back as much. So the line stays in its place and is
  // only cut off, without a new layout or a new drawing in every frame.
  const windowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -WIDTH * gone.value }],
  }));
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: WIDTH * gone.value }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, windowStyle]}>
      <Animated.View style={lineStyle}>
        <Svg width={WIDTH} height={HEIGHT}>
          <Path
            d={PATH}
            fill="none"
            stroke={theme.primary}
            strokeWidth={LINE}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
