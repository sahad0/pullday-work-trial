import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useUser } from '@/features/auth/session';
import { loadUnrevealed } from '@/features/reveal/unrevealed';

import { readReminder } from './savedReminder';

const WAIT_MS = 700; // Today is seen first.

// Asks about the reminder once: on Today, right after the user has seen a won card. Any answer is saved, also
// a no, so it never comes back. After that it is only in Settings.
export function useAsk() {
  const userId = useUser()?.userId;
  const path = usePathname();
  const sawReveal = useRef(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (path === '/reveal') sawReveal.current = true;
    if (!userId) {
      // Signed out, or the login expired. The question must not stay above the sign-in screen.
      sawReveal.current = false;
      setAsking(false);
    }
    if (path !== '/' || !userId || !sawReveal.current) return;
    if (readReminder(userId) || loadUnrevealed(userId)) return; // Answered before, or left the reveal early.

    const timer = setTimeout(() => setAsking(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, [path, userId]);

  return { asking: asking && userId !== undefined, close: () => setAsking(false) };
}
