import type { PageQuality, ReaderPage } from "../types/page";
import { safeUrl } from "./safe-url";

/** The quality to request: at 2× zoom or more, the original (sharper), except in data saver mode. */
export function effectiveQuality(quality: PageQuality, zoom: number): PageQuality {
    return zoom >= 2 && quality !== "low" ? "original" : quality;
}

/** A page's (safe) URL for a quality; "" if not available yet or invalid. */
export function pageSource(page: ReaderPage | undefined, quality: PageQuality){
    return safeUrl(page?.[quality]);
}
