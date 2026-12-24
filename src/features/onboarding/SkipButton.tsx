import { Pressable } from 'react-native';

import { AppText } from '@/components/AppText';
import { MIN_TOUCH } from '@/theme';

// A quiet word, so it does not compete with the main button.
export function SkipButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      testID="onboarding-skip"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Skip"
      style={({ pressed }) => ({
        minWidth: MIN_TOUCH,
        height: MIN_TOUCH,
        justifyContent: 'center',
        paddingHorizontal: 28,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {/* Larger, it would touch the marks of step 2 on a small phone. */}
      <AppText weight="bold" color="textSecondary" maxFontSizeMultiplier={1.5}>
        Skip
      </AppText>
    </Pressable>
  );
}
