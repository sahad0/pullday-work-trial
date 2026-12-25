import { Platform } from 'react-native';

import { scale } from '@/utils/scale';

export type FontWeight = 'medium' | 'bold' | 'extraBold';

// The fonts are built into the app (expo-font in app.json). Android names a font after its file, iOS uses the
// PostScript name inside the file. iOS is not tested.
export const fontFamily: Record<FontWeight, string> = Platform.select({
  ios: { medium: 'Poppins-Medium', bold: 'Poppins-Bold', extraBold: 'Poppins-ExtraBold' },
  default: {
    medium: 'Poppins_500Medium',
    bold: 'Poppins_700Bold',
    extraBold: 'Poppins_800ExtraBold',
  },
});

// maxScale is how far the phone's font size setting can enlarge the text. Big text is easy to
// read already, so it grows little. Body is what people read, so it can double.
// Big text is set tight. Tighter than this, Android cuts the tails of letters like "y".
function textStyle(
  size: number,
  lineHeight: number,
  weight: FontWeight,
  maxScale: number,
  letterSpacing = 0,
) {
  return { fontSize: scale(size), lineHeight: scale(lineHeight), weight, maxScale, letterSpacing };
}

export const typography = {
  numeral: textStyle(92, 99, 'extraBold', 1.1, 2),
  hero: textStyle(54, 64, 'extraBold', 1.15, -1.5),
  headline: textStyle(43, 52, 'extraBold', 1.15, -1),
  title: textStyle(32, 40, 'extraBold', 1.25, -0.75),
  subhead: textStyle(23.5, 31, 'extraBold', 1.25),
  heading: textStyle(20, 28, 'bold', 1.6),
  large: textStyle(18, 26, 'medium', 1.5),
  body: textStyle(16, 24, 'medium', 2),
  label: textStyle(14, 21, 'bold', 1.5),
};

export type TextVariant = keyof typeof typography;
