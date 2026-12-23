import { scale } from '@/utils/scale';

// Side margins of the Today screen: text sits a little further in than the button.
export const TEXT_MARGIN = scale(30);
export const BUTTON_MARGIN = scale(17);

// The Challenge screen is drawn on a screen 412 wide. The card and the sheets behind it use these
// sizes times one `unit`, so the whole picture shrinks together when there is less room.
export const DESIGN_WIDTH = 412;
export const CARD_WIDTH = 262;
export const STAGE_HEIGHT = 492;
