import { useEffect, useRef } from "react";
import type { ReaderPage } from "../../core";
import type { ReaderContextValue } from "../context/reader-context";

/**
 * When the app changes `pages`: if it's another episode (`episodeKey`), start over, back at the top of the reader in scroll mode;
 * otherwise just update the URLs.
 */
export function useEpisodeSync({ runtime, root, scroller }: Pick<ReaderContextValue, "runtime" | "root" | "scroller">, pages: ReaderPage[], episodeKey: string | undefined){
    const previous = useRef({ pages, episodeKey });

    useEffect(() => {
        const before = previous.current;
        previous.current = { pages, episodeKey };
        if (before.pages === pages && before.episodeKey === episodeKey) return;
        if (before.episodeKey === episodeKey) {
            runtime.updatePages(pages);
            return;
        }

        runtime.changeEpisode(pages);
        if (!runtime.reader.view().paged) scrollToStart(root.current, scroller?.current);
    }, [runtime, root, scroller, pages, episodeKey]);
}

// Scroll mode: back to where the reader starts. In a container, its top; in the window, only if the page is scrolled past the
// reader (the app's header stays where it was).
function scrollToStart(root: HTMLElement | null, container: HTMLElement | null | undefined){
    if (container) {
        container.scrollTo({ top: 0, behavior: "instant" });
        return;
    }
    const top = (root?.getBoundingClientRect().top ?? 0) + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
}
