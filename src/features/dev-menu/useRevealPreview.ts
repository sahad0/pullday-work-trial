import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { api } from '@/api/client';
import type { Rarity } from '@/api/contract';
import { queryClient } from '@/api/queryClient';
import type { ServerCard } from '@/api/types';

const SAMPLES = { q: 'charizard', limit: 40 }; // Every rarity is among these.

// One request, and only the first time. It reads cards and changes nothing.
async function findSample(rarity: Rarity): Promise<ServerCard> {
  const cards = await queryClient.fetchQuery({
    queryKey: ['revealSamples'],
    queryFn: async () => (await api.get<{ items: ServerCard[] }>('/cards', { params: SAMPLES })).data.items,
    staleTime: Infinity,
    networkMode: 'always',
  });
  const card = cards.find((item) => item.rarity === rarity && item.imageOk);
  if (!card) throw new Error('No card of this rarity.');
  return card;
}

// The card that the reveal shows as a preview, or none.
export function useRevealPreview() {
  const [card, setCard] = useState<ServerCard>();
  const { mutate, variables, isPending, isError } = useMutation({
    mutationFn: findSample,
    networkMode: 'always',
    onSuccess: setCard,
  });

  return {
    card,
    open: (rarity: Rarity) => mutate(rarity),
    close: () => setCard(undefined),
    loading: isPending ? variables : undefined,
    error: isError ? 'Could not load a card. Check your internet and try again.' : undefined,
  };
}

export type RevealPreviewState = ReturnType<typeof useRevealPreview>;
