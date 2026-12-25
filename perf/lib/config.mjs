// Every fixed number of the test. The same for both builds.
export const PACKAGE = 'test.pullday.starter';
export const ACTIVITY = `${PACKAGE}/.MainActivity`;
export const ON_DEVICE = '/data/local/tmp/pullday-perf'; // working folder on the phone

// How often
export const REPEATS = 5; // measured runs of fling, challenge and reveal
export const WARM_UPS = 1; // runs before them that are thrown away: they fill the picture cache on disk
export const REVEAL_REPEATS = 3; // for each rarity
export const COLD_STARTS = 11; // the first one is dropped
export const VISIBLE_STARTS = 6; // cold starts with screenshots, the first one is dropped
export const PROBE_TRIES = 4;
export const SUSTAINED_MINUTES = 5;

// Finger movements. Distances in dp, times in ms.
export const FLING = { part: 0.6, ms: 100, pause: 350, stopAfter: 300, hold: 50, rest: 1000 }; // part of the list height
export const SWIPE = { dp: 190, ms: 250, pause: 700, rest: 300 }; // far enough to count in both builds
export const SWIPE_ORDER = ['left', 'right', 'up', 'left', 'right', 'up', 'left', 'right'];
// Starting each `input` command takes time too, so a pause of 50 is a real gap of about 100.
export const DOUBLE = { dp: 150, ms: 80, gap: 100, pause: 50 };
export const FLICK = { dp: 60, ms: 50 };
export const NORMAL = { dp: 150, ms: 250, pause: 1200 }; // more than the 120 dp that the starter asks for

// Waiting, in ms
export const AFTER_START = 5000; // the app is open, first pictures are there
export const AFTER_SCREEN = 3000; // another screen is open
export const BETWEEN_STARTS = 2000;
export const REVEAL = { arrive: 2000, streak: 5000, turn: 3000, leave: 1000 };
export const QUIET = { busyPercent: 30, times: 2, timeout: 40_000 }; // of all cores together
export const MEMORY_EVERY = 10_000;
export const AFTER_HOME = 15_000;

// The control: the same scrolling in Android's own Settings, at the start and after every path. It has nothing to do with our app,
// so when it gets slower, the device got slower and the numbers cannot be compared.
export const CONTROL = { package: 'com.android.settings', slower: 1.5, freshMinutes: 15 };  // compared by p90

export const COMPILE_MODE = 'verify';
export const TEST_ACCOUNT = 'collector@pullday.test'; // 300 cards, like the starter's own user

// The main button of our Today, above the tab bar: from its top edge, in dp. See `openChallenge` in app.mjs.
export const TODAY_BUTTON_ABOVE_TABS = 43;
