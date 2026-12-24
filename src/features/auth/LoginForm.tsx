import { useRef } from 'react';
import { View, type TextInputInstance } from 'react-native';

import { ErrorPill } from '@/components/ErrorPill';
import { TextField } from '@/components/TextField';
import { spacing } from '@/theme';

import type { Login } from './useLogin';

// The fields and the error. The button is not here, because it stays on the screen after signing in.
export function LoginForm({ login }: { login: Login }) {
  const passwordInput = useRef<TextInputInstance>(null);

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        testID="login-email"
        label="Email"
        icon="mail"
        value={login.email}
        onChangeText={login.setEmail}
        error={login.emailError}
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
        value={login.password}
        onChangeText={login.setPassword}
        error={login.passwordError}
        editable={!login.isPending}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={login.submit}
      />
      {login.error ? <ErrorPill testID="login-error" message={login.error} /> : null}
    </View>
  );
}
