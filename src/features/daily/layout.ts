import { MIN_TOUCH } from '@/theme';
import { scale } from '@/utils/scale';

// Side margins of the Today screen: text sits a little further in than the button.
export const TEXT_MARGIN = scale(30);
export const BUTTON_MARGIN = scale(17);

// The space around the main button at the bottom.
export const BUTTON_ABOVE = scale(11);
export const BUTTON_BELOW = scale(14);

// How high the row with the logo is, above the title.
export const LOGO_ROW = MIN_TOUCH;

// The card of the challenge: its middle and its width, on the page of the drawing (see onboarding/Page).
export const CARD_PLACE = { x: 206, y: 484, size: 250 };

// Where the touch area of the challenge begins, on the same page: just below the back arrow.
export const TOUCH_TOP = 116;

// How many cards of the challenge are drawn: the one on top, the one behind it, and one unseen.
export const PILE_SIZE = 3;
