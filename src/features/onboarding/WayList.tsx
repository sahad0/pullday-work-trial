import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { Icon } from '@/components/Icon';
import { GRADES, type Grade } from '@/features/daily/rarity';
import { strengthOf } from '@/features/daily/swipeRules';

import { FRAME } from './frames';
import { useFade } from './usePose';
import { Word } from './Word';

const SIZE = 60;
const FIRST_LINE = 610;
const LINE_HEIGHT = 68;
const GREY = 0.2;

type Way = { x: SharedValue<number>; y: SharedValue<number> }; // where the card goes

// The three ways to swipe. The one the card goes to is dark.
export function WayList({ at, x, y }: Way & { at: SharedValue<number> }) {
  const style = useFade(at, FRAME.swipe - 0.4, FRAME.swipe, FRAME.swipe + 0.4);

  return (
    <Animated.View style={[{ position: 'absolute', left: 28, top: FIRST_LINE }, style]}>
      {GRADES.map((grade, index) => (
        <Row key={grade.rarity} grade={grade} top={index * LINE_HEIGHT} x={x} y={y} />
      ))}
    </Animated.View>
  );
}

function Row({ grade: { rarity, arrow }, top, x, y }: Way & { grade: Grade; top: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: GREY + (1 - GREY) * strengthOf(rarity, x.value, y.value),
  }));

  return (
    <Animated.View style={[{ position: 'absolute', top }, style]}>
      <Animated.View style={{ position: 'absolute', top: -SIZE * 0.76 }}>
        <Icon name={arrow} size={50} strokeWidth={3.2} />
      </Animated.View>
      <Word size={SIZE} style={{ transform: [{ translateX: SIZE * 1.1 }] }}>
        {rarity}
      </Word>
    </Animated.View>
  );
}
