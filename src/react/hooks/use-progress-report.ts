import { useEffect, useRef } from "react";
import { STARTED } from "../../core";
import { useReaderView } from "./use-reader";
import { useReadingProgress } from "./use-reading-progress";

// Delay before reporting progress, so it isn't reported on every scroll frame.
const REPORT_DELAY = 700;

interface Pending {
    value: number;
    report: ((progress: number) => void) | undefined;
}

/**
 * Reports reading progress to the app (for "Continue reading"). Just opening an episode doesn't count: below `STARTED`, or still on
 * the first sheet in paged mode. A pending report is flushed, to the callback it belongs to, when the episode changes or the reader
 * unmounts.
 */
export function useProgressReport(onProgress: ((progress: number) => void) | undefined, episodeKey: string | undefined){
    const progress = useReadingProgress();
    const { paged, first } = useReaderView();
    const opened = progress < STARTED || (paged && first === 0);
    const pending = useRef<Pending | null>(null);
    const report = useRef(onProgress);
    report.current = onProgress;

    useEffect(() => {
        if (opened) {
            pending.current = null;
            return;
        }
        const entry: Pending = { value: progress, report: report.current };
        pending.current = entry;
        const timer = setTimeout(() => {
            pending.current = null;
            entry.report?.(entry.value);
        }, REPORT_DELAY);
        return () => clearTimeout(timer);
    }, [progress, opened]);

    // Leaving the episode (another one, or unmounting): what was still waiting goes to the episode it was measured in.
    useEffect(() => () => {
        const entry = pending.current;
        pending.current = null;
        entry?.report?.(entry.value);
    }, [episodeKey]);
}
