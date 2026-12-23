import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Flame } from '@/components/Flame';
import { scale } from '@/utils/scale';

export function BinderStreak({ streak }: { streak: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${streak} day streak`}
      style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, marginRight: -4 }}
    >
      <Flame size={scale(30)} />
      <View>
        <AppText
          variant="heading"
          weight="extraBold"
          style={{ fontSize: scale(26), lineHeight: scale(28), paddingLeft: 3 }}
        >
          {streak}
        </AppText>
        {/* Moved up, because the design sets these two lines closer than the font does. */}
        <AppText variant="caption" style={{ fontSize: scale(11), marginTop: -scale(5) }}>
          day streak
        </AppText>
      </View>
    </View>
  );
}
