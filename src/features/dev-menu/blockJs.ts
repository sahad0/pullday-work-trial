const CLOSE_MS = 300; // The menu closes first.
const BLOCK_MS = 2000;

// Keeps the JS thread busy, as a very slow calculation would. Movements on the UI thread must go on.
export function blockJsSoon() {
  setTimeout(() => {
    const end = performance.now() + BLOCK_MS;
    while (performance.now() < end);
  }, CLOSE_MS);
}
