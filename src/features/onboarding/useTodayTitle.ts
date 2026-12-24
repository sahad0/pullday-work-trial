import { useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LOGO_ROW, TEXT_MARGIN } from '@/features/daily/layout';
import { typography } from '@/theme';

import type { Pose } from './frames';

const { fontSize, lineHeight } = typography.hero;

// Of the giant "day" (see Word), as parts of its font size.
const DAY_WIDTH = 1.93;
const BASELINE_BELOW_MIDDLE = 0.35;

// Where the title of the Today screen is, so "day" can move into it. See TodayHeader: the title is right
// below the row with the logo. `day` is a place on the page of the picture.
export function useTodayTitle(toPage: (pose: Pose) => Pose) {
  const top = useSafeAreaInsets().top + LOGO_ROW;
  // Measured, because the letters and the space between them do not grow by the same amount when the font
  // of the phone is large. These are the sizes at the normal font, until the real ones are known.
  const [title, setTitle] = useState({ width: 3.1 * fontSize, height: lineHeight });
  const [dayWidth, setDayWidth] = useState(DAY_WIDTH * fontSize);

  const day = useMemo(() => {
    const size = dayWidth / DAY_WIDTH;
    return toPage({
      x: TEXT_MARGIN + title.width - dayWidth,
      y: top + title.height / 2 + BASELINE_BELOW_MIDDLE * size,
      size,
    });
  }, [dayWidth, title.width, title.height, top, toPage]);

  return {
    left: TEXT_MARGIN,
    top,
    day,
    onTitleLayout: (event: LayoutChangeEvent) => setTitle(event.nativeEvent.layout),
    onDayLayout: (event: LayoutChangeEvent) => setDayWidth(event.nativeEvent.layout.width),
  };
}
