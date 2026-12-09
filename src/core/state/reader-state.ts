import type { ReadingDirection } from "../navigation/direction";
import type { PageLayout, PageQuality, ReaderPreferences, ReaderTheme, ReadingMode } from "../types";

/** The complete reader state. Everything else (visible sheets, progress…) is derived from it with `readerView`. */
export interface ReaderState {
    /** Current sheet (paged mode). `total` = the end of the episode. */
    position: number;
    zoom: number;
    mode: ReadingMode;
    layout: PageLayout;
    quality: PageQuality;
    theme: ReaderTheme;
    /** Whether the screen is wide enough for the double layout. */
    wide: boolean;
    total: number;
    hasCover: boolean;
    /** Reading direction of the series (set by the app: manga reads right to left). */
    direction: ReadingDirection;
    /** Modes allowed for this episode (e.g. scroll only for a vertical webcomic). */
    allowedModes: ReadingMode[];
}

export const DEFAULT_PREFERENCES: ReaderPreferences = { mode: "scroll", layout: "single", quality: "high", theme: "light" };
export const ALL_MODES: ReadingMode[] = ["scroll", "paged"];
