// Every fixed number of the test. The same for both builds.
export const PACKAGE = 'test.pullday.starter';
export const ACTIVITY = `${PACKAGE}/.MainActivity`;
export const ON_DEVICE = '/data/local/tmp/pullday-perf'; // working folder on the phone

// How often. "short" is the default, and the official numbers in RESULTS.md were measured with it. "long" is --long.
//   repeats        measured runs of fling and challenge
//   warmUps        runs of challenge and reveal that are thrown away. The short run has none: in an earlier run
//                  their numbers were close to those of the measured runs. A fling always has one.
//   coldStarts     the first one is dropped
//   visibleStarts  cold starts with screenshots, the first one is dropped
//   checkAfter     the paths after which the speed of the device is checked. It is always checked at the start and the end.
export const COUNTS = {
  short: {
    paths: ['coldstart', 'fling', 'challenge', 'probes', 'sustained'],
    repeats: 3,
    warmUps: 0,
    coldStarts: 6,
    visibleStarts: 4,
    probeTries: 3,
    normalSwipes: false,
    checkAfter: ['fling', 'probes'],
  },
  long: {
    paths: ['coldstart', 'fling', 'challenge', 'reveal', 'probes', 'sustained'],
    repeats: 5,
    warmUps: 1,
    coldStarts: 11,
    visibleStarts: 6,
    probeTries: 4,
    normalSwipes: true,
    checkAfter: ['coldstart', 'fling', 'challenge', 'reveal', 'probes'],
  },
};
export const FLING_WARM_UPS = 1; // fills the picture cache on disk: the first visit downloads the photos
export const REVEAL_REPEATS = 3; // at most, for each rarity
export const SUSTAINED_MINUTES = 5;
export const ROUND_FLINGS = 3; // in each round of the long run: this many down, and the same number up

// Finger movements. Distances in dp, times in ms.
export const FLING = { part: 0.6, ms: 100, pause: 350, stopAfter: 300, hold: 50, rest: 1000 }; // part of the list height
export const SWIPE = { dp: 190, ms: 250, pause: 700, rest: 300 }; // far enough to count in both builds
export const SWIPE_ORDER = ['left', 'right', 'up', 'left', 'right', 'up', 'left', 'right'];
// Starting each `input` command takes time too, so a pause of 50 is a real gap of about 100.
// The second swipe starts where the first let go, or `beside` dp left of the middle, where only the next card is.
export const DOUBLE = { dp: 150, ms: 80, gap: 100, pause: 50, beside: 60 };
export const STARTER_FLIGHT = 250; // FLY_OUT_MS in the starter's SwipeCard.tsx: only then its next card comes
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

// The control: the same scrolling in Android's own Settings, several times during a run. It has nothing to do with
// our app, so when it gets slower, the device got slower and the numbers cannot be compared. Compared by p90.
export const CONTROL = { package: 'com.android.settings', slower: 1.5, freshMinutes: 15 };

export const COMPILE_MODE = 'verify';
export const TEST_ACCOUNT = 'collector@pullday.test'; // 300 cards, like the starter's own user

// The main button of our Today, above the tab bar: from its top edge, in dp. See `openChallenge` in app.mjs.
export const TODAY_BUTTON_ABOVE_TABS = 43;
