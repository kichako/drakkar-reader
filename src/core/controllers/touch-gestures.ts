import { fingerDistance, pinchZoom } from "../gestures/pinch";
import { swipeSide } from "../gestures/swipe";
import type { ScreenSide } from "../navigation/direction";
import type { Detach } from "../shared/dom";

export interface TouchGestureOptions {
    zoom: () => number;
    /** Unzoomed swipe: the side being revealed (`stepForSide` maps it to a step based on the reading direction). */
    onSwipe: (side: ScreenSide) => void;
    /** Pinch: the new zoom and the point between the fingers (to keep it under them). */
    onPinch: (zoom: number, point: { clientX: number; clientY: number }) => void;
    isBlocked?: () => boolean;
}

/** Paged-mode touch gestures: swipe to turn the page, pinch to zoom. A swipe right after a pinch is ignored. */
export function attachTouchGestures(element: HTMLElement, options: TouchGestureOptions): Detach {
    let swipe: { x: number; y: number } | null = null;
    let pinch: { distance: number; zoom: number } | null = null;
    let pinched = false;

    const onStart = (event: TouchEvent) => {
        const [a, b] = [event.touches[0], event.touches[1]];
        if (a && b) {
            pinch = { distance: fingerDistance(a, b), zoom: options.zoom() };
            pinched = true;
            swipe = null;
        } else if (a && !pinched) {
            swipe = { x: a.clientX, y: a.clientY };
        }
    };

    const onMove = (event: TouchEvent) => {
        const [a, b] = [event.touches[0], event.touches[1]];
        if (!pinch || !a || !b || options.isBlocked?.()) return;
        const zoom = pinchZoom(pinch.zoom, pinch.distance, fingerDistance(a, b));
        if (Math.abs(zoom - options.zoom()) >= 0.005) options.onPinch(zoom, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
    };

    const onEnd = (event: TouchEvent) => {
        if (event.touches.length < 2) pinch = null;
        if (event.touches.length > 0) return;
        if (pinched) { pinched = false; swipe = null; return; }

        const touch = event.changedTouches[0];
        const start = swipe;
        swipe = null;
        if (!touch || !start || options.zoom() > 1 || options.isBlocked?.()) return;
        const side = swipeSide(touch.clientX - start.x, touch.clientY - start.y);
        if (side) options.onSwipe(side);
    };

    const onCancel = () => { swipe = null; pinch = null; pinched = false; };

    element.addEventListener("touchstart", onStart, { passive: true });
    element.addEventListener("touchmove", onMove, { passive: true });
    element.addEventListener("touchend", onEnd);
    element.addEventListener("touchcancel", onCancel);
    return () => {
        element.removeEventListener("touchstart", onStart);
        element.removeEventListener("touchmove", onMove);
        element.removeEventListener("touchend", onEnd);
        element.removeEventListener("touchcancel", onCancel);
    };
}
