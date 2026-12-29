import { useEffect, useState } from 'react';

const PART_MS = 50;

// How many parts of the page are there: none at first, and then one more each time, up to `count`. All at once they
// would hold up the screen for about 70 ms.
export function useParts(count: number) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (shown >= count) return;
    const timer = setTimeout(() => setShown(shown + 1), PART_MS);
    return () => clearTimeout(timer);
  }, [shown, count]);

  return shown;
}
