import { useReaderContext } from "../context/reader-context";
import { useReaderActions, useReaderView } from "../hooks/use-reader";

/** Previous page (paged mode). */
export function PreviousPage({ className = "" }: { className?: string }){
    const { labels, icons } = useReaderContext();
    const { paged, atStart, rtl } = useReaderView();
    const actions = useReaderActions();
    if (!paged) return null;
    // In manga, "previous" is on the right, so the arrow points that way.
    return <button type="button" onClick={ actions.previous } disabled={ atStart } aria-label={ labels.previousPage } className={ `dr-icon-button ${ className }` }>{ rtl ? icons.next : icons.previous }</button>;
}

/** Next page (paged mode). */
export function NextPage({ className = "" }: { className?: string }){
    const { labels, icons } = useReaderContext();
    const { paged, atEnd, rtl } = useReaderView();
    const actions = useReaderActions();
    if (!paged) return null;
    return <button type="button" onClick={ actions.next } disabled={ atEnd } aria-label={ labels.nextPage } className={ `dr-icon-button ${ className }` }>{ rtl ? icons.previous : icons.next }</button>;
}
