import { useEffect, useState } from 'react';

import { useScreenReader } from './useScreenReader';

export const UNDO_MS = 3000;

// How long the most recent swipe can be taken back. Only in memory: after the app was closed there is nothing to undo.
export function useUndoWindow(total: number) {
  const [isOpen, setIsOpen] = useState(false);
  const [isFirst, setIsFirst] = useState(false); // the first time on this phone, so the key also shows the seconds
  // Counted, so every swipe starts the time again: also the same card, swiped again right after an undo.
  const [swipes, setSwipes] = useState(0);
  const hasLimit = !useScreenReader(); // With a screen reader, finding the key takes longer.

  useEffect(() => {
    if (!isOpen || !hasLimit) return;
    // Closes when the time is up.
    const timer = setTimeout(() => setIsOpen(false), UNDO_MS);
    // Runs for the next swipe, for an undo and when the screen closes. So there is never more than one timer.
    return () => clearTimeout(timer);
  }, [isOpen, swipes, hasLimit]);

  return {
    canUndo: isOpen,
    isFirst,
    swipes,
    hasLimit,
    // Each swipe opens it again with the full time. The 8th and final card closes it: the day is complete.
    openUndo: (index: number, first: boolean) => {
      setIsOpen(index < total - 1);
      setIsFirst(first);
      setSwipes((count) => count + 1);
    },
    // An undo closes it: only one card can be taken back.
    closeUndo: () => setIsOpen(false),
  };
}

export type UndoWindow = Omit<ReturnType<typeof useUndoWindow>, 'openUndo' | 'closeUndo'>;
