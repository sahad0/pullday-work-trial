import { useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { FadeUp } from '@/components/FadeUp';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { spacing } from '@/theme';
import { formatCardName, formatGrade } from '@/utils/format';
import { playHaptics } from '@/utils/playHaptics';
import { scale } from '@/utils/scale';

import { Backdrop } from './Backdrop';
import { RevealCard } from './RevealCard';
import { cardDrop, CardName, RevealHeadline, StreakLine } from './RevealWords';
import { CornerSparkles, RestingSparkles } from './Sparkles';
import { Stage } from './Stage';
import { StreakBeat } from './StreakBeat';
import type { Beat } from './useBeat';
import { useReadyAnimation } from './useReadyAnimation';
import { useRevealAnimation } from './useRevealAnimation';
import type { Reward } from './useReward';
import { useHandOff } from './useYoursAnimation';

// The card and the shapes around it are drawn on a screen 412 wide. They use these sizes times one `unit`, so
// the whole picture shrinks together when there is less room.
const DESIGN_WIDTH = 412;
const STAGE_HEIGHT = 446;
const CARD_WIDTH = 245;
const BUTTON_DELAY = 150;
const CENTERED = { alignItems: 'center', justifyContent: 'center' } as const;

type Props = {
  reward: Reward;
  beat: Beat;
  onFinish: (beat: Beat) => void;
  onAdded: () => void;
};

// The celebration. Beats 2 to 4 are one scene with the same card. It is there from the start, so it can
// appear while the streak of beat 1 fades away.
// A tap anywhere skips a beat that moves by itself.
export function RevealScene({ reward, beat, onFinish, onAdded }: Props) {
  const { card, streak } = reward;
  const { width, fontScale } = useWindowDimensions();
  const [unit, setUnit] = useState<number>();
  const [arrived, setArrived] = useState(false);
  const streakSkipped = useRef(false);
  const drop = cardDrop(fontScale);
  const revealed = beat === 'revealed';
  const skipStreak = () => {
    streakSkipped.current = true;
    ready.skipStreak();
  };
  const turnOver = () => onFinish('ready');

  const celebrateCard = () => {
    playHaptics(RARITY_EFFECTS[card.rarity].haptics);
    AccessibilityInfo.announceForAccessibility(
      `It's yours. ${formatCardName(card.cardName)}, ${card.rarity}, ${formatGrade(card.grader, card.grade)}`,
    );
  };

  const ready = useReadyAnimation(beat, () => {
    setArrived(true);
    onFinish('streak');
  });
  const reveal = useRevealAnimation({
    beat,
    rarity: card.rarity,
    drop,
    onFaceUp: celebrateCard,
    onEnd: () => onFinish('revealing'),
  });
  const handOff = useHandOff(onAdded);

  return (
    <View style={{ flex: 1 }}>
      <Stage dark={ready.dark} lit={reveal.lit} />
      {/* It scrolls only when a very large font does not fit. Visible, so the card can fly out. */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ overflow: 'visible' }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: scale(8), paddingBottom: scale(20) }}
      >
        <Animated.View style={handOff.restStyle}>
          <Animated.View style={ready.wordsStyle}>
            <StreakLine streak={streak} lit={reveal.lit} />
            <RevealHeadline
              revealed={revealed}
              readyStyle={reveal.readyWordsStyle}
              yoursStyle={reveal.yoursWordsStyle}
            />
          </Animated.View>
        </Animated.View>

        <View
          onLayout={({ nativeEvent: { layout } }) =>
            setUnit(Math.min(layout.width / DESIGN_WIDTH, layout.height / STAGE_HEIGHT))
          }
          // Above the button, for the flight at the end.
          style={{ zIndex: 1, flex: 1, minHeight: scale(230), justifyContent: 'center', paddingBottom: scale(12) }}
        >
          {unit ? (
            <View style={CENTERED}>
              <Animated.View style={[StyleSheet.absoluteFill, handOff.restStyle]}>
                <Animated.View style={[StyleSheet.absoluteFill, reveal.backdropStyle]}>
                  <Backdrop unit={unit} />
                </Animated.View>
              </Animated.View>
              <Animated.View style={[CENTERED, reveal.stageStyle]}>
                <Animated.View style={[StyleSheet.absoluteFill, CENTERED, handOff.restStyle]}>
                  <RestingSparkles unit={unit} shown={ready.card} twinkling={beat === 'ready'} />
                  <CornerSparkles rarity={card.rarity} unit={unit} progress={reveal.sparkles} />
                </Animated.View>
                <Animated.View style={handOff.cardStyle}>
                  <Animated.View style={ready.cardStyle}>
                    <RevealCard
                      card={card}
                      width={CARD_WIDTH * unit}
                      beat={beat}
                      sheen={reveal.sheen}
                      outline={reveal.outline}
                      showOff={reveal.showOff}
                      turnStyle={reveal.cardStyle}
                      backStyle={reveal.backStyle}
                      frontStyle={reveal.frontStyle}
                      onPress={turnOver}
                    />
                  </Animated.View>
                </Animated.View>
              </Animated.View>
            </View>
          ) : null}
        </View>

        <Animated.View style={[{ paddingHorizontal: spacing.xl }, handOff.restStyle]}>
          <Animated.View style={reveal.yoursWordsStyle}>
            <CardName
              card={card}
              width={width - spacing.xl * 2}
              revealed={revealed}
              minHeight={drop}
              stampStyle={reveal.stampStyle}
            />
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={[{ minHeight: 58, marginTop: spacing.xl, marginHorizontal: scale(19) }, handOff.restStyle]}
        >
          {beat === 'ready' && arrived ? (
            <FadeUp key="reveal" delay={BUTTON_DELAY}>
              <Button flat variant="accent" testID="reveal-button" label="Reveal my card" onPress={turnOver} />
            </FadeUp>
          ) : null}
          {revealed ? (
            <FadeUp key="done" delay={0}>
              <Button flat testID="reveal-done" label="Add to binder" onPress={handOff.start} />
            </FadeUp>
          ) : null}
        </Animated.View>
      </ScrollView>
      {beat === 'streak' ? <StreakBeat reward={reward} fadeStyle={ready.streakStyle} skipped={streakSkipped} /> : null}
      {beat === 'streak' || beat === 'revealing' ? (
        <Pressable
          testID="reveal-skip"
          onPress={beat === 'streak' ? skipStreak : () => onFinish('revealing')}
          accessibilityRole="button"
          accessibilityLabel="Skip the animation"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}
