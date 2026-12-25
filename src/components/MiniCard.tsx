import { View } from 'react-native';

import { useTheme, type CardSkin } from '@/theme';

import { CARD_RATIO } from './BlankCard';
import { CORNER } from './CardBack';
import { Icon } from './Icon';

type Props = {
  width: number;
  colors: Pick<CardSkin, 'face' | 'edge' | 'line' | 'text'>;
  checked?: boolean;
};

// A very small plain card, next to a word.
export function MiniCard({ width, colors, checked = false }: Props) {
  const theme = useTheme();
  const shape = { width, height: width / CARD_RATIO, borderRadius: width * CORNER };

  return (
    <View style={{ transform: [{ rotate: '-5deg' }] }}>
      <View
        style={[
          shape,
          { position: 'absolute', top: width * 0.07, backgroundColor: theme[colors.edge] },
        ]}
      />
      <View
        style={[
          shape,
          {
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: theme[colors.line],
            backgroundColor: theme[colors.face],
          },
        ]}
      >
        {checked ? (
          <Icon name="check" size={width * 0.68} strokeWidth={3.6} color={colors.text} />
        ) : null}
      </View>
    </View>
  );
}
