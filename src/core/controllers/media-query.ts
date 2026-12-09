import type { Detach } from "../shared/dom";

// Minimum width that fits two pages side by side.
export const WIDE_SCREEN_QUERY = "(min-width: 900px)";

/** Whether a media query matches (always false outside the browser). */
export function matchesMedia(query: string){
    return typeof window !== "undefined" && !!window.matchMedia?.(query).matches;
}

export function watchMedia(query: string, onChange: (matches: boolean) => void): Detach {
    const media = window.matchMedia(query);
    const listener = () => onChange(media.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
}
