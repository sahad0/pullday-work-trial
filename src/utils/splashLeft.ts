import { Platform } from 'react-native';

// Android 12 and newer fade the splash out over the first screen, in 349 ms. This is that time and about 100 ms from
// the first render to the first frame. Older Android and iOS remove the splash at once.
const SPLASH_MS = Platform.OS === 'android' && Platform.Version >= 31 ? 450 : 0;

let goneAt: number | undefined;

// The part of a delay that lets the first screen move in after the splash, not below it. It is 0 for everything
// that is shown later. The first call starts the clock.
export function splashLeft() {
  goneAt ??= performance.now() + SPLASH_MS;
  return Math.max(0, goneAt - performance.now());
}
