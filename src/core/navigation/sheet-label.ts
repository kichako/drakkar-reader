import type { ReaderLabels } from "../i18n/labels";

/**
 * A sheet's name for screen readers and announcements: "Cover" or "Page N". With a cover, the cover doesn't count as a page
 * (sheet 1 is page 1), same as in the counter.
 */
export function sheetLabel(labels: ReaderLabels, index: number, hasCover: boolean){
    if (hasCover && index === 0) return labels.cover;
    return labels.page(hasCover ? index : index + 1);
}

/** A sheet's page number (null for the cover). */
export function sheetNumber(index: number, hasCover: boolean){
    return hasCover && index === 0 ? null : hasCover ? index : index + 1;
}
