import { useSyncExternalStore } from "react";
import { fullscreenSupported, toggleFullscreen } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useReaderUi } from "../hooks/use-reader";

const noop = () => () => {};

/** Toggles fullscreen for the reader. Not rendered where the browser doesn't support it (iPhone). */
export function FullscreenButton({ className = "" }: { className?: string }){
    const { labels, icons, root } = useReaderContext();
    const active = useReaderUi(state => state.fullscreen);
    const supported = useSyncExternalStore(noop, fullscreenSupported, () => false);
    if (!supported) return null;

    return (
        <button type="button" onClick={ () => toggleFullscreen(root.current) } aria-label={ active ? labels.exitFullscreen : labels.fullscreen } className={ `dr-icon-button ${ className }` }>
            { active ? icons.exitFullscreen : icons.fullscreen }
        </button>
    );
}
