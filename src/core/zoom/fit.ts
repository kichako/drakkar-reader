import type { ReaderPage } from "../types/page";

// Aspect ratio (width / height) when a page has no dimensions: that of a typical comic page.
export const DEFAULT_ASPECT = 886 / 1254;

/** A page's aspect ratio (width / height). */
export function aspectOf(page: ReaderPage | undefined, fallback = DEFAULT_ASPECT){
    // Clamped: an absurd size (1 × 10,000,000 from an untrusted upload) would otherwise produce a page millions of pixels tall.
    return page?.width && page.height ? Math.min(20, Math.max(0.05, page.width / page.height)) : fallback;
}

/**
 * Size of each page so the visible ones (one or two, side by side) fit entirely in the area at the given zoom.
 * Returns the shared height and each page's width.
 */
export function fitSheets(area: { width: number; height: number }, pages: ReaderPage[], zoom = 1){
    if (!Number.isFinite(zoom) || zoom <= 0) zoom = 1;
    const aspects = pages.map(page => aspectOf(page));
    const totalAspect = aspects.reduce((sum, aspect) => sum + aspect, 0) || DEFAULT_ASPECT;
    const height = area.width > 0 && area.height > 0 ? Math.min(area.height, area.width / totalAspect) * zoom : 0;
    return { height, widths: aspects.map(aspect => aspect * height) };
}
