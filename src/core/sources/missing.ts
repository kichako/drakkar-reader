import type { PageQuality, ReaderPage } from "../types/page";

/** Sheets in [from, to] missing a URL in any of the given qualities. */
export function missingSheets(pages: ReaderPage[], from: number, to: number, qualities: PageQuality[]){
    const missing: number[] = [];
    for (let index = Math.max(from, 0); index <= Math.min(to, pages.length - 1); index++) {
        if (qualities.some(quality => !pages[index]?.[quality])) missing.push(index);
    }
    return missing;
}

/** Groups sheets into runs of consecutive sheets, at most `size` long: [1, 2, 3, 7] → [[1, 3], [7, 7]]. */
export function toRanges(sheets: number[], size: number): [number, number][] {
    const ranges: [number, number][] = [];
    for (const sheet of [...sheets].sort((a, b) => a - b)) {
        const last = ranges.at(-1);
        if (last && sheet === last[1] + 1 && sheet - last[0] < size) last[1] = sheet;
        else ranges.push([sheet, sheet]);
    }
    return ranges;
}
