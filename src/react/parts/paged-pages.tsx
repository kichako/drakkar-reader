import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { attachDragPan, attachTouchGestures, attachWheelZoom, captureAnchor, effectiveQuality, fitSheets, pageSource, preloadImages, restoreAnchor, sheetLabel, stepForSide, type ScreenSide, type ZoomAnchor } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useSheetLoading } from "../hooks/use-sheet-loading";
import { usePages, useReaderActions, useReaderState, useReaderView } from "../hooks/use-reader";
import { PageImage } from "./page-image";

// Pages preloaded ahead of what's visible.
const PRELOAD = 2;

/**
 * Paged mode: one or two pages fitted to the area, with zoom. Unzoomed, tapping the left or right half turns the page, and swiping
 * works too. Zoomed, the view pans by dragging or with the arrow keys, and pinching keeps the zoomed point under the fingers.
 * `end` is shown when the episode ends.
 */
export function PagedPages({ end, className = "" }: { end?: ReactNode; className?: string }){
    const { runtime, labels, referrerPolicy } = useReaderContext();
    useSheetLoading();
    const hasCover = useReaderState(state => state.hasCover);
    const pages = usePages();
    const view = useReaderView();
    const { zoom, quality } = useReaderState(state => state);
    const actions = useReaderActions();
    const viewport = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const anchor = useRef<ZoomAnchor | null>(null);
    const [area, setArea] = useState({ width: 0, height: 0 });

    const shown = view.atEnd ? [] : pages.slice(view.first, view.first + view.count);
    const direction = useReaderState(state => state.direction);
    // Each half of the screen per reading direction (in manga, the left is "next").
    const zone = (side: ScreenSide) => stepForSide(side, direction);
    const source = effectiveQuality(quality, zoom);
    const zoomed = zoom > 1;
    const fit = fitSheets(area, shown, zoom);

    // Area dimensions (change on device rotation or window resize).
    useLayoutEffect(() => {
        const node = viewport.current;
        if (!node) return;
        const measure = () => setArea({ width: node.clientWidth, height: node.clientHeight });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    // Gestures: Ctrl + wheel, touch (swipe and pinch) and drag while zoomed.
    useEffect(() => {
        const node = viewport.current;
        if (!node) return;
        const { reader } = runtime;
        const atEnd = () => reader.view().atEnd;
        const detachWheel = attachWheelZoom(node, { onStep: direction => (direction > 0 ? reader.actions.zoomIn : reader.actions.zoomOut)(), isBlocked: atEnd });
        const detachTouch = attachTouchGestures(node, {
            zoom: () => reader.store.get().zoom,
            isBlocked: atEnd,
            onSwipe: side => reader.actions[stepForSide(side, reader.store.get().direction)](),
            onPinch: (next, point) => {
                if (content.current) anchor.current = captureAnchor(node, content.current, point, next / reader.store.get().zoom);
                reader.actions.setZoom(next);
            },
        });
        const detachDrag = attachDragPan(node, () => reader.store.get().zoom > 1);
        return () => { detachWheel(); detachTouch(); detachDrag(); };
    }, [runtime]);

    // After rendering the new zoom, put the pinch point back under the fingers.
    useLayoutEffect(() => {
        if (anchor.current && viewport.current && content.current) restoreAnchor(viewport.current, content.current, anchor.current);
        anchor.current = null;
    }, [zoom]);

    // On page change, scroll back to its start; when zoomed, focus the view so the arrow keys pan it.
    useEffect(() => { viewport.current?.scrollTo({ left: 0, top: 0 }); }, [view.first]);
    useEffect(() => {
        if (zoomed && (!document.activeElement || document.activeElement === document.body)) viewport.current?.focus({ preventScroll: true });
    }, [zoomed]);

    useEffect(() => {
        // At the quality they'll be shown in (the original when zoomed in far).
        preloadImages(pages.slice(view.first + view.count, view.first + view.count + PRELOAD).map(page => pageSource(page, source)), referrerPolicy);
    }, [pages, view.first, view.count, source, referrerPolicy]);

    return (
        <div
            ref={ viewport }
            role="group"
            aria-label={ zoomed ? labels.zoomedPage(Math.round(zoom * 100)) : sheetLabel(labels, view.first, hasCover) }
            tabIndex={ zoomed ? 0 : -1 }
            data-zoomed={ zoomed || undefined }
            data-end={ view.atEnd || undefined }
            onContextMenu={ event => event.preventDefault() }
            className={ `dr-paged ${ className }` }
            style={{ touchAction: zoomed ? "pan-x pan-y" : "pan-y" }}
        >
            <div key={ view.first } ref={ content } className="dr-paged-content" data-rtl={ view.rtl || undefined }>
                { view.atEnd ? end : fit.height > 0 && shown.map((page, offset) => (
                    <PageImage key={ view.first + offset } page={ page } index={ view.first + offset } quality={ source } eager priority style={{ height: fit.height, width: fit.widths[offset] }} />
                )) }
            </div>

            {/* Tap zones (unzoomed): each half turns the page according to the reading direction. */}
            { !zoomed && (["left", "right"] as const).map(side => {
                const step = zone(side);
                if (step === "next" ? view.atEnd : view.atStart) return null;
                return <button key={ side } type="button" tabIndex={ -1 } aria-label={ step === "next" ? labels.nextPage : labels.previousPage } onClick={ actions[step] } className="dr-tap-zone" data-side={ side } data-step={ step } data-end={ view.atEnd || undefined } />;
            }) }
        </div>
    );
}
