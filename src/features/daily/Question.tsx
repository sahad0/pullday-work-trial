import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme';
import { scale } from '@/utils/scale';

export function Question() {
  const theme = useTheme();

  return (
    <View style={{ marginTop: scale(19), paddingHorizontal: scale(25) }}>
      <AppText variant="question" accessibilityRole="header">
        What rarity{'\n'}is this?
      </AppText>
      <View style={{ position: 'absolute', right: scale(26), bottom: -scale(16) }}>
        <Svg width={scale(62)} height={scale(72)} viewBox="0 0 62 72">
          <Path
            d="M29 5L5.5 33M53.5 31L17.5 49.5M56 63.5L30.5 65.5"
            stroke={theme.accent}
            strokeWidth={9.5}
            strokeLinecap="round"
          />
        </Svg>
      </View>
    </View>
  );
}
