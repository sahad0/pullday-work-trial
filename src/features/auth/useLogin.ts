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
  // 'always': without internet it fails at once, instead of waiting for a connection.
  const sending = useRef(false); // Known at once, so the Done key and the button together send one request.
  const login = useMutation({
    mutationFn: signIn,
    networkMode: 'always',
    onSettled: () => {
      sending.current = false;
    },
  });

  const submit = () => {
    setSubmitted(true);
    if (!email.trim() || !password || sending.current) return;
    sending.current = true;
    Keyboard.dismiss();
    login.mutate({ email: email.trim(), password });
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    emailError: submitted && !email.trim() ? 'Enter your email.' : undefined,
    passwordError: submitted && !password ? 'Enter your password.' : undefined,
    error: login.error ? errorText(login.error) : undefined,
    isPending: login.isPending,
    submit,
  };
}

export type Login = ReturnType<typeof useLogin>;
