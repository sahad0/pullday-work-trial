import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { radius, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { HeroArt } from './HeroArt';
import { TEXT_MARGIN } from './layout';
import { StreakHero } from './StreakHero';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';

// The same layout as the loaded screen, so nothing jumps when the data arrives. What moves in
// (the cards, the streak and its days) is left out, so it moves in once.
export function TodayLoading() {
  return (
    <TodayLayout button={{ label: 'Loading', loading: true, onPress: () => {} }}>
      <TodayHeader />
      <StreakHero />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ marginTop: scale(17), paddingHorizontal: TEXT_MARGIN }}
      >
        <Bone>
          <AppText variant="headline">Your daily pull</AppText>
        </Bone>
        <Bone>
          <AppText variant="heading">8 cards. 1 new collectible.</AppText>
        </Bone>
      </View>
      <HeroArt>{() => null}</HeroArt>
    </TodayLayout>
  );
}

// A grey bar exactly as big as the text that will replace it.
function Bone({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={{ alignSelf: 'flex-start' }}>
      <View
        style={{
          position: 'absolute',
          top: '15%',
          bottom: '15%',
          left: 0,
          right: 0,
          borderRadius: radius.sm,
          borderCurve: 'continuous',
          backgroundColor: theme.surfaceMuted,
        }}
      />
      <View style={{ opacity: 0 }}>{children}</View>
    </View>
  );
}
