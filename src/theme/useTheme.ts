import { light, type Palette } from './colors';

// Dark mode later: add a second Palette in colors.ts and choose between them here.
export function useTheme(): Palette {
  return light;
}
