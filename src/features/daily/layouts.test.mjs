// yarn test. A size of 0 or less crashes Android, so no window may ever lead to one.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const START_WIDTHS = [320, 360, 412, 800]; // of the screen when the app started: scale() keeps using that one
const WIDTHS = [200, 240, 320, 344, 360, 393, 412, 600, 800, 1280, 2000];
const HEIGHTS = [0, 1, 40, 71, 72, 73, 120, 200, 212, 270, 326, 386, 469, 600, 900, 2000];

// What Node cannot load, or does not have.
const STUBS = {
  '@/components/Button': 'export const BUTTON_HEIGHT = 58',
  '@/components/BlankCard': 'export const CARD_RATIO = 0.6',
  '@/components/CardFrame':
    'export const frameSizes = (width) => ({ photoWidth: width * 0.9, margin: width * 0.05, height: width * 1.6, depth: width * 0.045 })',
  '@/theme':
    'export const MIN_TOUCH = 48; export const spacing = { sm: 8 }; export const typography = { large: { lineHeight: 26, maxScale: 1.4 } }',
  './CardFacts': 'export const factsHeight = () => 70',
  './GiantName': 'export const LINE_STEP = 0.976; export const DOT_GAP = 0.05',
};
const script = (code) => ({
  url: `data:text/javascript,${encodeURIComponent(code)}`,
  shortCircuit: true,
});

// Every start width gets its own copy of the files: "?360" is part of their address.
const src = new URL('../../', import.meta.url);
registerHooks({
  resolve(name, context, next) {
    const { search } = new URL(context.parentURL);
    if (STUBS[name]) return script(STUBS[name]);
    if (name === 'react-native') {
      const width = search.slice(1);
      return script(
        `export const Dimensions = { get: () => ({ width: ${width}, height: 2 * ${width} }) }`,
      );
    }
    if (name.startsWith('@/'))
      return next(new URL(`${name.slice(2)}.ts${search}`, src).href, context);
    if (name.startsWith('./') && !name.includes('.ts')) return next(`${name}.ts${search}`, context);
    return next(name, context);
  },
});

for (const start of START_WIDTHS) {
  const [pull, done, big, streak, small] = await Promise.all(
    ['pullLayout', 'doneLayout', 'bigCardLayout', 'streakLayout', 'streakLineLayout'].map(
      (file) => import(`./${file}.ts?${start}`),
    ),
  );

  const { compactSize } = await import(`../collection/compactLayout.ts?${start}`);
  const { cardLayout } = await import(`../card/cardLayout.ts?${start}`);

  // Calls `sizesOf` for every window, and checks each size it gives back.
  const check = (name, sizesOf) =>
    test(`${name}: every size is above 0, started at ${start}`, () => {
      for (const width of WIDTHS)
        for (const height of HEIGHTS)
          for (const size of sizesOf(width, height))
            assert.ok(
              Number.isFinite(size) && size > 0,
              `${size} in a window of ${width} x ${height}`,
            );
    });
  const sizes = (lines) => lines.map(({ size }) => size);

  check('yellow poster', (width, height) => {
    const layout = pull.pullLayout(width, height);
    const words = (intro, first, second, corner) => {
      const { title, text } = pull.pullLines(
        layout,
        { intro, first, second, text: '8 cards. 1 new collectible.' },
        corner,
        2,
      );
      return sizes([...title, text]);
    };
    return [
      ...words('your', 'first', 'pull', 'pair'),
      ...words('your', 'daily', 'pull', 'pair'),
      ...words(undefined, 'fresh', 'start', 'keepsake'),
      ...pull.pairPlaces(layout).map((card) => card.width),
      pull.keepsakePlace(layout).width,
    ];
  });

  check('finished day', (width, height) => {
    const layout = done.doneLayout(width, height - 72);
    return [
      layout.corner.width,
      ...[0, 1, 8, 24].flatMap((hours) => sizes(done.nextPullLines(layout, hours))),
    ];
  });

  check('card not revealed, day not sent', (width, height) =>
    [false, true].flatMap((hasText) => {
      const layout = big.bigCardLayout(width, height, hasText);
      return [
        layout.corner.width,
        ...sizes(big.flipLines(layout)),
        ...sizes(big.savedLines(layout, 'one', 'two')),
      ];
    }),
  );

  check('streak sheet', (width, height) =>
    [0, 12, 1234].flatMap((days) =>
      sizes(streak.streakLines(streak.streakLayout(width, height, 48), days)),
    ),
  );

  // This one crashed: the number had less than no room beside the week.
  check('streak line', (width) =>
    [0, 1, 13, 365, 12345].map((days) => small.streakLineLayout(width, days).size),
  );

  // Below about 235 there is no room left for the words beside the buttons.
  check('small filters of the binder', (width) => [compactSize(width)]);

  // In a short window the name, the facts and the words already need more than the whole height.
  check('page of a card', (screenWidth, screenHeight) =>
    ['Pikachu', 'Dark Magician Girl the Dragon Knight'].flatMap((name) =>
      [false, true].flatMap((missing) => {
        const layout = cardLayout(name, missing, {
          screenWidth,
          screenHeight,
          insets: { top: 24, bottom: 24 },
          fontScale: 1,
        });
        return [layout.photo.width, layout.name.size];
      }),
    ),
  );
}

test('"first" stays below the tail of "your"', async () => {
  const { pullLayout, pullLines } = await import('./pullLayout.ts?360');
  for (const height of [212, 236, 326, 386]) {
    const words = { intro: 'your', first: 'first', second: 'pull', text: '8 cards.' };
    const [intro, first] = pullLines(pullLayout(360, height), words, 'pair', 1).title;
    assert.ok(first.y - first.size * 0.789 > intro.y + intro.size * 0.267 + 3); // the real "f" and "y" of the font
  }
});
