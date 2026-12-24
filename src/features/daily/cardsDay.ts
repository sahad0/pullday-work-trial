import { addDays, laterDay } from '@/utils/day';

// The server takes the cards of today, and those of the day before for a challenge that ran past midnight.
export const isTooOld = (cardsDay: string, today: string) => cardsDay < addDays(today, -1);

// The day a finish counts for. That is the day of the last swipe, also when midnight passed during the
// challenge: the server accepts the cards of the day before. Never before the day of the cards, whatever the clock says.
export const finishDay = (cardsDay: string, today: string) => laterDay(cardsDay, today);
