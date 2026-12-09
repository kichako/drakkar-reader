import type { ReadingDirection } from "../navigation/direction";
import { nextPosition, previousPosition } from "../navigation/steps";
import { clamp } from "../shared/clamp";
import type { PageLayout, PageQuality, ReaderPreferences, ReaderTheme, ReadingMode, SavedPreferences } from "../types";
import { normalizeZoom, zoomIn, zoomOut } from "../zoom/steps";
import { createStore } from "./create-store";
import { ALL_MODES, DEFAULT_PREFERENCES, type ReaderState } from "./reader-state";
import { readerView } from "./reader-view";
import { validPreferences } from "./valid-preferences";

// A usable sheet count: a finite, non-negative integer (NaN or Infinity become 0).
const sheetCount = (value: number) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;

export interface CreateReaderOptions {
    total: number;
    hasCover?: boolean;
    preferences?: Partial<ReaderPreferences>;
    allowedModes?: ReadingMode[];
    direction?: ReadingDirection;
    /** Called whenever the reader changes a preference (so the app can persist it wherever it likes). */
    onPreferencesChange?: (preferences: SavedPreferences) => void;
}

/** The headless reader: its state and the actions on it. UI components (in any framework) only read and call. */
export function createReader(options: CreateReaderOptions){
    const allowedModes = options.allowedModes?.length ? options.allowedModes : ALL_MODES;
    const store = createStore<ReaderState>({
        ...DEFAULT_PREFERENCES,
        ...validPreferences(options.preferences),
        position: 0,
        zoom: 1,
        wide: false,
        total: sheetCount(options.total),
        hasCover: !!options.hasCover,
        allowedModes,
        direction: options.direction ?? "ltr",
    });

    const view = () => readerView(store.get());
    // Whether the theme was chosen (by the reader or the app) rather than taken from the operating system.
    let themeChosen = validPreferences(options.preferences).theme !== undefined;
    const savePreferences = () => {
        const { mode, layout, quality, theme } = store.get();
        options.onPreferencesChange?.(themeChosen ? { mode, layout, quality, theme } : { mode, layout, quality });
    };

    const actions = {
        // A non-numeric position (NaN) is ignored: it would lock up the reader.
        goTo: (position: number) => { if (Number.isFinite(position)) store.set(state => ({ position: clamp(Math.round(position), 0, state.total) })); },
        next: () => { const { first, count } = view(); actions.goTo(nextPosition(first, count, store.get().total)); },
        previous: () => actions.goTo(previousPosition(view().first)),

        zoomIn: () => store.set(state => ({ zoom: zoomIn(state.zoom) })),
        zoomOut: () => store.set(state => ({ zoom: zoomOut(state.zoom) })),
        setZoom: (zoom: number) => store.set({ zoom: normalizeZoom(zoom) }),
        toggleZoom: () => store.set(state => ({ zoom: state.zoom > 1 ? 1 : 2 })),
        resetZoom: () => store.set({ zoom: 1 }),

        // Changing mode or layout resets zoom: the visible content changes size.
        setMode: (mode: ReadingMode) => { store.set({ mode, zoom: 1 }); savePreferences(); },
        setLayout: (layout: PageLayout) => { store.set({ layout, zoom: 1 }); savePreferences(); },
        setQuality: (quality: PageQuality) => { store.set({ quality }); savePreferences(); },
        setTheme: (theme: ReaderTheme) => { themeChosen = true; store.set({ theme }); savePreferences(); },
        /** The operating system's color scheme: applied only while no theme has been chosen. */
        setSystemTheme: (theme: ReaderTheme) => { if (!themeChosen) store.set(validPreferences({ theme })); },
        /**
         * Preferences coming from outside (e.g. saved ones the app reads after the first render). Not reported back through
         * `onPreferencesChange`: the app already has them.
         */
        applyPreferences: (preferences: Partial<ReaderPreferences>) => {
            const valid = validPreferences(preferences);
            if (valid.theme) themeChosen = true;
            store.set(valid);
        },
        setWide: (wide: boolean) => store.set({ wide }),
        setDirection: (direction: ReadingDirection) => store.set({ direction: direction === "rtl" ? "rtl" : "ltr" }),

        /** The sheet count changed within the same episode: the position is adjusted without going back to the start. */
        setTotal: (total: number, hasCover = false) => store.set(state => {
            const safe = sheetCount(total);
            return { total: safe, hasCover, position: clamp(state.position, 0, safe) };
        }),
        setAllowedModes: (modes: ReadingMode[] | undefined) => store.set({ allowedModes: modes?.length ? modes : ALL_MODES }),
        /** A different episode: start at its first sheet, unzoomed. */
        reset: (total: number, hasCover = false) => store.set({ total: sheetCount(total), hasCover, position: 0, zoom: 1 }),
    };

    return { store, actions, view };
}

export type Reader = ReturnType<typeof createReader>;
export type ReaderActions = Reader["actions"];
