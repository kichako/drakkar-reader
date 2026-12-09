import { useReaderContext } from "../context/reader-context";
import { useReaderView } from "../hooks/use-reader";

const Key = ({ children }: { children: string }) => <kbd className="dr-key">{ children }</kbd>;

/**
 * The keyboard shortcut list. Only shown with a mouse or trackpad (phones have no keyboard) and only if shortcuts are enabled.
 * Page turning and zoom belong to paged mode, so they aren't listed in scroll mode.
 */
export function Shortcuts({ className = "" }: { className?: string }){
    const { labels, keyboard } = useReaderContext();
    const { paged } = useReaderView();
    if (!keyboard) return null;

    return (
        <dl className={ `dr-shortcuts ${ className }` }>
            <dt>{ labels.shortcuts }</dt>
            { paged && <dd><span>{ labels.shortcutPages }</span><span><Key>←</Key><Key>→</Key></span></dd> }
            <dd><span>{ labels.shortcutFullscreen }</span><Key>F</Key></dd>
            { paged && <dd><span>{ labels.shortcutZoom }</span><span><Key>+</Key><Key>−</Key><Key>0</Key></span></dd> }
        </dl>
    );
}
