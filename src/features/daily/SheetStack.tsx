import { View } from 'react-native';

import { useTheme, type ColorName } from '@/theme';

type Sheet = { x: number; y: number; width: number; height: number; angle: number; color: ColorName };

// Back to front. x and y are the distance from the middle of the card to the middle of the sheet.
const SHEETS: Sheet[] = [
  { x: -39, y: 49, width: 210, height: 350, angle: -8, color: 'sheet' },
  { x: 75, y: -9, width: 210, height: 437, angle: 8, color: 'sheetDeep' },
  { x: 36, y: -60, width: 225, height: 350, angle: -8, color: 'sheet' },
  { x: -70, y: 18.5, width: 210, height: 350, angle: -12, color: 'sheetDeep' },
  { x: -45, y: 7, width: 228, height: 380, angle: -7, color: 'sheet' },
  { x: -22, y: -9, width: 249, height: 415, angle: -3, color: 'sheet' },
];

// Decoration: the cards still to come. They never move.
export function SheetStack({ unit }: { unit: number }) {
  const theme = useTheme();

  return SHEETS.map(({ x, y, width, height, angle, color }, index) => (
    <View
      key={index}
      style={{
        position: 'absolute',
        width: width * unit,
        height: height * unit,
        borderRadius: 26 * unit,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: theme.accentSoft,
        backgroundColor: theme[color],
        transform: [{ translateX: x * unit }, { translateY: y * unit }, { rotate: `${angle}deg` }],
      }}
    />
  ));
}
