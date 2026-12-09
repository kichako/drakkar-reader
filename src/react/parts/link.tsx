import type { ReactNode } from "react";
import { useReaderContext } from "../context/reader-context";
import { SafeLink } from "../links/render-link";

/** A link through the app's router (back to the series, another episode…). Unsafe URLs aren't linked. */
export function Link({ href, label, children, className = "" }: { href: string; label?: string; children: ReactNode; className?: string }){
    const { renderLink } = useReaderContext();
    return <SafeLink href={ href } aria-label={ label } className={ `dr-link ${ className }` } render={ renderLink }>{ children }</SafeLink>;
}
