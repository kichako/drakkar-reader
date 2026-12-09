import { PAGE_QUALITIES, type ReaderPage } from "../types/page";
import { safeUrl } from "./safe-url";

/**
 * Merges incoming data (from the app or the server) into what was already known: each new valid URL replaces the previous one;
 * an empty or invalid one doesn't erase it. Dimensions and the cover flag come from the incoming data when present.
 */
export function mergePage(current: ReaderPage | undefined, incoming: Partial<ReaderPage> | undefined): ReaderPage {
    const merged: ReaderPage = { original: current?.original ?? "", high: current?.high ?? "", low: current?.low ?? "" };
    for (const quality of PAGE_QUALITIES) {
        const url = safeUrl(incoming?.[quality]);
        if (url) merged[quality] = url;
    }

    // Dimensions: only finite positive numbers (anything else would produce negative or NaN sizes in the CSS).
    const width = size(incoming?.width) ?? size(current?.width);
    const height = size(incoming?.height) ?? size(current?.height);
    if (width) merged.width = width;
    if (height) merged.height = height;
    if (incoming?.isCover === true || (incoming?.isCover === undefined && current?.isCover === true)) merged.isCover = true;
    return merged;
}

const size = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
