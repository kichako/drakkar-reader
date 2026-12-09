import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createReaderRuntime, en, es, matchesMedia, mergeLabels, watchMedia, type LoadPages, type ReaderLabels, type ReaderPage, type ReaderPreferences, type SavedPreferences, type ReadingDirection, type ReadingMode } from "../../core";
import { ReaderContext, type ReaderContextValue } from "../context/reader-context";
import { useEpisodeSync } from "../hooks/use-episode-sync";
import { useProgressReport } from "../hooks/use-progress-report";
import { useResume, type ResumeInfo } from "../hooks/use-resume";
import { useRootSync } from "../hooks/use-root-sync";
import { useStore } from "../hooks/use-store";
import { defaultIcons } from "../icons/default-icons";
import type { ReaderIcons } from "../icons/icon-names";
import { defaultRenderLink, type RenderLink } from "../links/render-link";
import { LiveRegion } from "./counter";

export interface ReaderRootProps {
    /** The episode's pages. An empty URL ("") is requested through `loadPages`. */
    pages: ReaderPage[];
    /** Identifies the episode: when it changes, the reader goes back to the start. */
    episodeKey?: string;
    loadPages?: LoadPages;
    preferences?: Partial<ReaderPreferences>;
    /** A preference changed. `theme` is only included once one has been chosen (until then it follows the operating system). */
    onPreferencesChange?: (preferences: SavedPreferences) => void;
    allowedModes?: ReadingMode[];
    /** The series' reading direction: "rtl" for manga (right to left). Only affects paged mode. */
    direction?: ReadingDirection;
    /** Text: a base ("en", "es" or a custom dictionary) plus overrides on top. Passing a key works from a Server Component. */
    locale?: ReaderLabels | "en" | "es";
    labels?: Partial<ReaderLabels>;
    icons?: Partial<ReaderIcons>;
    renderLink?: RenderLink;
    /** Saved progress (0 to 1) to resume from, and the notice that it resumed (the app displays it however it likes). */
    initialProgress?: number;
    onResume?: (info: ResumeInfo) => void;
    onProgress?: (progress: number) => void;
    /** An image failed and the reader couldn't reload it on its own (for example, to request fresh URLs from the app). */
    onExpired?: () => void;
    /** Whether the reader can choose the background in the settings (on by default). For a fixed theme: `false` plus `preferences.theme`. */
    themeChoice?: boolean;
    /** How much of the reader's URL is sent to the image server. Defaults to just the origin for cross-origin requests. */
    referrerPolicy?: ReferrerPolicy;
    /** For a reader inside a container with its own scroll (scroll mode); otherwise the window is used. */
    scroller?: RefObject<HTMLElement | null>;
    /** Keyboard shortcuts (on by default). */
    keyboard?: boolean;
    className?: string;
    /** Root styles; typically the theme variables: `{ "--dr-accent": "#aaf444" }`. */
    style?: CSSProperties;
    children: ReactNode;
}

/** The root of a reader: creates its state, shares it with the parts inside and connects it to the browser. */
export function Root(props: ReaderRootProps){
    // App callbacks are always read from the latest props (they may change between renders or episodes).
    const latest = useRef(props);
    latest.current = props;
    const [runtime] = useState(() => createReaderRuntime({ ...props, onPreferencesChange: preferences => latest.current.onPreferencesChange?.(preferences) }));
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        runtime.connect();
        return runtime.disconnect;
    }, [runtime]);

    const context = useMemo<ReaderContextValue>(() => ({
        runtime,
        root,
        labels: mergeLabels(props.labels, props.locale === "es" ? es : props.locale === "en" || !props.locale ? en : props.locale),
        referrerPolicy: props.referrerPolicy ?? "strict-origin-when-cross-origin",
        scroller: props.scroller,
        icons: { ...defaultIcons, ...props.icons },
        renderLink: props.renderLink ?? defaultRenderLink,
        onExpired: props.onExpired,
        themeChoice: props.themeChoice ?? true,
        keyboard: props.keyboard ?? true,
    }), [runtime, props.labels, props.locale, props.icons, props.renderLink, props.onExpired, props.themeChoice, props.keyboard, props.referrerPolicy, props.scroller]);
    const theme = useStore(runtime.reader.store, selectTheme);

    useEpisodeSync(context, props.pages, props.episodeKey);
    useEffect(() => runtime.setLoadPages(props.loadPages), [runtime, props.loadPages]);
    const allowedKey = props.allowedModes?.join(",") ?? "";
    useEffect(() => runtime.reader.actions.setAllowedModes(allowedKey ? allowedKey.split(",") as ReadingMode[] : undefined), [runtime, allowedKey]);
    useEffect(() => runtime.reader.actions.setDirection(props.direction ?? "ltr"), [runtime, props.direction]);
    // Preferences changed from outside (the app reads them from its storage after the first render).
    const { mode, layout, quality, theme: preferredTheme } = props.preferences ?? {};
    useEffect(() => runtime.reader.actions.applyPreferences({ mode, layout, quality, theme: preferredTheme }), [runtime, mode, layout, quality, preferredTheme]);
    // Until a theme is chosen, follow the operating system's color scheme, including later changes.
    useEffect(() => {
        const follow = (dark: boolean) => runtime.reader.actions.setSystemTheme(dark ? "dark" : "light");
        follow(matchesMedia(DARK_SCHEME));
        return watchMedia(DARK_SCHEME, follow);
    }, [runtime]);
    const rtl = useStore(runtime.reader.store, selectRtl);
    useRootSync(context, context.keyboard);
    useResume(runtime, props.initialProgress, props.onResume, props.episodeKey, props.scroller, root);

    return (
        <ReaderContext.Provider value={ context }>
            <ProgressReporter onProgress={ props.onProgress } episodeKey={ props.episodeKey } />
            <div ref={ root } data-reader="" data-theme={ theme } data-direction={ rtl ? "rtl" : undefined } className={ `dr-reader ${ props.className ?? "" }` } style={ props.style }>
                { props.children }
                <LiveRegion />
            </div>
        </ReaderContext.Provider>
    );
}

const DARK_SCHEME = "(prefers-color-scheme: dark)";
const selectTheme = (state: { theme: "light" | "dark" }) => state.theme;
const selectRtl = (state: { direction: ReadingDirection; mode: ReadingMode }) => state.direction === "rtl" && state.mode === "paged";

// Kept separate so progress (which changes on every scroll) doesn't re-render the root.
function ProgressReporter({ onProgress, episodeKey }: { onProgress?: (progress: number) => void; episodeKey?: string }){
    useProgressReport(onProgress, episodeKey);
    return null;
}
