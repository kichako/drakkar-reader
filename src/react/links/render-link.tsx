import type { ReactNode } from "react";
import { safeUrl } from "../../core";

/** How a link is rendered: the app passes its router's (React Router's Link, Next's…). Defaults to an <a>. */
export type RenderLink = (props: { href: string; className?: string; "aria-label"?: string; children: ReactNode }) => ReactNode;

export const defaultRenderLink: RenderLink = ({ href, ...props }) => <a href={ href } { ...props } />;

/** Renders a link only if its URL is safe; otherwise, the content without a link. */
export function SafeLink({ href, render, ...props }: Parameters<RenderLink>[0] & { render: RenderLink }){
    const url = safeUrl(href);
    return url ? <>{ render({ href: url, ...props }) }</> : <span className={ props.className }>{ props.children }</span>;
}
