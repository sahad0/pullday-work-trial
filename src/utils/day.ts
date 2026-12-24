// A day is a "YYYY-MM-DD" string, called a key here.

export const DAY = 24 * 60 * 60_000; // in milliseconds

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
  const [year, month, day, hour, minute, second] = getFormat(timeZone).format(time).match(/\d+/g)!.map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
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

// Works on the text: "2026-12-23" > "2026-12-22".
export const laterDay = (a: string, b: string) => (a > b ? a : b);

// "Dec 23"
export function formatMonthDay(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

// "W"
export function weekdayLetter(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });
}
