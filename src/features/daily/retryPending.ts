import { focusManager, onlineManager } from '@tanstack/react-query';

// How long to wait before each new try. The last one repeats.
const WAITS_MS = [3_000, 6_000, 12_000, 15_000];

// Calls `send` again and again, while the app is open and online. After a pause it starts with the short
// waits again. The answer is the function that stops it.
export function keepTrying(send: () => Promise<unknown>) {
  let timer: ReturnType<typeof setTimeout>;
  let tries = 0;
  let stopped = false;

  const planNext = () => {
    clearTimeout(timer);
    if (stopped || !focusManager.isFocused() || !onlineManager.isOnline()) return;
    timer = setTimeout(tryAgain, WAITS_MS[Math.min(tries, WAITS_MS.length - 1)]);
  };
  // The next wait starts after the answer, so a slow request is never sent twice at once.
  const tryAgain = async () => {
    tries += 1;
    await send().catch(() => {});
    planNext();
  };
  const restart = () => {
    tries = 0;
    planNext();
  };

  restart();
  const stopFocus = focusManager.subscribe(restart);
  const stopOnline = onlineManager.subscribe(restart);

  return () => {
    stopped = true;
    clearTimeout(timer);
    stopFocus();
    stopOnline();
  };
}
