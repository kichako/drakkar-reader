import type { PageQuality } from "./page";

/** Scroll: pages stacked vertically. Paged: one (or two) at a time. */
export type ReadingMode = "scroll" | "paged";

/** In paged mode: one page or two at a time, like an open book. */
export type PageLayout = "single" | "double";

/** Reader background: light or dark (the app's theme defines the actual colors). */
export type ReaderTheme = "light" | "dark";

/** The user's reading choices. Persisting them (cookie, localStorage, account) is up to the app. */
export interface ReaderPreferences {
    mode: ReadingMode;
    layout: PageLayout;
    quality: PageQuality;
    theme: ReaderTheme;
}

/** What the reader reports to be saved. `theme` is missing while it follows the operating system (nothing was chosen yet). */
export type SavedPreferences = Omit<ReaderPreferences, "theme"> & { theme?: ReaderTheme };
