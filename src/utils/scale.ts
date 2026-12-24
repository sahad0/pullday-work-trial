import { Dimensions } from 'react-native';

// The large art and the giant words are drawn on a screen this wide.
export const DESIGN_WIDTH = 412;

const BASE_WIDTH = 390;
const STRENGTH = 0.5; // 0 = never scale, 1 = scale fully with the screen width
const MIN = 0.85;
const MAX = 1.25;

const { width, height } = Dimensions.get('window');
const screenRatio = Math.min(width, height) / BASE_WIDTH;
const factor = Math.min(MAX, Math.max(MIN, 1 + (screenRatio - 1) * STRENGTH));

export function scale(size: number): number {
  return Math.round(size * factor);
}
