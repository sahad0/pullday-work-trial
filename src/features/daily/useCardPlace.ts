import { frameSizes } from '@/components/CardFrame';
import { usePage } from '@/features/onboarding/Page';

import { CARD_PLACE } from './layout';

// The card of the challenge on this screen: its middle and its size, in dp.
export function useCardPlace() {
  const page = usePage();
  const width = CARD_PLACE.size * page.scale;
  return {
    x: page.left + CARD_PLACE.x * page.scale,
    y: page.top + CARD_PLACE.y * page.scale,
    width,
    height: frameSizes(width).height,
  };
}
