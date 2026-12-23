// A day is a "YYYY-MM-DD" string, called a key here.

// The phone's local day. toISOString() alone gives the UTC day, which in India is still
// yesterday until 05:30.
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// The functions below use UTC only to do the maths, so daylight saving cannot move a day.
const toUtcDate = (key: string) => new Date(`${key}T00:00:00Z`);

export function addDays(key: string, days: number): string {
  const date = toUtcDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// "Dec 23"
export function formatMonthDay(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

// "W"
export function weekdayLetter(key: string): string {
  return toUtcDate(key).toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });
}
