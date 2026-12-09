import type { ReactNode } from "react";
import { useReaderView } from "../hooks/use-reader";
import { useKeepPlace } from "../hooks/use-keep-place";
import { PagedPages } from "./paged-pages";
import { ScrollPages } from "./scroll-pages";

/** The pages in the active mode (scroll or paged). `end` is shown at the end: below the list in scroll mode, as a final page in paged mode. */
export function Pages({ end, className }: { end?: ReactNode; className?: string }){
    const { paged } = useReaderView();
    useKeepPlace(paged);

    return paged ? <PagedPages end={ end } className={ className } /> : <><ScrollPages className={ className } />{ end }</>;
}
