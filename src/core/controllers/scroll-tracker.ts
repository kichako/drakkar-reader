import { barsHiddenAfterScroll } from "../gestures/bars";
import { scrollProgress } from "../progress/measure";
import type { Detach } from "../shared/dom";

// Selector for each sheet in scroll mode (set by the UI components).
export const PAGE_SELECTOR = "[data-reader-page]";

export interface ScrollTrackerOptions {
    /** What scrolls: the window (the usual case) or an element with its own scroll. */
    scroller?: Window | HTMLElement;
    /** Container of the sheets. */
    root: HTMLElement;
    onProgress: (progress: number) => void;
    onPage: (index: number) => void;
    onBarsHidden: (hidden: boolean) => void;
    /** While this returns true the bars stay visible (e.g. with settings open). */
    keepBars?: () => boolean;
}

/** Scroll mode: tracks progress, the sheet under the screen center, and whether to hide the bars. At most once per frame. */
export function attachScrollTracker(options: ScrollTrackerOptions): Detach {
    const scroller = options.scroller ?? window;
    const isWindow = scroller === window;
    // Measured on the sheets themselves, not the whole document: app content above or below the reader (a header, comments, a
    // footer) doesn't count as reading.
    const viewport = () => isWindow
        ? { top: 0, height: window.innerHeight }
        : { top: (scroller as HTMLElement).getBoundingClientRect().top, height: (scroller as HTMLElement).clientHeight };
    const position = () => viewport().top - options.root.getBoundingClientRect().top;
    const scrollable = () => options.root.getBoundingClientRect().height - viewport().height;

    let last = position();
    let frame = 0;

    // The sheet under the center of the view. With IntersectionObserver the cost doesn't depend on the sheet count; without it
    // (old browsers, tests), sheets are scanned until the first one that crosses the center.
    const centerObserver = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const index = Number((entry.target as HTMLElement).dataset.readerPage);
            if (Number.isInteger(index)) options.onPage(index);
        }
    }, { root: isWindow ? null : scroller as HTMLElement, rootMargin: "-50% 0px -50% 0px" });
    options.root.querySelectorAll<HTMLElement>(PAGE_SELECTOR).forEach(node => centerObserver?.observe(node));

    const findCenterPage = () => {
        const middle = isWindow ? window.innerHeight / 2 : (scroller as HTMLElement).getBoundingClientRect().top + (scroller as HTMLElement).clientHeight / 2;
        const nodes = options.root.querySelectorAll<HTMLElement>(PAGE_SELECTOR);
        for (let index = 0; index < nodes.length; index++) {
            const rect = nodes[index]!.getBoundingClientRect();
            if (rect.top <= middle && rect.bottom >= middle) return options.onPage(index);
        }
    };

    const update = () => {
        frame = 0;
        const y = position();
        const max = scrollable();
        options.onProgress(scrollProgress(y, max));
        if (!centerObserver) findCenterPage();

        const hidden = barsHiddenAfterScroll(last, y, max);
        if (hidden === null) return;
        last = y;
        options.onBarsHidden(hidden && !options.keepBars?.());
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };

    update();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
        scroller.removeEventListener("scroll", onScroll);
        cancelAnimationFrame(frame);
        centerObserver?.disconnect();
    };
}
