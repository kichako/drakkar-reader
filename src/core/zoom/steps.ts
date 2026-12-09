import { clamp } from "../shared/clamp";

// Steps for the buttons and keyboard. Pinch and Ctrl + wheel accept any value between the minimum and maximum.
export const ZOOM_STEPS = [1, 1.5, 2, 3, 4] as const;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

/** The next zoom step above the current one. */
export function zoomIn(value: number){
    return ZOOM_STEPS.find(step => step > value + 0.01) ?? MAX_ZOOM;
}

/** The zoom step below the current one. */
export function zoomOut(value: number){
    return ZOOM_STEPS.findLast(step => step < value - 0.01) ?? MIN_ZOOM;
}

/** A free zoom value (pinch) clamped to the limits, rounded to hundredths and snapped to 100 % when very close. */
export function normalizeZoom(value: number){
    if (!Number.isFinite(value) || value < MIN_ZOOM + 0.04) return MIN_ZOOM;
    return clamp(Math.round(value * 100) / 100, MIN_ZOOM, MAX_ZOOM);
}
