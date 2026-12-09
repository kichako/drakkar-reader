import { MAX_ZOOM, MIN_ZOOM } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useReaderActions, useReaderState, useReaderView } from "../hooks/use-reader";

/** Zoom out, the percentage (toggles 100 % ↔ 200 %) and zoom in. Paged mode only, and before the end. */
export function ZoomControls({ className = "" }: { className?: string }){
    const { labels, icons } = useReaderContext();
    const { paged, atEnd } = useReaderView();
    const zoom = useReaderState(state => state.zoom);
    const actions = useReaderActions();
    if (!paged || atEnd) return null;

    return (
        <div role="group" aria-label={ labels.zoomLevel(Math.round(zoom * 100)) } className={ `dr-zoom ${ className }` }>
            <button type="button" onClick={ actions.zoomOut } disabled={ zoom <= MIN_ZOOM } aria-label={ labels.zoomOut } className="dr-icon-button">{ icons.zoomOut }</button>
            <button type="button" onClick={ actions.toggleZoom } aria-label={ labels.toggleZoom(Math.round(zoom * 100)) } className="dr-zoom-level">{ labels.zoomLevel(Math.round(zoom * 100)) }</button>
            <button type="button" onClick={ actions.zoomIn } disabled={ zoom >= MAX_ZOOM } aria-label={ labels.zoomIn } className="dr-icon-button">{ icons.zoomIn }</button>
        </div>
    );
}
