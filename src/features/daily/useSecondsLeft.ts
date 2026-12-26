import { useEffect, useState } from 'react';

const SECOND = 1000;

// Counts down from `ms` in whole seconds, and stays at 1.
export function useSecondsLeft(ms: number) {
  const [seconds, setSeconds] = useState(Math.ceil(ms / SECOND));

  useEffect(() => {
    if (seconds <= 1) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), SECOND);
    return () => clearTimeout(timer);
  }, [seconds]);
  return seconds;
}
