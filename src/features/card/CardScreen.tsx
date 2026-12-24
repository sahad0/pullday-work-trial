import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';

import { ApiError } from '@/api/errors';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { StateView } from '@/components/StateView';

import { CardView } from './CardView';
import { useCard, type KnownCard } from './useCard';
import type { TilePlace } from './useCardFlight';

const openBinder = () => router.dismissTo('/collection');
const goBack = () => (router.canGoBack() ? router.back() : openBinder());

// x, y, width and tilt: the picture of the tile that was tapped. Only the binder sends them.
type Params = { id: string; x?: string; y?: string; width?: string; tilt?: string };

export type CardViewProps = {
  id: string;
  card?: KnownCard;
  largeUrl?: string | null;
  owned?: boolean; // undefined: not known
  acquiredDay?: string;
  shines: boolean;
  from?: TilePlace;
  leave: () => void;
  problem: ReactNode; // shown in place of the card
};

export default function CardScreen() {
  const { id, x, y, width, tilt = 0 } = useLocalSearchParams<Params>();
  const { card, largeUrl, owned, acquiredDay, request } = useCard(id);

  let problem = null;
  if (request.isError && !card) {
    const notFound = request.error instanceof ApiError && request.error.status === 404;
    problem = notFound ? (
      <StateView
        title="Card not found."
        message="This card is not in the catalogue."
        action={{ label: 'Go to my binder', onPress: openBinder }}
      />
    ) : (
      <StateView
        title="This card didn't load."
        message="Check your internet and try again."
        action={{ label: 'Retry', onPress: () => request.refetch() }}
      />
    );
  }

  return (
    <CardView
      id={id}
      card={card}
      largeUrl={largeUrl}
      owned={owned}
      acquiredDay={acquiredDay}
      // Only the special cards, and only when the user has one.
      shines={Boolean(card && owned && RARITY_EFFECTS[card.rarity].special)}
      from={x === undefined ? undefined : { x: Number(x), y: Number(y), width: Number(width), tilt: Number(tilt) }}
      leave={goBack}
      problem={problem}
    />
  );
}
