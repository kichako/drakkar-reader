import type { ReactNode } from "react";
import { useReaderView } from "./hooks/use-reader";
import { Reader, type ReaderRootProps } from "./parts";

export interface ComicReaderProps extends Omit<ReaderRootProps, "children"> {
    /** Content for the start of the bar (title, back to the series…). */
    title?: ReactNode;
    /** Extra tools at the end of the bar (before the settings). */
    tools?: ReactNode;
    /** Shown when the episode ends. */
    end?: ReactNode;
    barPosition?: "top" | "bottom";
}

/**
 * A ready-made reader built from the <Reader> parts: progress on top, the pages, floating controls and the bar. For a different
 * layout, use the parts directly (this component is just one example of how to combine them).
 */
export function ComicReader({ title, tools, end, barPosition = "bottom", ...root }: ComicReaderProps){
    return (
        <Reader.Root { ...root }>
            <Reader.ProgressBar />
            <Reader.Pages end={ end } />
            <Reader.Floating>
                <PageNavigation />
                <Reader.ZoomControls />
            </Reader.Floating>
            <Reader.Bar position={ barPosition }>
                <div className="dr-bar-start">{ title }</div>
                <div className="dr-bar-end">
                    { tools }
                    <Reader.Settings />
                    <Reader.FullscreenButton />
                </div>
            </Reader.Bar>
        </Reader.Root>
    );
}

// Previous, counter and next; in manga, "next" goes on the left (where reading continues).
function PageNavigation(){
    const { rtl } = useReaderView();
    return rtl
        ? <><Reader.NextPage /><Reader.Counter /><Reader.PreviousPage /></>
        : <><Reader.PreviousPage /><Reader.Counter /><Reader.NextPage /></>;
}
