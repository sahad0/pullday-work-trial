import { useState } from 'react';
import { Keyboard } from 'react-native';

import { DEFAULT_BASE_URL, getBaseUrl } from '@/api/client';

import { changeServer, checkServerUrl } from './changeServer';

// The text field with the server, and changing it.
export function useServerUrl() {
  const [current, setCurrent] = useState(getBaseUrl);
  const [text, setText] = useState(current);
  const [error, setError] = useState<string>();
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState<string>(); // The new server, while the question is open.
  const typed = text.trim().replace(/\/+$/, ''); // Every path starts with its own slash.

  const ask = (url: string) => {
    Keyboard.dismiss();
    const problem = checkServerUrl(url);
    setError(problem);
    if (!problem) setAsking(url);
  };

  const confirm = () => {
    if (asking === undefined) return;
    const url = asking;
    setAsking(undefined);
    changeServer(url);
    setCurrent(url);
    setText(url);
    setChanged(true);
  };

  return {
    current,
    text,
    setText: (value: string) => {
      setText(value);
      setError(undefined);
      setChanged(false);
    },
    error,
    changed,
    isCurrent: typed === current,
    isDefault: current === DEFAULT_BASE_URL,
    apply: () => ask(typed),
    backToDefault: () => ask(DEFAULT_BASE_URL),
    isAsking: asking !== undefined,
    confirm,
    cancel: () => setAsking(undefined),
  };
}

export type ServerUrl = ReturnType<typeof useServerUrl>;
