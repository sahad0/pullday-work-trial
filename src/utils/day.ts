// A day is a "YYYY-MM-DD" string, called a key here.

// In milliseconds.
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// Making one is slow, so each timezone keeps its own. The Swedish way to write it is "2026-12-24 20:00:00".
const formats = new Map<string | undefined, Intl.DateTimeFormat>();

const makeFormat = (timeZone?: string) =>
  new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'medium', timeZone });

function getFormat(timeZone?: string) {
  let format = formats.get(timeZone);
  if (!format) {
    try {
      format = makeFormat(timeZone);
    } catch {
      format = makeFormat(); // A name the engine does not know throws. Then the engine's own timezone.
    }
    formats.set(timeZone, format);
  }
  return format;
}

// What the clock on the wall shows in a timezone, counted as if it were UTC. Not with getHours() or
// getDate(): Hermes keeps using the old timezone when the phone travels while the app is running.
export function toWallClock(time: number, timeZone?: string): number {
  const [year, month, day, hour, minute, second] = getFormat(timeZone)
    .format(time)
    .match(/\d+/g)!
    .map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
}

// From the clock on the wall back to the real moment. The difference is looked up near the result, so it is right when the clocks change.
export function fromWallClock(wall: number, timeZone?: string): Date {
  const near = wall - (toWallClock(wall, timeZone) - wall);
  return new Date(wall - (toWallClock(near, timeZone) - near));
}

// The local day in a timezone. toISOString() alone gives the UTC day, which in India is still
// yesterday until 05:30.
export const dayKey = (time: number, timeZone?: string) =>
  new Date(toWallClock(time, timeZone)).toISOString().slice(0, 10);

// The functions below use UTC only to do the maths, so daylight saving cannot move a day.
const toUtcDate = (key: string) => new Date(`${key}T00:00:00Z`);

export function addDays(key: string, days: number): string {
  const date = toUtcDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// The moment a day starts in a timezone.
export const startOfDay = (key: string, timeZone?: string) =>
  fromWallClock(toUtcDate(key).getTime(), timeZone).getTime();

// Works on the text: "2026-12-23" > "2026-12-22".
export const laterDay = (a: string, b: string) => (a > b ? a : b);

// "Dec 23"
export function formatMonthDay(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// "Wednesday"
export function weekdayName(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

// "Wed, Dec 23"
export const formatShortDay = (key: string): string =>
  `${weekdayName(key).slice(0, 3)}, ${formatMonthDay(key)}`;

// "W"
export function weekdayLetter(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });
}
