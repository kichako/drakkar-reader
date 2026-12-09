import { useEffect, useRef, useState, type CSSProperties } from "react";
import { aspectOf, pageSource, sheetLabel, type PageQuality, type ReaderPage } from "../../core";
import { useReaderState } from "../hooks/use-reader";
import { useReaderContext } from "../context/reader-context";
import { PageFailed } from "./page-failed";
import { PageShield } from "./page-shield";

interface PageImageProps {
    page: ReaderPage;
    index: number;
    quality: PageQuality;
    /** The first pages load right away; the rest as they come near. */
    eager?: boolean;
    /** The page seen first (the most important to load): fetched with high priority. */
    priority?: boolean;
    /** Omit its own shield (when a single shield covers all pages, as in scroll mode). */
    shield?: boolean;
    style?: CSSProperties;
}

/**
 * A single page. With its dimensions, the space is reserved before it loads (no layout jumps). If the URL hasn't arrived yet, the
 * space shows empty. On failure, a fresh URL is requested (it may have expired) and, if that fails, "Retry" is offered.
 */
export function PageImage({ page, index, quality, eager = false, priority = false, shield = true, style }: PageImageProps){
    const { runtime, labels, onExpired, referrerPolicy } = useReaderContext();
    const hasCover = useReaderState(state => state.hasCover);
    const src = pageSource(page, quality);
    const image = useRef<HTMLImageElement>(null);
    const [failed, setFailed] = useState("");
    const [attempt, setAttempt] = useState(0);
    const label = sheetLabel(labels, index, hasCover);

    // Still mounted (so the app isn't notified about a reader that has already closed).
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const fail = () => {
        setFailed(src);
        // Only if the reload actually failed (not if it was cancelled by an episode change or because the reader closed).
        void runtime.loader.refresh(index, [quality]).then(result => { if (result === "failed" && mounted.current) onExpired?.(); });
    };

    // A server-rendered image that failed before hydration fires no error event, so it's checked on mount.
    useEffect(() => {
        if (image.current?.complete && image.current.naturalWidth === 0 && src) fail();
    }, [src]);

    const box: CSSProperties = { aspectRatio: String(aspectOf(page)), ...style };
    if (src && failed === src) return <PageFailed index={ index } style={ box } onRetry={ () => { setFailed(""); setAttempt(value => value + 1); } } />;

    return (
        <div key={ attempt } className="dr-page" style={ box }>
            { src && (
                <img
                    ref={ image }
                    src={ src }
                    alt={ label }
                    width={ page.width }
                    height={ page.height }
                    draggable={ false }
                    decoding="async"
                    loading={ eager ? "eager" : "lazy" }
                    fetchPriority={ priority ? "high" : undefined }
                    referrerPolicy={ referrerPolicy }
                    onError={ fail }
                    className="dr-page-image"
                />
            ) }
            { shield && <PageShield /> }
        </div>
    );
}
