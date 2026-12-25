import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Page } from '@/features/onboarding/Page';
import { radius, spacing, useTheme } from '@/theme';

// At `y` of the page. Only with reduced motion: otherwise the card itself shows a new user the three ways.
export function SwipeHint({ y }: { y: number }) {
  const theme = useTheme();
  if (!useReducedMotion()) return null;

  return (
    <Page>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: y, alignItems: 'center' }}
      >
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            borderRadius: radius.lg,
            backgroundColor: theme.surface,
          }}
        >
          <AppText variant="label" align="center" maxFontSizeMultiplier={1.25}>
            Swipe the card left, up or right
          </AppText>
        </View>
      </View>
    </Page>
  );
}
