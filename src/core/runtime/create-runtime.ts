import { createPageLoader, type LoadPages } from "../sources/page-loader";
import { createReader, type CreateReaderOptions } from "../state/create-reader";
import { createStore } from "../state/create-store";
import type { ReaderPage } from "../types";
import { INITIAL_UI, type ReaderUiState } from "./ui-state";

export interface ReaderRuntimeOptions extends Omit<CreateReaderOptions, "total" | "hasCover"> {
    pages: ReaderPage[];
    /** For URLs fetched in chunks (or that expire). Without it, all URLs come in `pages`. */
    loadPages?: LoadPages;
}

/**
 * Everything a reader needs, headless: reading state, pages (with their loader) and UI state.
 * Each adapter (React, a Web Component…) creates it once, calls `connect` on mount and `disconnect` on unmount.
 */
export function createReaderRuntime(options: ReaderRuntimeOptions){
    const hasCover = !!options.pages[0]?.isCover;
    const reader = createReader({ ...options, total: options.pages.length, hasCover });
    const pages = createStore({ list: options.pages });
    const ui = createStore<ReaderUiState>(INITIAL_UI);
    const loader = createPageLoader({ pages: options.pages, load: options.loadPages, onChange: list => pages.set({ list }) });
    pages.set({ list: loader.getPages() });

    return {
        reader,
        pages,
        ui,
        loader,
        /** A different episode: its pages as given (not merged with the previous ones), from the start. */
        changeEpisode: (next: ReaderPage[]) => {
            loader.reset(next);
            reader.actions.reset(next.length, !!next[0]?.isCover);
            ui.set({ scrollPage: 0, scrollProgress: 0, barsHidden: false });
        },
        /** The same pages with new URLs (e.g. freshly signed). */
        updatePages: (next: ReaderPage[]) => {
            loader.setPages(next);
            // If the count changed (pages added or removed), the reader adjusts without going back to the start.
            const { total, hasCover } = reader.store.get();
            if (next.length !== total || !!next[0]?.isCover !== hasCover) reader.actions.setTotal(next.length, !!next[0]?.isCover);
        },
        /** The app's latest `loadPages` adapter. */
        setLoadPages: (load: LoadPages | undefined) => loader.setLoad(load),
        /** The UI mounted (or remounted). */
        connect: () => loader.setActive(true),
        /** The UI unmounted: stop requesting pages and ignore late responses. */
        disconnect: () => loader.setActive(false),
    };
}

export type ReaderRuntime = ReturnType<typeof createReaderRuntime>;
