import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';

import { CARD_WIDTH, DESIGN_WIDTH, STAGE_HEIGHT } from './layout';
import { ResultPill } from './ResultPill';
import { SheetStack } from './SheetStack';
import { SwipeHint } from './SwipeHint';
import { SwipeCard } from './SwipeCard';
import type { Result } from './useChallenge';
import type { SwipeCardState } from './useSwipeCard';

type Props = {
  card?: ServerCard;
  nextCard?: ServerCard;
  result: Result | null;
  isFirstTime: boolean;
  swipe: SwipeCardState;
};

// The card, the sheets behind it and the result, as big as the free space allows.
export function CardStage({ card, nextCard, result, isFirstTime, swipe }: Props) {
  const [unit, setUnit] = useState<number>();
  const reducedMotion = useReducedMotion();
  const nextUrl = nextCard?.largeUrl;

  useEffect(() => {
    if (nextUrl) Image.prefetch(nextUrl);
  }, [nextUrl]);

  return (
    <View
      onLayout={({ nativeEvent: { layout } }) =>
        setUnit(Math.min(layout.width / DESIGN_WIDTH, layout.height / STAGE_HEIGHT))
      }
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
    >
      {unit ? (
        <>
          <SheetStack unit={unit} />
          {card ? <SwipeCard card={card} width={CARD_WIDTH * unit} swipe={swipe} /> : null}
        </>
      ) : null}
      {/* With motion on, the card itself shows a new user the three ways. */}
      {isFirstTime && reducedMotion ? <SwipeHint /> : null}
      {result ? <ResultPill result={result} /> : null}
    </View>
  );
}
