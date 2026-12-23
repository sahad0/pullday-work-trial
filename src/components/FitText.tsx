import { useWindowDimensions } from 'react-native';

import { typography } from '@/theme';

import { AppText, type AppTextProps } from './AppText';

// A long name may go on a new line after these, but nowhere else inside a word.
const BREAKS = /(?<=[-./])/;
const INVISIBLE_BREAK = '\u200B';

// The width of a word in Poppins Bold, as a part of the font size. Checked with every word of the
// card and set names: it is right or a little too wide.
function wordWidth(word: string): number {
  return [...word].reduce((width, letter) => {
    if ('mwMW'.includes(letter)) return width + 1;
    return width + ("iljtfrI.'".includes(letter) ? 0.42 : 0.7);
  }, 0);
}

type Props = AppTextProps & { children: string; width: number };

// Text that gets smaller when its longest word is wider than `width`. Android would cut that word in two.
export function FitText({ children, width, variant = 'body', maxFontSizeMultiplier, style, ...rest }: Props) {
  const { fontScale } = useWindowDimensions();
  const { fontSize, lineHeight } = typography[variant];
  const maxScale = maxFontSizeMultiplier ?? typography[variant].maxScale;

  const parts = children.split(BREAKS);
  const longest = Math.max(...parts.flatMap((part) => part.split(' ')).map(wordWidth));
  const shrink = Math.min(1, width / (longest * fontSize * Math.min(fontScale, maxScale)));

  return (
    <AppText
      variant={variant}
      maxFontSizeMultiplier={maxScale}
      {...rest}
      style={[{ fontSize: fontSize * shrink, lineHeight: lineHeight * shrink }, style]}
    >
      {parts.join(INVISIBLE_BREAK)}
    </AppText>
  );
}
