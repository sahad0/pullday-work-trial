import { MIN_TOUCH } from '@/theme';
import { scale } from '@/utils/scale';

// Side margins of the Today screen: text sits a little further in than the button.
export const TEXT_MARGIN = scale(30);
export const BUTTON_MARGIN = scale(17);

// How high the row with the logo is, above the title.
export const LOGO_ROW = MIN_TOUCH;

// The card of the challenge: its middle and its width, on the page of the drawing (see onboarding/Page).
export const CARD_PLACE = { x: 206, y: 484, size: 250 };

// The width of the new card on Today while it waits. The card of the reveal shrinks to it when it leaves.
export const TODAY_CARD = 138;
