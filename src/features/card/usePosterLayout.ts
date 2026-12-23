import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_RATIO } from '@/components/BlankCard';
import { MIN_TOUCH, spacing, typography } from '@/theme';
import { scale } from '@/utils/scale';

const AIR = scale(24); // the least space above and below the card
const NAME_LINES = 2;
const STATUS_LINES = 3; // with a large font. Usually it is one.
const SHAPE_SIZE = 2.4; // at most, times the width of the card

// Where everything is on the page: the row of the back arrow, the stage with the card in the middle,
// then the words. The words get their room first, and the card takes what is left. So the place of the
// card is known before anything is drawn, and the card can fly there.
export function usePosterLayout() {
  const { width: screenWidth, height: screenHeight, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const { display, label } = typography;
  const nameHeight = NAME_LINES * display.lineHeight * Math.min(fontScale, display.maxScale);
  const statusHeight = STATUS_LINES * label.lineHeight * Math.min(fontScale, label.maxScale);
  const wordsHeight = nameHeight + statusHeight + spacing.xl;

  const stageTop = insets.top + MIN_TOUCH;
  const stageHeight = screenHeight - stageTop - wordsHeight - insets.bottom;

  const width = Math.min(screenWidth * 0.62, (stageHeight - AIR * 2) * CARD_RATIO);
  const height = width / CARD_RATIO;
  const card = { x: (screenWidth - width) / 2, y: stageTop + (stageHeight - height) / 2, width };

  // Not higher than the stage, so the shape is never behind the words.
  const size = Math.min(width * SHAPE_SIZE, stageHeight);
  const shape = { left: (screenWidth - size) / 2, top: stageTop + (stageHeight - size) / 2, size };

  return { card, shape, stageHeight };
}
