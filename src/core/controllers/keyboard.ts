import { stepForSide, type ReadingDirection } from "../navigation/direction";
import { eventOrigin, hasOpenDialog, isTypingTarget, type Detach } from "../shared/dom";

export interface KeyboardOptions {
    /** State at keypress time (read on each press, so there's no need to reattach when it changes). */
    context: () => { paged: boolean; zoomed: boolean; blocked?: boolean; direction?: ReadingDirection };
    next: () => void;
    previous: () => void;
    zoomIn: () => void;
    zoomOut: () => void;
    resetZoom: () => void;
    toggleFullscreen?: () => void;
    target?: Window | HTMLElement;
    /** Whether this reader should handle the key (e.g. with several readers on the page, only the last one used). */
    owns?: (origin: EventTarget | null) => boolean;
}

/**
 * Reader shortcuts: ← → turn the page according to the reading direction (paged mode, unzoomed: when zoomed the arrows pan), + − 0
 * for zoom and F for fullscreen. Ignored while typing in a field, with a dialog open, or with Ctrl/Cmd/Alt (those belong to the browser).
 */
export function attachKeyboard(options: KeyboardOptions): Detach {
    const target = options.target ?? window;

    const onKey = (event: Event) => {
        const key = event as KeyboardEvent;
        const { paged, zoomed, blocked, direction = "ltr" } = options.context();
        if (blocked || key.defaultPrevented || key.ctrlKey || key.metaKey || key.altKey || typeof key.key !== "string") return;
        const origin = eventOrigin(key);
        if (isTypingTarget(origin) || hasOpenDialog() || (options.owns && !options.owns(origin))) return;

        if (key.key.toLowerCase() === "f") return options.toggleFullscreen?.();
        if (!paged) return;
        const side = key.key === "ArrowRight" ? "right" : key.key === "ArrowLeft" ? "left" : null;
        if (!zoomed && side) options[stepForSide(side, direction)]();
        if (key.key === "+" || key.key === "=") options.zoomIn();
        if (key.key === "-" || key.key === "_") options.zoomOut();
        if (key.key === "0") options.resetZoom();
    };

    target.addEventListener("keydown", onKey);
    return () => target.removeEventListener("keydown", onKey);
}
