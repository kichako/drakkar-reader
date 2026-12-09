/**
 * All reader strings. Those with data are functions, so each language can order the words as it needs.
 * Apps pass a full dictionary of their own or only the strings they want to change (see `mergeLabels`).
 */
export interface ReaderLabels {
    page: (number: number) => string;
    cover: string;
    end: string;
    pageCounter: (current: number, total: number) => string;
    spreadCounter: (first: number, second: number, total: number) => string;
    previousPage: string;
    nextPage: string;
    zoomIn: string;
    zoomOut: string;
    /** Name of the button that toggles between 100 % and 200 %; it starts with the visible percentage. */
    toggleZoom: (percent: number) => string;
    close: string;
    zoomLevel: (percent: number) => string;
    /** For screen readers: the zoomed page and how to move around it. */
    zoomedPage: (percent: number) => string;
    fullscreen: string;
    exitFullscreen: string;
    /** Name of the reader toolbar (to tell it apart from the app's navigation). */
    toolbar: string;
    settings: string;
    mode: string;
    modeScroll: string;
    modePaged: string;
    layout: string;
    layoutSingle: string;
    layoutDouble: string;
    quality: string;
    qualityOriginal: string;
    qualityHigh: string;
    qualityLow: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    shortcuts: string;
    shortcutPages: string;
    shortcutFullscreen: string;
    shortcutZoom: string;
    retry: string;
    pageFailed: (number: number) => string;
    coverFailed: string;
    progress: string;
}
