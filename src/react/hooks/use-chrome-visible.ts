import { useReaderUi, useReaderView } from "./use-reader";

/**
 * Whether the bars are visible. In scroll mode they hide when scrolling down; in paged mode the bar stays and the floating controls
 * (counter, zoom) hide after a period of inactivity. With the settings open, or while the control is in use (`inUse`), everything shows.
 */
export function useChromeVisible(kind: "bar" | "floating", inUse = false){
    const { paged } = useReaderView();
    const { barsHidden, settingsOpen, active, holds } = useReaderUi(state => state);
    if (settingsOpen || inUse) return true;
    if (!paged) return !barsHidden;
    return kind === "bar" ? true : active || holds > 0;
}
