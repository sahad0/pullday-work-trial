import { View, type ViewStyle } from 'react-native';

import { FADED, useTheme, type ColorName } from '@/theme';

type Props = { width: number; height: number; color?: ColorName; style?: ViewStyle };

// Stands in the place of a value that is still loading. It does not move.
export function ValueBar({ width, height, color = 'borderEdge', style }: Props) {
  const theme = useTheme();
  return (
    <View
      style={[
        { width, height, borderRadius: height / 3, backgroundColor: theme[color], opacity: FADED },
        style,
      ]}
    />
  );
}
