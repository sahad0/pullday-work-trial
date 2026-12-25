import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { CardFrame } from '@/components/CardFrame';
import { ThickCard } from '@/components/ThickCard';
import { Hand } from '@/features/onboarding/Hand';
import { EMPTY_CARD, spacing } from '@/theme';
import { DESIGN_WIDTH } from '@/utils/scale';

import { HEADER_SIDE, type TileSizes } from './tile';

// For a user without a card: two empty places, and the hand that brings the first card.
export function FirstCard({ sizes }: { sizes: TileSizes }) {
  const unit = useWindowDimensions().width / DESIGN_WIDTH;

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={{ flexDirection: 'row', height: 330 * unit, paddingTop: 15 * unit }}>
          {[0, 1].map((place) => (
            <View key={place} style={{ width: sizes.width, alignItems: 'center' }}>
              <View style={{ transform: [{ rotate: `${sizes.tilts[place]}deg` }] }}>
                <CardFrame width={sizes.frameWidth} colors={EMPTY_CARD} />
              </View>
            </View>
          ))}
        </View>
        <View
          style={{
            position: 'absolute',
            left: 39 * unit,
            top: 3 * unit,
            transform: [{ rotate: '-9deg' }],
          }}
        >
          <ThickCard width={150 * unit} back="gold" />
        </View>
        <View style={{ position: 'absolute', left: 136 * unit, top: 182 * unit }}>
          <Hand />
        </View>
      </View>
      <AppText variant="title" accessibilityRole="header" style={{ marginLeft: HEADER_SIDE }}>
        Win your first card
      </AppText>
      <Button
        flat
        label="Start daily pull"
        icon="next"
        onPress={() => router.navigate('/challenge')}
      />
    </View>
  );
}
