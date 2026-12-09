/** UI state outside the reader itself: bars, settings, what's visible in scroll mode, and fullscreen. */
export interface ReaderUiState {
    barsHidden: boolean;
    settingsOpen: boolean;
    /** Scroll mode: sheet under the screen center, and progress. */
    scrollPage: number;
    scrollProgress: number;
    /** Recent activity (used to fade out the floating controls in paged mode). */
    active: boolean;
    fullscreen: boolean;
    /** How many controls are in use (hovered or focused): while any are, the controls stay visible. */
    holds: number;
}

export const INITIAL_UI: ReaderUiState = { barsHidden: false, settingsOpen: false, scrollPage: 0, scrollProgress: 0, active: true, fullscreen: false, holds: 0 };
