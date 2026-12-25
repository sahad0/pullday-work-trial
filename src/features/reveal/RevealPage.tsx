import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { FadeUp } from '@/components/FadeUp';
import { frameSizes } from '@/components/CardFrame';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { useLoop } from '@/components/useLoop';
import { WON_CARD } from '@/features/daily/doneLayout';
import { Hand } from '@/features/onboarding/Hand';
import { middleAt, Page, StillCard } from '@/features/onboarding/Page';
import { Word } from '@/features/onboarding/Word';
import { RARITIES, type ColorName } from '@/theme';

import { ButtonShine } from './ButtonShine';
import { CardNameLine } from './CardNameLine';
import { DarkStatusBar } from './DarkStatusBar';
import { MOMENTS } from './moments';
import { StreakPage } from './StreakPage';
import { EASE_IN_OUT, LEAVE, tween, useCrossing } from './timing';
import { TurningCard } from './TurningCard';
import type { Beat } from './useBeat';
import { useMoment } from './useMoment';
import { useReadyAnimation } from './useReadyAnimation';
import type { Reward } from './useReward';

const CARD = { x: 206, y: 452, size: 258 };
const SINK = 133; // On its way out it sinks, and the violet card of Today comes up with the same card on it.
const GONE = 0.6; // The part of the way to Today after which nothing of this page is seen.
const UNKNOWN = { face: 'primary', edge: 'primaryEdge' } as const; // The full stop does not tell the rarity.
const TAP_MS = 900;

type Props = {
  reward: Reward;
  beat: Beat;
  onFinish: (beat: Beat) => void;
  onDone: () => void; // goes to Today
};

// The streak, the card face down, its moment, and the card. It only draws: what is saved, and when, is above it.
export function RevealPage({ reward, beat, onFinish, onDone }: Props) {
  const { card } = reward;
  const { Behind, restScale, darkAt, ink } = MOMENTS[card.rarity];
  const still = useReducedMotion();
  const [arrived, setArrived] = useState(false);
  const streakSkipped = useRef(false);
  const revealed = beat === 'revealed';
  const waiting = beat === 'ready' && arrived;
  const turnOver = () => onFinish('ready');

  const ready = useReadyAnimation(beat, () => {
    setArrived(true);
    onFinish('streak');
  });
  const moment = useMoment({ beat, card, onEnd: () => onFinish('revealing') });
  const tap = useLoop(waiting, TAP_MS);

  // The end: the card gets smaller and everything else fades, while Today appears.
  const leave = useSharedValue(0);
  useCrossing(leave, GONE, onDone);
  const restStyle = useAnimatedStyle(() => ({
    opacity: interpolate(leave.value, [0, GONE], [1, 0], 'clamp'),
  }));
  const goToday = () => {
    leave.value = tween(LEAVE, 1, EASE_IN_OUT);
  };
  const shrink = 1 - WON_CARD / (CARD.size * restScale);
  const leaveStyle = useAnimatedStyle(() => ({
    opacity: interpolate(leave.value, [0, GONE, 1], [1, 1, 0]),
    transform: still
      ? []
      : [{ translateY: SINK * leave.value }, { scale: 1 - shrink * leave.value }],
  }));

  const handStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.08 * tap.value }] }));

  const skipStreak = () => {
    streakSkipped.current = true;
    ready.skipStreak();
  };

  return (
    <>
      {darkAt ? (
        <DarkStatusBar
          time={moment.time}
          darkAt={darkAt[still ? 'still' : 'play']}
          startsDark={revealed}
          leave={leave}
          lightAt={GONE / 2}
        />
      ) : null}
      <Page>
        <Animated.View style={[StyleSheet.absoluteFill, restStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, ready.wordsStyle]}>
            <Title
              shown={!revealed}
              size={84}
              text="it’s here"
              dot={UNKNOWN}
              style={moment.waitingStyle}
            />
          </Animated.View>
          {Behind ? <Behind time={moment.time} still={still} /> : null}
          <Title
            shown={revealed}
            size={108}
            text="yours"
            color={ink}
            dot={RARITIES[card.rarity]}
            style={moment.yoursStyle}
          />
          <Animated.View
            accessibilityElementsHidden={!revealed}
            importantForAccessibility={revealed ? 'auto' : 'no-hide-descendants'}
            style={[StyleSheet.absoluteFill, moment.nameStyle]}
          >
            <CardNameLine color={ink} name={card.cardName} middle={732} width={356} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, ready.cardStyle]}>
            <Animated.View style={[StyleSheet.absoluteFill, moment.waitingStyle]}>
              <StillCard x={216} y={468} size={246} rotate={6} back="sparkle" />
            </Animated.View>
          </Animated.View>
        </Animated.View>

        <View
          pointerEvents="box-none"
          style={middleAt(CARD.x, CARD.y, CARD.size, frameSizes(CARD.size).height, -3)}
        >
          <Animated.View style={leaveStyle}>
            <Animated.View style={ready.cardStyle}>
              <TurningCard
                card={card}
                width={CARD.size}
                beat={beat}
                moment={moment}
                onPress={turnOver}
              />
            </Animated.View>
          </Animated.View>
        </View>

        {waiting ? (
          <FadeUp
            delay={300}
            style={{ position: 'absolute', left: 226, top: 560, pointerEvents: 'none' }}
          >
            <Animated.View style={handStyle}>
              <Hand />
            </Animated.View>
          </FadeUp>
        ) : null}

        <Animated.View
          style={[{ position: 'absolute', left: 17, top: 786, width: 378 }, restStyle]}
        >
          {waiting ? (
            <FadeUp key="reveal" delay={0}>
              <Button flat testID="reveal-button" label="Reveal my card" onPress={turnOver} />
            </FadeUp>
          ) : null}
          {revealed ? (
            <FadeUp key="done" delay={0}>
              <Button
                flat
                colors={RARITIES[card.rarity].button}
                shine={RARITY_EFFECTS[card.rarity].special && !still ? <ButtonShine /> : null}
                testID="reveal-done"
                label="Add to binder"
                onPress={goToday}
              />
            </FadeUp>
          ) : null}
        </Animated.View>

        {beat === 'streak' ? (
          <StreakPage reward={reward} fadeStyle={ready.streakStyle} skipped={streakSkipped} />
        ) : null}
      </Page>
      {beat === 'streak' || beat === 'revealing' ? (
        <Pressable
          testID="reveal-skip"
          onPress={beat === 'streak' ? skipStreak : moment.skip}
          accessibilityRole="button"
          accessibilityLabel="Skip the animation"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </>
  );
}

type TitleProps = {
  shown: boolean; // Words that cannot be seen yet are also silent for a screen reader.
  size: number;
  text: string;
  color?: ColorName;
  dot: { face: ColorName; edge: ColorName; line?: ColorName };
  style: ReturnType<typeof useAnimatedStyle>;
};

function Title({ shown, size, text, color, dot, style }: TitleProps) {
  return (
    <Animated.View
      pointerEvents="none"
      accessible={shown}
      accessibilityRole="header"
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'yes' : 'no-hide-descendants'}
      style={[{ position: 'absolute', left: 0, right: 0, top: 80, height: 150 }, style]}
    >
      <Word
        size={size}
        color={color}
        dot={dot}
        style={{ transform: [{ translateX: 24 }, { translateY: 110 }] }}
      >
        {text}
      </Word>
    </Animated.View>
  );
}
