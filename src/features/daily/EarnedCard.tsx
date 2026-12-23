import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { CardImage } from '@/components/CardImage';
import { FadeUp } from '@/components/FadeUp';
import { FitText } from '@/components/FitText';
import { PressableScale } from '@/components/PressableScale';
import { Burst } from '@/components/Shapes';
import { radius, spacing, useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';
import { scale } from '@/utils/scale';

import { TEXT_MARGIN } from './layout';

const IMAGE = scale(62);
const BURST = scale(34);

export function EarnedCard({ card }: { card: ServerCard }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const name = formatCardName(card.cardName);
  // What is left beside the picture and the burst.
  const textWidth = width - TEXT_MARGIN * 2 - BURST - spacing.sm - IMAGE - spacing.lg * 3;

  return (
    <FadeUp delay={150} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ flex: 1 }}>
        <PressableScale
          testID="see-todays-card"
          onPress={() => router.push(`/card/${card.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Earned: ${name}. See the card`}
          style={(pressed) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.xl,
            borderCurve: 'continuous',
            backgroundColor: pressed ? theme.accent : theme.accentSoft,
          })}
        >
          {/* A little taller than the yellow strip, so it sticks out above and below. */}
          <View style={{ marginVertical: -spacing.sm }}>
            <CardImage card={card} width={IMAGE} />
          </View>
          <FitText
            variant="heading"
            width={textWidth}
            maxFontSizeMultiplier={1.2}
            style={{ flex: 1, paddingVertical: spacing.sm }}
          >
            {`Earned: ${name}`}
          </FitText>
        </PressableScale>
      </View>
      <Burst width={BURST} />
    </FadeUp>
  );
}
