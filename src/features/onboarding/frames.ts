import { DESIGN_WIDTH } from '@/utils/scale';

// The whole flow is one film. `at` is the place in it, and every element has one pose per frame.
// Moving `at` from one frame to the next moves everything together.
// `home` is on the other side of signing in: from there the picture goes straight to Today, for someone who
// knows the game already.
export const FRAME = { home: -1, signIn: 0, between: 1, eight: 2, swipe: 3, win: 4, today: 5 };
export const FRAMES = Object.values(FRAME);

// All numbers are places on this page. The page is then scaled to the size of the screen.
export const PAGE = { width: DESIGN_WIDTH, height: 915 };

// Cards are placed by their middle. Words are placed by the left end of the line they stand on.
export type Pose = { x: number; y: number; size: number; rotate?: number; opacity?: number };

const hidden = (pose: Pose): Pose => ({ ...pose, opacity: 0 });

// ---- Cards. `size` is the width. ----

// The row of tiny cards at the top, here and in the challenge.
export const MARK = { y: 80, size: 22, step: 31 };
const mark = (index: number): Pose => ({ x: 34 + index * MARK.step, y: MARK.y, size: MARK.size });
const inGrid = (index: number, rotate: number): Pose => ({
  x: 206 + ((index % 4) - 1.5) * 93,
  y: 244 + Math.floor(index / 4) * 152,
  size: 82,
  rotate,
});

// The two cards that stand for the "ll" of "pull".
const VIOLET_START: Pose = { x: 266, y: 206, size: 82, rotate: -3 };
const VIOLET_BETWEEN: Pose = { x: 152, y: 286, size: 124, rotate: -9 };
const VIOLET_SWIPE: Pose = { x: 206, y: 306, size: 232 };
const GOLD_START: Pose = { x: 354, y: 200, size: 82, rotate: 7 };
const GOLD_BETWEEN: Pose = { x: 300, y: 262, size: 124, rotate: 15 };
const GOLD_SWIPE: Pose = { x: 204, y: 322, size: 216, rotate: -3 };

// After the swipe frame it is thrown off the screen, see useSwipe.
export const VIOLET: Pose[] = [
  VIOLET_START,
  VIOLET_BETWEEN,
  inGrid(0, -3),
  VIOLET_SWIPE,
  VIOLET_SWIPE,
  VIOLET_SWIPE,
];

const GOLD_WIN: Pose = { x: 196, y: 460, size: 146, rotate: -1 };
export const GOLD: Pose[] = [
  GOLD_START,
  GOLD_BETWEEN,
  inGrid(1, 2),
  GOLD_SWIPE,
  GOLD_WIN,
  hidden({ ...GOLD_WIN, y: 560 }),
];

// Straight from signing in, when Today does not show the two cards.
export const VIOLET_GONE = hidden({ ...VIOLET_START, y: 420, size: 124 });
export const GOLD_GONE = hidden({ ...GOLD_START, y: 414, size: 124 });

// The other six come out from behind those two, and later become the marks at the top.
const TILTS = [-3, 2, -2, 3, 2, -3, 3, -2];
export const EIGHT_IN_GRID = TILTS.map((rotate, index) => inGrid(index, rotate));
export function extraCard(index: number): Pose[] {
  const behindViolet = index % 4 < 2;
  return [
    hidden(behindViolet ? VIOLET_START : GOLD_START),
    behindViolet ? VIOLET_BETWEEN : GOLD_BETWEEN,
    inGrid(index, TILTS[index]),
    mark(index),
    hidden(mark(index)),
    hidden(mark(index)),
  ];
}

// The first two marks have a colour: these two cards are done.
export function doneMark(index: number): Pose[] {
  const place = mark(index);
  return [hidden(place), hidden(place), hidden(place), place, hidden(place), hidden(place)];
}

// The cards with 1 and 3 open like a fan from behind the gold one, which gets the 2.
const fromGold = (win: Pose): Pose[] => {
  const start = hidden({ ...GOLD_SWIPE, size: win.size });
  return [start, start, start, start, win, hidden({ ...win, y: win.y + 100 })];
};
export const FIRST_WIN = fromGold({ x: 92, y: 474, size: 128, rotate: -7 });
export const THIRD_WIN = fromGold({ x: 312, y: 442, size: 166, rotate: 6 });

const FLAME_WIN: Pose = { x: 355, y: 208, size: 74 };
const noFlame = hidden({ ...FLAME_WIN, y: 236, size: 15 });
export const FLAME: Pose[] = [noFlame, noFlame, noFlame, noFlame, FLAME_WIN, hidden(FLAME_WIN)];

// ---- Words. `size` is the font size. ----

export const PU: Pose[] = [
  { x: 22, y: 262, size: 158 },
  { x: -62, y: 300, size: 158, opacity: 0.18 },
  ...Array(4).fill({ x: -260, y: 320, size: 158, opacity: 0 }),
];

// Far to the left, because "day" goes up through its place.
export const PU_HOME: Pose = { x: -380, y: 262, size: 158, opacity: 0 };
export const DOT_HOME: Pose = { x: 319, y: 380, size: 40, opacity: 0 };

// `title` is where "day" stands in the title of the Today screen.
export const day = (title: Pose): Pose[] => [
  { x: 22, y: 428, size: 158 },
  { x: 22, y: 610, size: 158, opacity: 0.18 },
  { x: 184, y: 622, size: 104 },
  { x: 184, y: 420, size: 104, opacity: 0 }, // up, behind the cards
  { x: 22, y: 250, size: 158 },
  title,
];

export const DOT: Pose[] = [
  { x: 319, y: 428, size: 158 },
  { x: 319, y: 610, size: 158, opacity: 0.18 },
  ...Array(4).fill({ x: 379, y: 622, size: 104, opacity: 0 }),
];

const EIGHT_A: Pose = { x: 24, y: 622, size: 104 };
// From far left, so it does not touch "day" while that word is still large.
const noEightA = { ...EIGHT_A, x: -230, opacity: 0 };
export const EIGHT: Pose[] = [
  noEightA,
  noEightA,
  EIGHT_A,
  ...Array(3).fill({ ...EIGHT_A, y: 420, opacity: 0 }),
];
