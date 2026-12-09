import type { ScreenSide } from "../navigation/direction";

// A swipe counts only if it's long and mostly horizontal (a near-vertical gesture is a scroll).
export const SWIPE_MIN_DISTANCE = 50;

/**
 * The side a swipe reveals: dragging left brings in what's on the right ("right"), and vice versa.
 * null if the gesture doesn't count. `stepForSide` decides whether it means next or previous based on the reading direction.
 */
export function swipeSide(dx: number, dy: number, minDistance = SWIPE_MIN_DISTANCE): ScreenSide | null {
    if (Math.abs(dx) < minDistance || Math.abs(dx) <= 1.5 * Math.abs(dy)) return null;
    return dx < 0 ? "right" : "left";
}
