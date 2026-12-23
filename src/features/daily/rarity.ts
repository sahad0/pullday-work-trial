import type { Rarity } from '@/api/contract';
import type { IconName } from '@/components/Icon';
import type { ColorName } from '@/theme';

export type Grade = {
  rarity: Rarity;
  arrow: IconName;
  button: ColorName;
  pill: ColorName;
  pillText: ColorName;
};

// The three ways to sort a card, in the order of the buttons.
export const GRADES: Grade[] = [
  { rarity: 'common', arrow: 'arrowLeft', button: 'surfaceMuted', pill: 'textPrimary', pillText: 'textOnPrimary' },
  { rarity: 'holo', arrow: 'arrowUp', button: 'accent', pill: 'accent', pillText: 'onAccent' },
  { rarity: 'rare', arrow: 'arrowRight', button: 'primarySoft', pill: 'primary', pillText: 'textOnPrimary' },
];
