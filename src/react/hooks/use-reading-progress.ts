import { useReaderUi, useReaderView } from "./use-reader";

/** Current progress (0 to 1), for the active mode. */
export function useReadingProgress(){
    const view = useReaderView();
    const scrollProgress = useReaderUi(state => state.scrollProgress);
    return view.paged ? view.pagedProgress : scrollProgress;
}
