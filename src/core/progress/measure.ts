import { clamp } from "../shared/clamp";

/** Progress (0 to 1) in paged mode. The end of the episode counts as one more sheet: reaching it is 100 %. */
export function pagedProgress(first: number, count: number, total: number){
    return total > 0 ? clamp((first + count) / (total + 1), 0, 1) : 0;
}

/** Progress (0 to 1) in scroll mode, from the scroll offset, rounded to 1 %. */
export function scrollProgress(scrolled: number, scrollable: number){
    return scrollable > 0 ? Math.round(clamp(scrolled / scrollable, 0, 1) * 100) / 100 : 0;
}
