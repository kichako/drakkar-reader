import { useEffect } from "react";
import { effectiveQuality } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { usePages, useReaderState, useReaderUi, useReaderView } from "./use-reader";

// Pages requested ahead of and behind what's visible (behind, in case the reader jumps forward and then goes back).
const LOOKAHEAD_SCROLL = 8;
const LOOKAHEAD_PAGED = 3;
const LOOKBEHIND = 2;

/** Requests URLs for the visible and upcoming pages (only if the app loads them in batches). */
export function useSheetLoading(){
    const { runtime } = useReaderContext();
    const view = useReaderView();
    const { quality, zoom } = useReaderState(state => state);
    const scrollPage = useReaderUi(state => state.scrollPage);
    // Pages are a dependency too: switching episodes at the same position must request again (requesting twice is harmless, the
    // loader only fetches what's missing and not already in flight).
    const pages = usePages();

    useEffect(() => {
        const wanted = effectiveQuality(quality, zoom);
        if (view.paged) void runtime.loader.ensure(view.first - LOOKBEHIND, view.first + view.count + LOOKAHEAD_PAGED, [wanted]);
        else void runtime.loader.ensure(scrollPage - LOOKBEHIND, scrollPage + LOOKAHEAD_SCROLL, [wanted]);
    }, [runtime, pages, view.paged, view.first, view.count, scrollPage, quality, zoom]);
}
