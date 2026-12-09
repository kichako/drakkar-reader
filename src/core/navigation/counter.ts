import type { ReaderLabels } from "../i18n/labels";

/**
 * The page indicator text ("3 / 20", "4–5 / 20", "Cover", "End"). With a cover, the cover doesn't count as a page:
 * sheet 1 is page 1.
 */
export function counterText(labels: ReaderLabels, first: number, count: number, total: number, hasCover: boolean){
    if (first >= total) return labels.end;
    if (hasCover && first === 0) return labels.cover;

    const offset = hasCover ? 0 : 1;
    const pages = total - (hasCover ? 1 : 0);
    return count === 2 ? labels.spreadCounter(first + offset, first + offset + 1, pages) : labels.pageCounter(first + offset, pages);
}
