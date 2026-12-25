import { View } from 'react-native';

import { FitText } from '@/components/FitText';
import type { ColorName } from '@/theme';
import { formatCardName } from '@/utils/format';

type Props = { name: string; middle: number; width: number; color: ColorName };

// The name of the card, around the line `middle` of the page. A long name is smaller and gets two lines.
export function CardNameLine({ name, middle, width, color }: Props) {
  const text = formatCardName(name);
  const variant = text.length > 14 ? 'title' : 'headline';

  return (
    <View
      style={{
        position: 'absolute',
        left: 28,
        top: middle - 50,
        width,
        height: 100,
        justifyContent: 'center',
      }}
    >
      <FitText
        variant={variant}
        color={color}
        width={width}
        maxLines={2}
        maxFontSizeMultiplier={1.1}
        accessibilityRole="header"
      >
        {text}
      </FitText>
    </View>
  );
}
