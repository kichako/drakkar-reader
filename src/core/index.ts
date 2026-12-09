// Reader core: plain TypeScript, no frameworks. Used by the React adapter and any other.
export * from "./controllers";
export * from "./gestures";
export * from "./i18n";
export * from "./navigation";
export * from "./progress";
export * from "./runtime";
export * from "./sources";
export * from "./state";
export * from "./zoom";
export { eventOrigin, hasOpenDialog, isTypingTarget, listenDocument, queryDocument } from "./shared/dom";
export type { Detach } from "./shared/dom";
export type * from "./types";
export { PAGE_QUALITIES } from "./types/page";
export type { ReadingDirection, ScreenSide } from "./navigation/direction";
