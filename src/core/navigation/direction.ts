/** Reading direction of the series: left to right (the usual) or right to left (manga). */
export type ReadingDirection = "ltr" | "rtl";

/** A side of the screen (where a tap lands, which arrow is pressed, or which side a swipe reveals). */
export type ScreenSide = "left" | "right";

/**
 * Which step a side maps to, given the reading direction. Left to right, the right side is "next"; in manga, the reverse.
 * Taps, arrow keys and swipes all share this rule, so none needs changing separately.
 */
export function stepForSide(side: ScreenSide, direction: ReadingDirection): "next" | "previous" {
    const forward: ScreenSide = direction === "rtl" ? "left" : "right";
    return side === forward ? "next" : "previous";
}
