// Only counts: it does not read the clock. Tested in nextPull.test.mjs.
import { addDays, HOUR, MINUTE, startOfDay } from '@/utils/day';

const SOON = 30 * MINUTE;

// How long until the day after `day` starts, in whole hours, rounded up. 0 means soon: the last half hour.
// `changesIn` is when the answer is a different one, in milliseconds.
export function nextPull(now: number, day: string, timeZone?: string) {
  const left = startOfDay(addDays(day, 1), timeZone) - now;
  // At midnight Today shows the next day by itself. This only waits for that.
  if (left <= SOON) return { hours: 0, changesIn: left > 0 ? left : MINUTE };

  const hours = Math.ceil(left / HOUR);
  const nextChange = hours === 1 ? SOON : (hours - 1) * HOUR;
  return { hours, changesIn: left - nextChange };
}

// The words on the violet poster, and the same as one sentence for a screen reader.
export function nextPullWords(hours: number) {
  if (hours === 0) return { intro: 'next pull', giant: 'soon', spoken: 'Next pull soon' };
  const unit = hours === 1 ? 'hour' : 'hours';
  return {
    intro: 'next pull in',
    giant: String(hours),
    unit,
    spoken: `Next pull in ${hours} ${unit}`,
  };
}
