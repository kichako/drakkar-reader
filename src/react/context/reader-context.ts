import { createContext, useContext, type RefObject } from "react";
import type { ReaderLabels, ReaderRuntime } from "../../core";
import type { ReaderIcons } from "../icons/icon-names";
import type { RenderLink } from "../links/render-link";

/** What all the parts of a reader share. */
export interface ReaderContextValue {
    runtime: ReaderRuntime;
    labels: ReaderLabels;
    icons: ReaderIcons;
    renderLink: RenderLink;
    /** The root element (for fullscreen and for finding the pages). */
    root: RefObject<HTMLDivElement | null>;
    /** Referrer policy for the images (how much of the reader's URL the image server sees). */
    referrerPolicy?: ReferrerPolicy;
    /** What scrolls in scroll mode: a custom element, or the window if not given. */
    scroller?: RefObject<HTMLElement | null>;
    /** Whether keyboard shortcuts are enabled (so they aren't advertised when they're not). */
    keyboard: boolean;
    /** Whether the reader can choose the background (light or dark) in the settings. */
    themeChoice: boolean;
    /** An image failed and couldn't be reloaded automatically: the app can fetch fresh URLs its own way. */
    onExpired?: () => void;
}

export const ReaderContext = createContext<ReaderContextValue | null>(null);

/** The reader context. Parts only work inside <Reader.Root>. */
export function useReaderContext(){
    const context = useContext(ReaderContext);
    if (!context) throw new Error("drakkar-reader: reader parts must be rendered inside <Reader.Root>.");
    return context;
}
