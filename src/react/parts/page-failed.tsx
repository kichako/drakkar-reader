import type { CSSProperties } from "react";
import { sheetNumber } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useReaderState } from "../hooks/use-reader";

/**
 * A page that failed to load: the notice and "Retry", taking up the same space. A polite notice (`status`, not `alert`): if several
 * URLs expire at once, the screen reader isn't interrupted with an urgent announcement for each one.
 */
export function PageFailed({ index, style, onRetry }: { index: number; style?: CSSProperties; onRetry: () => void }){
    const { labels, icons } = useReaderContext();
    const number = sheetNumber(index, useReaderState(state => state.hasCover));

    return (
        <div role="status" className="dr-page-failed" style={ style }>
            <p>{ number === null ? labels.coverFailed : labels.pageFailed(number) }</p>
            <button type="button" onClick={ onRetry } className="dr-button">{ icons.retry }{ labels.retry }</button>
        </div>
    );
}
