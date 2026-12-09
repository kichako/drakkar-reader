import { useEffect, useRef } from "react";
import { useReaderContext } from "../context/reader-context";

/**
 * Keeps the reader's place when the mode changes: switching to paged mode opens the sheet that was under the middle of the screen,
 * and switching to scroll mode scrolls to the sheet that was open.
 */
export function useKeepPlace(paged: boolean){
    const { runtime, root } = useReaderContext();
    const previous = useRef(paged);

    useEffect(() => {
        if (previous.current === paged) return;
        previous.current = paged;
        const { reader, ui } = runtime;

        if (paged) return reader.actions.goTo(ui.get().scrollPage);
        const sheet = Math.min(reader.store.get().position, reader.store.get().total - 1);
        if (sheet <= 0) return;
        const frame = requestAnimationFrame(() => root.current?.querySelector(`[data-reader-page="${ sheet }"]`)?.scrollIntoView({ behavior: "instant" }));
        return () => cancelAnimationFrame(frame);
    }, [runtime, root, paged]);
}
