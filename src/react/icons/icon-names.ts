/** Icons used by the parts. The app can replace any of them (for example, with ones from its icon library). */
export type ReaderIconName = "previous" | "next" | "zoomIn" | "zoomOut" | "fullscreen" | "exitFullscreen" | "settings" | "retry" | "close";

export type ReaderIcons = Record<ReaderIconName, React.ReactNode>;
