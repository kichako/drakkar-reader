import type { ReactNode } from "react";
import { useReaderContext } from "../context/reader-context";
import { useChromeVisible } from "../hooks/use-chrome-visible";
import { useHoldWhileUsed } from "../hooks/use-hold-while-used";

interface ChromeProps {
    children: ReactNode;
    className?: string;
    /** Where it sits (styling only: top or bottom of the screen). */
    position?: "top" | "bottom";
}

/**
 * The reader bar (title, tools…). Hides when scrolling down in scroll mode, except while in use; when hidden it takes no focus or
 * clicks. It has its own accessible name, to tell it apart from the app's navigation.
 */
export function Bar({ children, className = "", position = "bottom" }: ChromeProps){
    const { labels } = useReaderContext();
    const { inUse, ref, handlers } = useHoldWhileUsed<HTMLElement>();
    const visible = useChromeVisible("bar", inUse);
    return <nav ref={ ref } aria-label={ labels.toolbar } inert={ !visible } data-position={ position } data-hidden={ !visible || undefined } className={ `dr-bar ${ className }` } { ...handlers }>{ children }</nav>;
}

/** Floating controls (counter, page buttons, zoom). In paged mode they hide after a period of inactivity, except while in use. */
export function Floating({ children, className = "", position = "bottom" }: ChromeProps){
    const { inUse, ref, handlers } = useHoldWhileUsed<HTMLDivElement>();
    const visible = useChromeVisible("floating", inUse);
    return <div ref={ ref } inert={ !visible } data-position={ position } data-hidden={ !visible || undefined } className={ `dr-floating ${ className }` } { ...handlers }>{ children }</div>;
}
