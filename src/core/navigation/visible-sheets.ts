/**
 * What paged mode shows at `position`: the first sheet and how many (1 or 2).
 * `position === total` is the end of the episode. In double layout the first sheet (the cover) is shown alone, then pairs (1-2, 3-4…),
 * like an open book; a leftover sheet at the end is shown alone.
 */
export function visibleSheets(position: number, total: number, double: boolean): { first: number; count: 1 | 2 } {
    const first = double && position > 0 && position < total && position % 2 === 0 ? position - 1 : position;
    const count = double && first > 0 && first + 1 < total ? 2 : 1;
    return { first, count };
}
