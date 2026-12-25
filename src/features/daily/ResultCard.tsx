import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import type { Rarity } from '@/api/contract';
import type { ServerCard } from '@/api/types';
import { frameSizes } from '@/components/CardFrame';
import { HeldCard } from '@/components/HeldCard';
import { shadowRoom } from '@/components/ThickCard';
import { usePage } from '@/features/onboarding/Page';
import { EASE_OUT } from '@/theme';

import { CARD_PLACE } from './layout';
import { along } from './swipeRules';
import { RESULT_MS, type Result } from './useChallenge';

const IN_MS = 170;
const OUT_MS = 180;
const HOLD_MS = RESULT_MS - IN_MS - OUT_MS;
const SIDE = 252; // from the middle of the page to the middle of the card, when it looks in from the side
const TOP_EDGE = 56; // the lower edge of the card, when it looks in from the top

// The card that was just sorted looks in once more from the side it went to. Its holder now has the
// colour of its rarity. The card on top is there already, unseen, so its photo is ready when it is sorted.
export function ResultCards({ card, result }: { card: ServerCard; result: Result | null }) {
  return [result?.card, card].map((each) =>
    each ? <ResultCard key={each.id} card={each} guess={each === result?.card ? result.guess : undefined} /> : null,
  );
}

function ResultCard({ card, guess }: { card: ServerCard; guess?: Rarity }) {
  const { width: screen, height: screenHeight } = useSafeAreaFrame();
  const page = usePage();
  const still = useReducedMotion();
  const shown = useSharedValue(0);
  const width = CARD_PLACE.size * page.scale;
  const height = frameSizes(width).height;
  const toX = guess ? along(guess, 1, 0) : 0; // -1 is left and 1 is right
  const goesUp = guess !== undefined && toX === 0;
  const x = goesUp ? page.left + CARD_PLACE.x * page.scale : screen / 2 + toX * SIDE * page.scale;
  const y = goesUp ? page.top + TOP_EDGE * page.scale - height / 2 : page.top + (CARD_PLACE.y - 12) * page.scale;

  useEffect(() => {
    if (!guess) return;
    const reduceMotion = ReduceMotion.Never;
    shown.value = withSequence(
      reduceMotion,
      withTiming(1, { duration: IN_MS, easing: EASE_OUT, reduceMotion }),
      withDelay(HOLD_MS, withTiming(0, { duration: OUT_MS, reduceMotion }), reduceMotion),
    );
  }, [shown, guess]);

  const style = useAnimatedStyle(() => {
    const away = still ? 0 : 1 - shown.value;
    return {
      opacity: still ? shown.value : Math.min(1, shown.value * 20),
      transform: [
        { translateX: toX * away * width * 0.6 },
        { translateY: goesUp ? -away * screenHeight * 0.1 : 0 },
        { rotate: `${24 * toX}deg` },
      ],
    };
  });

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', left: x - width / 2, top: y - height / 2 }}
    >
      {/* Kept as one picture while it moves, like the cards of the pile. */}
      <Animated.View needsOffscreenAlphaCompositing renderToHardwareTextureAndroid={guess !== undefined} style={[shadowRoom(width), style]}>
        <HeldCard card={card} width={width} rarity={card.rarity} />
      </Animated.View>
    </View>
  );
}
