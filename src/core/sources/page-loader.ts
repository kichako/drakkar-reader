import { PAGE_QUALITIES, type PageQuality, type ReaderPage } from "../types/page";
import { mergePage } from "./merge-page";
import { missingSheets, toRanges } from "./missing";

/** What the reader asks the app for: URLs of sheets `from`..`to` (inclusive) in the given qualities. */
export interface LoadPagesRequest {
    from: number;
    to: number;
    qualities: PageQuality[];
}

/** App adapter: returns the requested sheets, in order. May throw (the request is retried). */
export type LoadPages = (request: LoadPagesRequest) => Promise<Partial<ReaderPage>[]>;

/** How a refresh ended: with a new URL, unable to get one, or cancelled (episode changed, or the UI unmounted). */
export type RefreshResult = "loaded" | "failed" | "limited" | "cancelled";

export interface PageLoaderOptions {
    pages: ReaderPage[];
    /** Without an adapter, the loader only holds the pages the app passes in (all URLs are provided up front). */
    load?: LoadPages;
    /** Maximum sheets per request. */
    chunkSize?: number;
    /** Attempts per request before giving up (retried later, when requested again). */
    attempts?: number;
    retryDelayMs?: number;
    /** Maximum refreshes per sheet (expired URLs) within `refreshWindowMs`, so an image that always fails isn't retried forever. */
    refreshLimit?: number;
    refreshWindowMs?: number;
    onChange: (pages: ReaderPage[]) => void;
}

// Chunked URL loading: the server doesn't have to sign every page at once (URLs expire, and bulk signing makes scraping easier).
// Requests only what's missing, without duplicating in-flight requests, in runs of consecutive sheets. Each episode is a "generation":
// late responses from a previous episode are discarded and their retries stop.
export function createPageLoader(options: PageLoaderOptions){
    const { onChange, chunkSize = 8, attempts = 2, retryDelayMs = 1000, refreshLimit = 2, refreshWindowMs = 60_000 } = options;
    let load = options.load;
    let pages = options.pages.map(page => mergePage(undefined, page));
    let generation = 0;
    const inFlight = new Set<string>();
    const refreshes = new Map<number, number[]>();
    // Disposed (the UI unmounted): requests nothing and discards late responses. Can be re-enabled.
    let disposed = false;

    const key = (sheet: number, quality: PageQuality) => `${ sheet }:${ quality }`;
    const current = (started: number) => !disposed && started === generation;
    const publish = () => { if (!disposed) onChange(pages); };
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    async function request(from: number, to: number, qualities: PageQuality[], started: number){
        for (let attempt = 1; attempt <= attempts && current(started); attempt++) {
            try {
                const result = await load!({ from, to, qualities });
                if (!current(started)) return;
                // Only empty qualities are filled: an image that already loaded keeps its URL (a new one would download it again).
                pages = pages.map((page, sheet) => sheet >= from && sheet <= to ? mergePage(page, onlyMissing(page, result?.[sheet - from])) : page);
                publish();
                return;
            } catch {
                if (attempt < attempts) await wait(retryDelayMs * attempt);
            }
        }
    }

    /** Ensures URLs for [from, to] in the given qualities (requests only the missing ones). */
    async function ensure(from: number, to: number, qualities: PageQuality[]){
        if (!load || disposed) return;
        const started = generation;
        const wanted = missingSheets(pages, from, to, qualities).filter(sheet => qualities.some(quality => !inFlight.has(key(sheet, quality))));
        const ranges = toRanges(wanted, chunkSize);

        await Promise.all(ranges.map(async ([start, end]) => {
            const keys = [];
            for (let sheet = start; sheet <= end; sheet++) for (const quality of qualities) keys.push(key(sheet, quality));
            for (const item of keys) inFlight.add(item);
            try {
                await request(start, end, qualities, started);
            } finally {
                // If the episode changed meanwhile, the keys were already cleared (and may belong to new requests): leave them alone.
                if (started === generation) for (const item of keys) inFlight.delete(item);
            }
        }));
    }

    /**
     * An image failed (typically its URL expired): drop it and request it again. "failed" if that's not possible (no adapter, or
     * too many recent attempts), so the UI can offer "Retry"; "cancelled" if the episode changed or the UI unmounted.
     */
    async function refresh(sheet: number, qualities: PageQuality[]): Promise<RefreshResult> {
        if (disposed) return "cancelled";
        if (!pages[sheet]) return "failed";

        // The budget applies to every attempt, with or without an adapter: if the app answers `onExpired` with new URLs that also
        // fail (a broken file), the loop stops here.
        const now = Date.now();
        const recent = (refreshes.get(sheet) ?? []).filter(time => now - time < refreshWindowMs);
        if (recent.length >= refreshLimit) return "limited";
        refreshes.set(sheet, [...recent, now]);
        if (!load) return "failed";

        const started = generation;
        const before = pages[sheet]!;
        pages = pages.map((page, index) => index === sheet ? { ...page, ...Object.fromEntries(qualities.map(quality => [quality, ""])) } : page);
        await ensure(sheet, sheet, qualities);
        if (started !== generation) return "cancelled";
        if (qualities.every(quality => !!pages[sheet]?.[quality])) return "loaded";
        // Interrupted (unmounted midway): restore the previous URL so the page isn't left blank.
        if (disposed) {
            pages = pages.map((page, index) => index === sheet ? { ...page, ...Object.fromEntries(qualities.map(quality => [quality, page[quality] || before[quality]])) } : page);
            return "cancelled";
        }
        return "failed";
    }

    /** The same sheets with new URLs (e.g. freshly signed): new valid values replace, empty ones don't erase. */
    function setPages(next: ReaderPage[]){
        pages = next.length === pages.length ? next.map((page, sheet) => mergePage(pages[sheet], page)) : next.map(page => mergePage(undefined, page));
        publish();
    }

    /** A different episode: its sheets as given (not merged with the previous ones), discarding everything in flight. */
    function reset(next: ReaderPage[]){
        generation++;
        inFlight.clear();
        refreshes.clear();
        pages = next.map(page => mergePage(undefined, page));
        publish();
    }

    return {
        getPages: () => pages,
        ensure,
        refresh,
        setPages,
        reset,
        /** The app's latest adapter (may change between episodes). */
        setLoad: (next: LoadPages | undefined) => { load = next; },
        /** Enables or disables the loader (the UI mounts or unmounts; React StrictMode does this twice). */
        setActive: (active: boolean) => { disposed = !active; },
    };
}

export type PageLoader = ReturnType<typeof createPageLoader>;

// The incoming page without the qualities the current page already has.
function onlyMissing(page: ReaderPage, incoming: Partial<ReaderPage> | undefined): Partial<ReaderPage> | undefined {
    if (!incoming) return incoming;
    const result = { ...incoming };
    for (const quality of PAGE_QUALITIES) if (page[quality]) delete result[quality];
    return result;
}
