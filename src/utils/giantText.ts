// The width of the letters of Poppins ExtraBold, as a part of the font size. The giant words fill the
// screen, so their real width is needed before they are drawn.
const LETTERS: Record<string, number> = {
  ' ': 0.2,
  "'": 0.26,
  'ijl,.': 0.32,
  f: 0.38,
  '1': 0.4,
  't!/': 0.44,
  'r"': 0.46,
  '()': 0.48,
  z: 0.52,
  '¢': 0.6,
  '7[]': 0.54,
  's2-': 0.58,
  ceé39: 0.62,
  ox6: 0.64,
  kvy058$: 0.66,
  abdgpq: 0.68,
  hnu4: 0.7,
  _: 0.78,
  '&': 0.82,
  w: 0.9,
  m: 1.08,
};
const WIDTHS = new Map(
  Object.entries(LETTERS).flatMap(([letters, width]) =>
    [...letters].map((letter) => [letter, width] as const),
  ),
);
export const GIANT_SPACING = -0.045; // between the letters

// From the top of a line of 1.4 times the font size to the line the letters stand on.
export const GIANT_LINE = 1.4;
export const GIANT_BASELINE = 1.05;

// Some letters start a little outside their text. By default that part is cut off, which gives a tilted letter a
// jagged edge.
export const GIANT_OVERFLOW = 'visible';

export const DIGIT_HEIGHT = 0.72; // as a part of the font size

// The full stop that is a tiny thick card, as parts of the font size.
export const GIANT_DOT = { width: 0.17, height: 0.25, corner: 0.03, line: 0.008, edge: 0.022 };

// As a part of the font size.
export const giantWidth = (text: string) =>
  [...text.toLowerCase()].reduce(
    (width, letter) => width + (WIDTHS.get(letter) ?? 0.9) + GIANT_SPACING,
    0,
  );

// In a very narrow window there can be no room at all. A size of 0 or less crashes Android, so this is the least.
export const SMALLEST_SIZE = 1;

// The largest size, not larger than `largest`, at which the text fits on one line.
export const fitLine = (text: string, largest: number, room: number) =>
  Math.max(SMALLEST_SIZE, Math.min(largest, room / giantWidth(text)));

// A long name goes on a new line after these, never inside a word.
const BREAKS = /(?<= )|(?<=[-./])(?![\d-./]|$)/;

// The largest way to write a name: on one line, or on more when the letters are then larger.
// `sizes` is the largest font size for one line, for two lines, and so on. `after` is what follows the last word.
export function fitGiant(name: string, room: number, sizes: number[], after = 0) {
  const parts = name.toLowerCase().split(BREAKS);
  let best = { lines: [name.toLowerCase()], size: SMALLEST_SIZE };

  sizes.forEach((largest, index) => {
    for (const lines of splits(parts, index + 1)) {
      const widest = Math.max(
        ...lines.map((line, i) => giantWidth(line) + (i === index ? after : 0)),
      );
      const size = Math.min(largest, room / widest);
      if (size > best.size) best = { lines, size };
    }
  });
  return best;
}

// Every way to put the parts on this many lines.
function splits(parts: string[], count: number): string[][] {
  if (count > parts.length) return [];
  if (count === 1) return [[parts.join('').trim()]];
  return parts.slice(0, parts.length - count + 1).flatMap((_, i) => {
    const first = parts
      .slice(0, i + 1)
      .join('')
      .trim();
    return splits(parts.slice(i + 1), count - 1).map((rest) => [first, ...rest]);
  });
}
