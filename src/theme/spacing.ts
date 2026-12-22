import { scale } from '@/utils/scale';

export const spacing = {
  xs: scale(4),
  sm: scale(8),
  md: scale(12),
  lg: scale(16),
  xl: scale(24),
  xxl: scale(32),
};

// Smallest comfortable touch size. Not scaled, so it never drops below 48.
export const MIN_TOUCH = 48;
