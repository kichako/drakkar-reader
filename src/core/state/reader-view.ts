import { visibleSheets } from "../navigation/visible-sheets";
import { pagedProgress } from "../progress/measure";
import type { ReadingMode } from "../types";
import type { ReaderState } from "./reader-state";

/** Values derived from the state: the effective mode (respecting allowed modes), visible sheets and paged-mode progress. */
export function readerView(state: ReaderState){
    const mode: ReadingMode = state.allowedModes.includes(state.mode) ? state.mode : state.allowedModes[0] ?? "scroll";
    const paged = mode === "paged";
    const double = paged && state.wide && state.layout === "double";
    const { first, count } = visibleSheets(state.position, state.total, double);

    return {
        mode,
        paged,
        double,
        first,
        count,
        atStart: first === 0,
        atEnd: paged && first >= state.total,
        canChangeMode: state.allowedModes.length > 1,
        rtl: paged && state.direction === "rtl",
        pagedProgress: pagedProgress(first, count, state.total),
    };
}

export type ReaderView = ReturnType<typeof readerView>;
