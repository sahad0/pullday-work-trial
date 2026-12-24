// A time is saved as "20:00". On the screen it is a 12-hour clock.
export type Clock = { hour: number; minute: number; period: 'AM' | 'PM' }; // hour is 1 to 12

const twoDigits = (value: number) => String(value).padStart(2, '0');

export const isTime = (time: unknown): time is string =>
  typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

export function toClock(time: string): Clock {
  const [hour, minute] = time.split(':').map(Number);
  return { hour: hour % 12 || 12, minute, period: hour < 12 ? 'AM' : 'PM' };
}

// 12 AM is 00 and 12 PM is 12.
export const fromClock = ({ hour, minute, period }: Clock) =>
  `${twoDigits((hour % 12) + (period === 'PM' ? 12 : 0))}:${twoDigits(minute)}`;

// "20:00" is "8:00 PM".
export function formatTime(time: string): string {
  const { hour, minute, period } = toClock(time);
  return `${hour}:${twoDigits(minute)} ${period}`;
}
