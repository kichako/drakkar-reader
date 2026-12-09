import type { ReaderIcons } from "./icon-names";

// Default icons: simple SVG strokes that inherit the text color. Decorative (the button carries the accessible name).
const svg = (path: string) => (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={ path } />
    </svg>
);

export const defaultIcons: ReaderIcons = {
    previous: svg("M15 18l-6-6 6-6"),
    next: svg("M9 18l6-6-6-6"),
    zoomIn: svg("M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M21 21l-5-5M11 8v6M8 11h6"),
    zoomOut: svg("M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M21 21l-5-5M8 11h6"),
    fullscreen: svg("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"),
    exitFullscreen: svg("M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"),
    settings: svg("M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4"),
    retry: svg("M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"),
    close: svg("M6 6l12 12M18 6L6 18"),
};
