import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';

import { ApiError } from '@/api/errors';
import type { ServerMe } from '@/api/types';

import { moveDay, resetAccount, resetToday } from './debugActions';

const ACTIONS = {
  back: { run: () => moveDay(-1), done: (me: ServerMe) => `Done. The day is now ${me.today}.` },
  forward: { run: () => moveDay(1), done: (me: ServerMe) => `Done. The day is now ${me.today}.` },
  resetToday: { run: resetToday, done: () => 'Done. Today can be played again.' },
  resetAccount: { run: resetAccount, done: () => 'Done. The account is back at its start.' },
};
export type ActionName = keyof typeof ACTIONS;

function errorText(error: Error, name?: ActionName): string {
  const { code, message } =
    error instanceof ApiError ? error : { code: 'unknown', message: error.message };
  switch (code) {
    case 'network':
    case 'timeout':
      // The server can have moved the day without us getting the answer. Moving again would be one too many.
      return name === 'back' || name === 'forward'
        ? 'No answer from the server. Check your internet and the server URL. Check the day above before trying again.'
        : 'No answer from the server. Check your internet and the server URL.';
    case 'unauthorized':
      return 'Your login has expired. Sign in again.';
    case 'not_found':
      return 'This server has its debug tools switched off.';
    default:
      return `Failed. ${message}`;
  }
}

// The actions that ask the server. Only one at a time.
export function useDebugAction() {
  const running = useRef(false); // Known at once, so a fast double tap sends one request.
  // 'always': without internet it fails at once, instead of waiting for a connection.
  const { mutate, variables, data, error, isPending } = useMutation({
    mutationFn: (name: ActionName) => ACTIONS[name].run(),
    networkMode: 'always',
    onSettled: () => {
      running.current = false;
    },
  });

  return {
    run: (name: ActionName) => {
      if (running.current) return;
      running.current = true;
      mutate(name);
    },
    name: variables, // the last one
    isPending,
    done: variables && data ? ACTIONS[variables].done(data) : undefined,
    error: error ? errorText(error, variables) : undefined,
  };
}

export type DebugAction = ReturnType<typeof useDebugAction>;
