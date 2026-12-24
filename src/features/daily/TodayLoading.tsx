import { View, type LayoutChangeEvent } from 'react-native';

import type { ServerMe } from '@/api/types';
import { AppText } from '@/components/AppText';
import { scale } from '@/utils/scale';

import { Bone } from './Bone';
import { HeroArt } from './HeroArt';
import { HeroCards } from './HeroCards';
import { useLanding } from './landing';
import { TEXT_MARGIN } from './layout';
import { StreakHero } from './StreakHero';
import { StreakLine } from './StreakLine';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { expectsHeroCards } from './useDaily';

type Props = {
  me?: ServerMe; // Only after signing in. Any other time the streak moves in with the rest.
  onArtLayout?: (event: LayoutChangeEvent) => void;
};

// The same layout as the loaded screen, so nothing jumps when the data arrives. What moves in
// (the cards, the streak and its days) is left out, so it moves in once.
// After signing in the cards and the streak are already in their place, and the button is a placeholder too.
export function TodayLoading({ me, onArtLayout }: Props) {
  const landed = useLanding()?.landed;
  const cards = !me || expectsHeroCards(me);

  return (
    <TodayLayout button={landed ? undefined : { label: 'Loading', loading: true, onPress: () => {} }}>
      <TodayHeader />
      {me?.todayCompleted ? <StreakLine streak={me.streak} /> : <StreakHero streak={me?.streak} />}
      {cards ? (
        <>
          <View style={{ marginTop: scale(17), paddingHorizontal: TEXT_MARGIN }}>
            <Bone>
              <AppText variant="headline">Your daily pull</AppText>
            </Bone>
            <Bone>
              <AppText variant="heading" weight="medium">
                8 cards. 1 new collectible.
              </AppText>
            </Bone>
          </View>
          <View onLayout={onArtLayout} style={{ flex: 1 }}>
            {landed ? <HeroCards still /> : <HeroArt>{() => null}</HeroArt>}
          </View>
        </>
      ) : null}
    </TodayLayout>
  );
}
