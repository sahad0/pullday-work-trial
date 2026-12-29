import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CARD_RATIO } from '@/components/BlankCard';
import type { CardBackVariant } from '@/components/CardBack';
import { ThickCard } from '@/components/ThickCard';

import { LyingCard } from './LyingCard';

// A drawn card on the corner of a poster. `children` is what is written on the card.
export function DrawnCard({
  width,
  back,
  asPicture,
  children,
}: {
  width: number;
  back: CardBackVariant;
  asPicture?: boolean;
  children?: ReactNode;
}) {
  return (
    <LyingCard width={width} height={width / CARD_RATIO} asPicture={asPicture}>
      {/* The words count from the corner of the card. */}
      <View>
        <ThickCard width={width} back={back} shadow={false} />
        {children}
      </View>
    </LyingCard>
  );
}
