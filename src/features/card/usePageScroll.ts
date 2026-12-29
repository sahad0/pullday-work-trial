import { useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';

const LONGEST_SCROLL_MS = 500; // to the top, before the card flies without waiting for it

export type PageScroll = ReturnType<typeof usePageScroll>;

// How far the page of a card is scrolled. `nameBottom` is the end of the giant name: below it the bar at the
// top shows the name.
export function usePageScroll(nameBottom: number) {
  const ref = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const whenOnTop = useRef<() => void>(undefined);
  const [isPastName, setPastName] = useState(false);

  const arrive = () => {
    const next = whenOnTop.current;
    whenOnTop.current = undefined;
    next?.();
  };

  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = nativeEvent.contentOffset.y;
    setPastName(offset.current > nameBottom); // React does nothing when the answer is the same.
    if (offset.current <= 0) arrive();
  };

  // Scrolls to the top, and then calls `next`. At once when the page is there already.
  const toTop = (next: () => void) => {
    if (offset.current <= 0) {
      next();
      return;
    }
    whenOnTop.current = next;
    ref.current?.scrollTo({ y: 0, animated: true });
    setTimeout(arrive, LONGEST_SCROLL_MS); // Does nothing when the page has arrived.
  };

  return { ref, onScroll, isPastName, toTop };
}
