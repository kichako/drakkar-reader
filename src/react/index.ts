// React adapter: reader parts built on the core, plus a ready-made reader.
export { ComicReader } from "./comic-reader";
export type { ComicReaderProps } from "./comic-reader";
export { Reader } from "./parts";
export type { ReaderRootProps } from "./parts";
export { useReaderActions, useReaderState, useReaderUi, useReaderView, usePages } from "./hooks/use-reader";
export { useReadingProgress } from "./hooks/use-reading-progress";
export { useCounterText } from "./parts/counter";
export type { ResumeInfo } from "./hooks/use-resume";
export { defaultIcons } from "./icons/default-icons";
export type { ReaderIconName, ReaderIcons } from "./icons/icon-names";
export type { RenderLink } from "./links/render-link";
export { en, es, mergeLabels } from "../core";
export type { LoadPages, LoadPagesRequest, PageQuality, ReaderLabels, ReaderPage, ReaderPreferences, ReaderTheme, SavedPreferences, ReadingDirection, ReadingMode, PageLayout } from "../core";
