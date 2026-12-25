import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { ApiError } from '@/api/errors';

import { signIn } from './auth';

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

// What the user typed, what is wrong with it, and the request.
export function useLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const sending = useRef(false); // Known at once, so the Done key and the button together send one request.
  // 'always': without internet it fails at once, instead of waiting for a connection.
  const login = useMutation({
    mutationFn: signIn,
    networkMode: 'always',
    onSettled: () => {
      sending.current = false;
    },
  });

  const submit = () => {
    setSubmitted(true);
    if (sending.current) return;
    login.reset(); // The error of the last try goes away, also when a field is empty.
    if (!email.trim() || !password) return;
    sending.current = true;
    Keyboard.dismiss();
    login.mutate({ email: email.trim(), password });
  };

  // The error was about the old text. A request that is still on its way is left alone.
  const edit = (setText: (text: string) => void) => (text: string) => {
    setText(text);
    if (login.isError) login.reset();
  };

  return {
    email,
    setEmail: edit(setEmail),
    password,
    setPassword: edit(setPassword),
    emailError: submitted && !email.trim() ? 'Enter your email.' : undefined,
    passwordError: submitted && !password ? 'Enter your password.' : undefined,
    error: login.error ? errorText(login.error) : undefined,
    isPending: login.isPending,
    submit,
  };
}

export type Login = ReturnType<typeof useLogin>;
