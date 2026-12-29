// How far a finger moves before the page or a picture takes the drag. For a pan on a page that scrolls, as its
// `activeOffsetX` and its `failOffsetY`. Sideways first: the pan starts, and the page stays still until the finger
// is lifted. Up or down first: the page scrolls.
export const DRAG_START: [number, number] = [-8, 8];
