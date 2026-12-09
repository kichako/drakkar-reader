// Scroll-mode bars: hidden when scrolling down (more room to read), shown again when scrolling up, near the top and near the end.
// Movements smaller than STEP are ignored (avoids flicker).
const STEP = 8;
const TOP_ZONE = 120;
const END_ZONE = 160;

/** Whether the bars should hide after a scroll, or null if the movement was too small to change anything. */
export function barsHiddenAfterScroll(previousY: number, y: number, scrollable: number): boolean | null {
    const delta = y - previousY;
    if (Math.abs(delta) < STEP) return null;
    return delta > 0 && y > TOP_ZONE && scrollable - y > END_ZONE;
}
