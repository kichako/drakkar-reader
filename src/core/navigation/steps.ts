import { clamp } from "../shared/clamp";

/** Position after turning forward: just past what's visible, capped at the end (`total`). */
export function nextPosition(first: number, count: number, total: number){
    return clamp(first + count, 0, total);
}

/**
 * Position after turning back: the sheet before what's visible. In double layout `visibleSheets` snaps it to the start of its
 * pair, so a lone last sheet (or the cover) is never skipped.
 */
export function previousPosition(first: number){
    return Math.max(first - 1, 0);
}
