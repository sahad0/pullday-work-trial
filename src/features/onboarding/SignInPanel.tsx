import type { ComponentProps } from 'react';
import { ScrollView } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { LoginForm } from '@/features/auth/LoginForm';
import { useLogin } from '@/features/auth/useLogin';
import { spacing } from '@/theme';

import { FRAME } from './frames';
import { MainButton } from './MainButton';

const BUTTONS = [
  { testID: 'login-submit', label: 'Sign in' },
  { testID: 'onboarding-next', label: 'Next' },
  { testID: 'onboarding-next', label: 'Next' },
  { testID: 'onboarding-start', label: "Let's play" },
];

type Props = {
  at: SharedValue<number>;
  step: number;
  bottom: number;
  style: ComponentProps<typeof Animated.View>['style'];
  onLayout: ComponentProps<typeof Animated.View>['onLayout'];
  onNext: () => void;
};

// The form and the main button. What the user types lives here, so a typed letter does not draw the
// whole picture again.
export function SignInPanel({ at, step, bottom, style, onLayout, onNext }: Props) {
  const login = useLogin();
  const signingIn = step === 0;
  const formFade = useAnimatedStyle(() => ({
    opacity: interpolate(
      at.value,
      [FRAME.signIn - 0.4, FRAME.signIn, FRAME.signIn + 0.7],
      [0, 1, 0],
      'clamp',
    ),
  }));

  return (
    <Animated.View
      onLayout={onLayout}
      pointerEvents="box-none"
      style={[
        { position: 'absolute', bottom, left: spacing.xl, right: spacing.xl, gap: spacing.md },
        style,
      ]}
    >
      {/* Still there for step 1, to fade out. */}
      {step < 2 ? (
        <Animated.View
          pointerEvents={signingIn ? 'auto' : 'none'}
          importantForAccessibility={signingIn ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!signingIn}
          style={[{ flexShrink: 1 }, formFade]}
        >
          {/* Scrolls only when the form is higher than the space above the keyboard. */}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <LoginForm login={login} />
          </ScrollView>
        </Animated.View>
      ) : null}
      <MainButton
        {...BUTTONS[step]}
        at={at}
        round={!signingIn}
        loading={login.isPending}
        onPress={signingIn ? login.submit : onNext}
      />
    </Animated.View>
  );
}
