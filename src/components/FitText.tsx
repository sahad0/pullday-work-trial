import { useWindowDimensions } from 'react-native';

import { typography } from '@/theme';

import { AppText, type AppTextProps } from './AppText';

// A long name may go on a new line after these, but nowhere else inside a word, and not in "25-26".
const BREAKS = /(?<=[-./])(?!\d)/;
const INVISIBLE_BREAK = '\u200B';

// The width of a word in Poppins Bold, as a part of the font size. Checked with every word of the
// card and set names: a few percent too wide, because Android rounds the font size up to a whole pixel.
function wordWidth(word: string): number {
  return [...word].reduce((width, letter) => {
    if ('mwMW'.includes(letter)) return width + 1;
    return width + ("iljtfrI.'".includes(letter) ? 0.42 : 0.73);
  }, 0);
}

// How many lines the text takes. `room` is the width of a line, as a part of the font size.
function countLines(parts: string[], room: number): number {
  let lines = 1;
  let used = 0;
  for (const word of parts.flatMap((part) => part.split(/(?<= )/))) {
    if (used > 0 && used + wordWidth(word.trim()) > room) {
      lines += 1;
      used = 0;
    }
    used += wordWidth(word);
  }
  return lines;
}

type Props = AppTextProps & { children: string; width: number; maxLines?: number };

// Text that gets smaller when its longest word is wider than `width`. Android would cut that word in two.
// With `maxLines` it also gets smaller until it fits in that many lines, so nothing is cut off.
export function FitText({ children, width, maxLines, variant = 'body', maxFontSizeMultiplier, style, ...rest }: Props) {
  const { fontScale } = useWindowDimensions();
  const { fontSize, lineHeight } = typography[variant];
  const maxScale = maxFontSizeMultiplier ?? typography[variant].maxScale;

  const parts = children.split(BREAKS);
  const longest = Math.max(...parts.flatMap((part) => part.split(' ')).map(wordWidth));
  const fullSize = fontSize * Math.min(fontScale, maxScale);
  let shrink = Math.min(1, width / (longest * fullSize));
  while (maxLines && countLines(parts, width / (fullSize * shrink)) > maxLines) shrink *= 0.95;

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
