// Days are 'YYYY-MM-DD' strings, so they also compare correctly with < and >.
export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < '0001-01-01') return false; // Postgres has no year 0.
  const date = new Date(`${value}T00:00:00Z`);
  // JavaScript reads 2026-02-30 as 2 March, so check that the day comes back unchanged.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function dayInTimezone(instant: Date, timezone: string): string {
  // The en-CA format is YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}
