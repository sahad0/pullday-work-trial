import { StyleSheet, View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { AppText } from '@/components/AppText';
import { FadeUp } from '@/components/FadeUp';
import { EIGHT_IN_GRID } from '@/features/onboarding/frames';
import { Page, StillCard } from '@/features/onboarding/Page';
import { Word } from '@/features/onboarding/Word';
import { RARITIES } from '@/theme';

const GRID_DOWN = 85; // lower than in the introduction, so the result of the last card has room above it
const WORD_LINE = 706; // the line "all 8" stands on

// "all 8", while the server picks the new card. The grid is there already, see Sorting.
export function AllSorted({ rarities }: { rarities: Rarity[] }) {
  const total = rarities.length;

  return (
    <Page>
      <EightInGrid rarities={rarities} />
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`All ${total} sorted. Getting your new card.`}
      >
        <Word
          size={150}
          dot={RARITIES.holo}
          style={{ transform: [{ translateX: 24 }, { translateY: WORD_LINE }] }}
        >
          {`all ${total}`}
        </Word>
        <AppText
          maxFontSizeMultiplier={1.4}
          style={{
            position: 'absolute',
            left: 28,
            top: WORD_LINE + 42,
            width: 356,
            fontSize: 22,
            lineHeight: 32,
          }}
        >
          Getting your new card
        </AppText>
      </View>
    </Page>
  );
}

// The eight lie in a grid, now with their colours. With `arrive` they come in one by one.
export function EightInGrid({
  rarities,
  arrive = false,
}: {
  rarities: Rarity[];
  arrive?: boolean;
}) {
  return rarities.map((rarity, index) => {
    const pose = EIGHT_IN_GRID[index % EIGHT_IN_GRID.length];
    const card = <StillCard {...pose} y={pose.y + GRID_DOWN} back={RARITIES[rarity].back} />;
    return (
      <View key={index} pointerEvents="none" style={StyleSheet.absoluteFill}>
        {arrive ? <FadeUp delay={index * 40}>{card}</FadeUp> : card}
      </View>
    );
  });
}
