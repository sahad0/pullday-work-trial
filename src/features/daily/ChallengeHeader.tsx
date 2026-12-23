import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

type Props = { current: number; done: number; total: number; onBack: () => void };

export function ChallengeHeader({ current, done, total, onBack }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: -scale(3),
        paddingLeft: spacing.sm,
        paddingRight: scale(21),
      }}
    >
      <PressableScale
        testID="challenge-back"
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back to Today. Your progress is saved"
        style={(pressed) => ({
          width: MIN_TOUCH,
          height: MIN_TOUCH,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.full,
          backgroundColor: pressed ? theme.surfaceMuted : undefined,
        })}
      >
        <Icon name="arrowLeft" size={27} strokeWidth={2.2} />
      </PressableScale>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flex: 1, flexDirection: 'row', gap: 3, marginLeft: scale(20), marginRight: scale(34) }}
      >
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              height: scale(7),
              borderRadius: radius.full,
              backgroundColor: index < done ? theme.primary : theme.border,
            }}
          />
        ))}
      </View>
      <AppText
        testID="swipe-progress"
        variant="heading"
        maxFontSizeMultiplier={1.3}
        accessibilityLabel={`Card ${current} of ${total}`}
      >
        {current} of {total}
      </AppText>
    </View>
  );
}
