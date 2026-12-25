import { useWindowDimensions, View } from 'react-native';

import { BigWord, type CardBackVariant } from '@/components/CardBack';
import type { ColorName } from '@/theme';
import { formatCount, formatDays } from '@/utils/format';
import { fitLine } from '@/utils/giantText';

import { DrawnCard } from './DrawnCard';

// Gold on a violet poster, violet on a yellow one.
const BEST_CARDS = {
  gold: { back: 'goldStar', words: 'onAccent', number: 'primary' },
  violet: { back: 'violetStar', words: 'textOnPrimary', number: 'accent' },
} satisfies Record<string, { back: CardBackVariant; words: ColorName; number: ColorName }>;

// "my best" grows at most this much with the font size of the phone. Then it is as wide as the card allows.
const LABEL_GROWTH = 1.4;

// The best streak. A long number gets smaller until it fits.
export function BestCorner({
  best,
  color,
  width,
}: {
  best: number;
  color: keyof typeof BEST_CARDS;
  width: number;
}) {
  const { fontScale } = useWindowDimensions();
  const label = width * 0.15 * Math.min(fontScale, LABEL_GROWTH);
  const { back, words, number } = BEST_CARDS[color];
  const text = formatCount(best);
  const days = formatDays(best);

  return (
    <View accessible accessibilityLabel={`My best: ${best} ${days}`}>
      <DrawnCard width={width} back={back}>
        <BigWord
          text="my best"
          size={label}
          left={width * 0.09}
          baseline={width * 0.24}
          color={words}
        />
        <BigWord
          text={text}
          size={fitLine(text, width * 0.6, width * 0.84)}
          left={width * 0.07}
          baseline={width * 0.75}
          color={number}
        />
        <BigWord
          text={days}
          size={width * 0.25}
          left={width * 0.09}
          baseline={width * 0.98}
          color={words}
        />
      </DrawnCard>
    </View>
  );
}
