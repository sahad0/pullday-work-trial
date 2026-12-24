const START_DELAY_MS = 1000; // Time to close the menu and start a swipe or the reveal.
const BLOCK_MS = 2000;

// Keeps the JS thread busy, as a very slow calculation would. Movements on the UI thread must go on.
export function blockJsSoon() {
  setTimeout(() => {
    const end = performance.now() + BLOCK_MS;
    while (performance.now() < end);
  }, START_DELAY_MS);
}
