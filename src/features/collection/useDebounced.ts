import { useEffect, useState } from 'react';

const DELAY_MS = 300;

// Follows the typed text once the user stops typing. Clearing the text does not wait.
export function useDebounced(text: string): string {
  const [debounced, setDebounced] = useState(text);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text), text === '' ? 0 : DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return debounced;
}
