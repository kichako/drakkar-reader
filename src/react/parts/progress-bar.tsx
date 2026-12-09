import { useReaderContext } from "../context/reader-context";
import { useReaderView } from "../hooks/use-reader";
import { useReadingProgress } from "../hooks/use-reading-progress";

/** Thin bar showing how far into the episode the reader is. A native <progress>, so assistive technology reads it as such. */
export function ProgressBar({ className = "" }: { className?: string }){
    const { labels } = useReaderContext();
    const percent = Math.round(useReadingProgress() * 100);
    const { rtl } = useReaderView();

    return <progress aria-label={ labels.progress } max={ 100 } value={ percent } dir={ rtl ? "rtl" : undefined } className={ `dr-progress ${ className }` } />;
}
