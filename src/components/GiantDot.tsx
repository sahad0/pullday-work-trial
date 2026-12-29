import { View } from 'react-native';

import { useTheme, type CardSkin } from '@/theme';
import { GIANT_DOT } from '@/utils/giantText';

type Props = { size: number; skin: Pick<CardSkin, 'face' | 'edge' | 'line'> }; // the font size of the word

// The full stop of a giant word: a tiny thick card. Its place and its angle come from the view around it.
export function GiantDot({ size, skin }: Props) {
  const theme = useTheme();
  const shape = {
    width: GIANT_DOT.width * size,
    height: GIANT_DOT.height * size,
    borderRadius: GIANT_DOT.corner * size,
  };

  return (
    <View>
      <View
        style={[
          shape,
          {
            position: 'absolute',
            top: GIANT_DOT.edge * size,
            backgroundColor: theme[skin.edge],
          },
        ]}
      />
      <View
        style={[
          shape,
          {
            borderWidth: GIANT_DOT.line * size,
            borderColor: theme[skin.line],
            backgroundColor: theme[skin.face],
          },
        ]}
      />
    </View>
  );
}
