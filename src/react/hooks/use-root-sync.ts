import { useEffect } from "react";
import { flushSync } from "react-dom";
import { attachKeyboard, matchesMedia, toggleFullscreen, watchFullscreen, watchIdle, watchMedia, WIDE_SCREEN_QUERY } from "../../core";
import type { ReaderContextValue } from "../context/reader-context";
import { readerOwns, registerReader } from "./active-reader";

// Paged mode: the floating controls hide after this much inactivity.
const IDLE_MS = 2500;

/** Connects the reader to the browser: screen width, keyboard shortcuts, fullscreen and inactivity. */
export function useRootSync({ runtime, root }: Pick<ReaderContextValue, "runtime" | "root">, keyboard: boolean){
    const { reader, ui } = runtime;

    useEffect(() => {
        reader.actions.setWide(matchesMedia(WIDE_SCREEN_QUERY));
        return watchMedia(WIDE_SCREEN_QUERY, reader.actions.setWide);
    }, [reader]);

    // Only readers that answer the keyboard take part in deciding which one owns a key.
    useEffect(() => (keyboard && root.current ? registerReader(root.current) : undefined), [root, keyboard]);

    useEffect(() => {
        if (!keyboard) return;
        return attachKeyboard({
            context: () => ({ paged: reader.view().paged, zoomed: reader.store.get().zoom > 1, blocked: ui.get().settingsOpen, direction: reader.store.get().direction }),
            next: reader.actions.next,
            previous: reader.actions.previous,
            zoomIn: reader.actions.zoomIn,
            zoomOut: reader.actions.zoomOut,
            resetZoom: reader.actions.resetZoom,
            toggleFullscreen: () => toggleFullscreen(root.current),
            owns: origin => !!root.current && readerOwns(root.current, origin),
        });
    }, [reader, ui, root, keyboard]);

    useEffect(() => watchFullscreen(fullscreen => ui.set({ fullscreen }), root.current), [ui, root]);

    useEffect(() => watchIdle(IDLE_MS, active => ui.set({ active })), [ui]);

    // Hidden bars are inert, so Tab would skip them: pressing Tab inside the reader brings them back first.
    useEffect(() => {
        const element = root.current;
        if (!element) return;
        const onKey = (event: KeyboardEvent) => { if (event.key === "Tab" && ui.get().barsHidden) flushSync(() => ui.set({ barsHidden: false })); };
        element.addEventListener("keydown", onKey);
        return () => element.removeEventListener("keydown", onKey);
    }, [ui, root]);
}
