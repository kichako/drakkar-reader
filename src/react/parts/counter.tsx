import { counterText } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useReaderState, useReaderUi, useReaderView } from "../hooks/use-reader";

/** The counter text ("3 / 20", "4–5 / 20", "Cover", "End"), for the active mode. */
export function useCounterText(){
    const { labels } = useReaderContext();
    const view = useReaderView();
    const { total, hasCover } = useReaderState(state => state);
    const scrollPage = useReaderUi(state => state.scrollPage);
    return view.paged ? counterText(labels, view.first, view.count, total, hasCover) : counterText(labels, scrollPage, 1, total, hasCover);
}

export function Counter({ className = "" }: { className?: string }){
    return <span className={ `dr-counter ${ className }` }>{ useCounterText() }</span>;
}

/** Announces page changes to screen readers (the visible counter may be hidden). */
export function LiveRegion(){
    const { paged } = useReaderView();
    const text = useCounterText();
    return <p aria-live="polite" className="dr-sr-only">{ paged ? text : "" }</p>;
}
