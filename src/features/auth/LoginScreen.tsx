import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { ApiError } from '@/api/errors';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorPill } from '@/components/ErrorPill';
import { FadeUp } from '@/components/FadeUp';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { Underline } from '@/components/Shapes';
import { TextField } from '@/components/TextField';
import { spacing } from '@/theme';
import { scale } from '@/utils/scale';

import { signIn } from './auth';
import { LoginArt } from './LoginArt';

function errorText(error: Error): string {
  const code = error instanceof ApiError ? error.code : 'unknown';
  switch (code) {
    case 'invalid_credentials':
      return 'Email or password is incorrect.';
    case 'network':
      return "Can't connect. Check your internet and try again.";
    case 'timeout':
      return 'The server is taking too long. Try again.';
    default:
      return 'Something went wrong. Try again.';
  }
}

export default function LoginScreen() {
  const passwordInput = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  // 'always': without internet it fails at once, instead of waiting for a connection.
  const login = useMutation({ mutationFn: signIn, networkMode: 'always' });

  const emailError = submitted && !email.trim() ? 'Enter your email.' : undefined;
  const passwordError = submitted && !password ? 'Enter your password.' : undefined;

  const submit = () => {
    setSubmitted(true);
    if (!email.trim() || !password || login.isPending) return;
    login.mutate({ email: email.trim(), password });
  };

  return (
    <Screen scroll>
      {/* Above the art, so the big shape stays behind the logo. */}
      <View style={{ alignItems: 'center', zIndex: 1 }}>
        <Logo />
      </View>
      <LoginArt />

      <FadeUp delay={150} style={{ marginBottom: spacing.xl }}>
        <AppText variant="display" accessibilityRole="header">
          Welcome to Pullday.
        </AppText>
        <Underline width={scale(210)} />
      </FadeUp>

      <FadeUp delay={250} style={{ gap: spacing.md }}>
        <TextField
          testID="login-email"
          label="Email"
          icon="mail"
          value={email}
          onChangeText={setEmail}
          error={emailError}
          editable={!login.isPending}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordInput.current?.focus()}
        />
        <TextField
          ref={passwordInput}
          testID="login-password"
          label="Password"
          icon="lock"
          secure
          value={password}
          onChangeText={setPassword}
          error={passwordError}
          editable={!login.isPending}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={submit}
        />

        {login.error ? <ErrorPill testID="login-error" message={errorText(login.error)} /> : null}

        <Button testID="login-submit" label="Sign in" onPress={submit} loading={login.isPending} />
      </FadeUp>
    </Screen>
  );
}
