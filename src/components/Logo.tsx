import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { AppText } from './AppText';

export function Logo() {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel="Pullday"
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <Svg width={scale(26)} height={scale(26)} viewBox="0 0 26 26">
        <Rect x={3} y={5} width={13} height={18} rx={3} fill={theme.primarySoft} rotation={-10} origin="9, 14" />
        <Rect x={9} y={3} width={14} height={20} rx={3} fill={theme.primary} rotation={6} origin="16, 13" />
      </Svg>
      <AppText variant="heading" weight="extraBold">
        pullday<AppText variant="heading" weight="extraBold" color="primary">.</AppText>
      </AppText>
    </View>
  );
}
