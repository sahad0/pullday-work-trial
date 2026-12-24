import type { Rarity } from '@/api/contract';

import { common } from './common';
import { holoStar } from './holoStar';
import type { Moment } from './moment';
import { rare } from './rare';

// Which reveal each rarity gets. To try another one, write its file and change the line here.
export const MOMENTS: Record<Rarity, Moment> = { common, rare, holo: holoStar };
