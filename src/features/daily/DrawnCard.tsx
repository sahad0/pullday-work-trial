import type { ReactNode } from 'react';

import { CARD_RATIO } from '@/components/BlankCard';
import type { CardBackVariant } from '@/components/CardBack';
import { ThickCard } from '@/components/ThickCard';

import { LyingCard } from './LyingCard';

// A drawn card on the corner of a poster. `children` is what is written on the card.
export function DrawnCard({
  width,
  back,
  children,
}: {
  width: number;
  back: CardBackVariant;
  children?: ReactNode;
}) {
  return (
    <LyingCard width={width} height={width / CARD_RATIO}>
      <ThickCard width={width} back={back} shadow={false} />
      {children}
    </LyingCard>
  );
}
