import { useEffect, useRef } from "react";
import { attachScrollTracker } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useSheetLoading } from "../hooks/use-sheet-loading";
import { usePages, useReaderState } from "../hooks/use-reader";
import { PageImage } from "./page-image";
import { PageShield } from "./page-shield";

// Pages loaded right away on open (the rest as they come near).
const EAGER = 2;

/** Scroll mode: pages stacked vertically. Tapping a page shows or hides the bars, as in mobile readers. */
export function ScrollPages({ className = "" }: { className?: string }){
    const { runtime, scroller } = useReaderContext();
    useSheetLoading();
    const pages = usePages();
    const quality = useReaderState(state => state.quality);
    const list = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!list.current) return;
        const { ui } = runtime;
        return attachScrollTracker({
            root: list.current,
            scroller: scroller?.current ?? window,
            onProgress: scrollProgress => ui.set({ scrollProgress }),
            onPage: scrollPage => ui.set({ scrollPage }),
            onBarsHidden: barsHidden => ui.set({ barsHidden }),
            keepBars: () => ui.get().settingsOpen,
        });
    // Re-attach when the pages change (another episode): the observer needs to see the new ones.
    }, [runtime, scroller, pages.length]);

    return (
        <div ref={ list } data-reader-list="" className={ `dr-scroll ${ className }` } onClick={ () => runtime.ui.set(state => ({ barsHidden: !state.barsHidden })) } onContextMenu={ event => event.preventDefault() }>
            { pages.map((page, index) => (
                <div key={ index } data-reader-page={ index }>
                    <PageImage page={ page } index={ index } quality={ quality } eager={ index < EAGER } priority={ index === 0 } shield={ false } />
                </div>
            )) }
            {/* A single shield over all pages (instead of one per page): same effect with far fewer elements. */}
            <PageShield />
        </div>
    );
}
