/** Image qualities a page can have. */
export type PageQuality = "original" | "high" | "low";

/** Every quality, from the largest file to the smallest. */
export const PAGE_QUALITIES: readonly PageQuality[] = ["original", "high", "low"];

/**
 * A reader sheet. Each quality is a URL; an empty one ("") means "not available yet" and is requested via `loadPages`.
 * With `width` and `height` (of the original file) the reader reserves space before the image loads, so the layout doesn't jump.
 */
export interface ReaderPage {
    original: string;
    high: string;
    low: string;
    width?: number;
    height?: number;
    /** This first sheet is the cover: it's shown but doesn't count as a page. */
    isCover?: boolean;
}
