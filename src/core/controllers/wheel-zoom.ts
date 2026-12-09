import type { Detach } from "../shared/dom";

// Accumulated wheel delta per zoom step, so a long trackpad pinch doesn't sweep the whole zoom range at once.
const WHEEL_STEP = 60;

/**
 * Ctrl + wheel (and trackpad pinch, which arrives as such) changes the reader zoom, not the page zoom. Requires a non-passive
 * listener to cancel the browser zoom.
 */
export function attachWheelZoom(element: HTMLElement, options: { onStep: (direction: 1 | -1) => void; isBlocked?: () => boolean }): Detach {
    let total = 0;

    const onWheel = (event: WheelEvent) => {
        if (!(event.ctrlKey || event.metaKey) || options.isBlocked?.()) return;
        event.preventDefault();
        total -= event.deltaY;
        if (Math.abs(total) < WHEEL_STEP) return;
        options.onStep(total > 0 ? 1 : -1);
        total = 0;
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
}
