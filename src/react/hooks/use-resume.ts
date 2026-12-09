import { useEffect, useRef, type RefObject } from "react";
import { positionFromProgress, shouldResume, type ReaderRuntime } from "../../core";

export interface ResumeInfo {
    progress: number;
    /** Go back to the start (for a "Start over" button in the app's notice). */
    restart: () => void;
}

/**
 * When opening a partly read episode, jumps to where the reader left off (once per episode) and tells the app so it can notify as it
 * likes. It's marked done only once the jump happens: if React remounts first (StrictMode) or the app re-renders, it retries.
 */
export function useResume(runtime: ReaderRuntime, initialProgress: number | undefined, onResume: ((info: ResumeInfo) => void) | undefined, episodeKey = "", scroller?: RefObject<HTMLElement | null>, root?: RefObject<HTMLElement | null>){
    const resumed = useRef<string | null>(null);
    const notify = useRef(onResume);
    notify.current = onResume;

    useEffect(() => {
        if (resumed.current === episodeKey || !shouldResume(initialProgress)) return;
        // In paged mode, a value that lands on the first sheet isn't worth a "picked up where you left off".
        const { reader } = runtime;
        if (reader.view().paged && positionFromProgress(initialProgress, reader.store.get().total) === 0) return;

        const jump = (progress: number) => {
            const { reader } = runtime;
            if (reader.view().paged) reader.actions.goTo(positionFromProgress(progress, reader.store.get().total));
            else scrollToProgress(root?.current?.querySelector("[data-reader-list]"), scroller?.current ?? null, progress);
        };

        const frame = requestAnimationFrame(() => {
            resumed.current = episodeKey;
            jump(initialProgress);
            notify.current?.({ progress: initialProgress, restart: () => jump(0) });
        });
        return () => cancelAnimationFrame(frame);
    }, [runtime, initialProgress, episodeKey]);
}

// Scrolls scroll mode to a progress value (0 to 1) of the sheets themselves, in the given container or the window, the same way the
// scroll tracker measures it. No animation: no need to visibly sweep through thousands of pixels.
function scrollToProgress(list: Element | null | undefined, container: HTMLElement | null, progress: number){
    if (!list) return;
    const view = container ? { top: container.getBoundingClientRect().top, height: container.clientHeight, offset: container.scrollTop } : { top: 0, height: window.innerHeight, offset: window.scrollY };
    const rect = list.getBoundingClientRect();
    const top = Math.max(0, view.offset + rect.top - view.top + Math.max(0, rect.height - view.height) * progress);
    (container ?? window).scrollTo({ top, behavior: "instant" });
}
