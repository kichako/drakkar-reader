/**
 * Keeps the zoomed point under the fingers (or cursor). Before changing the zoom, record where that point is (`captureAnchor`);
 * after the new size is rendered, scroll the view so it ends up there again (`restoreAnchor`).
 */
export interface ZoomAnchor {
    /** The point, relative to the viewport. */
    x: number;
    y: number;
    /** The same point, relative to the content (before the change). */
    contentX: number;
    contentY: number;
    /** New zoom / previous zoom. */
    ratio: number;
}

export function captureAnchor(viewport: HTMLElement, content: HTMLElement, point: { clientX: number; clientY: number }, ratio: number): ZoomAnchor {
    const view = viewport.getBoundingClientRect();
    const box = content.getBoundingClientRect();
    return { x: point.clientX - view.left, y: point.clientY - view.top, contentX: point.clientX - box.left, contentY: point.clientY - box.top, ratio };
}

export function restoreAnchor(viewport: HTMLElement, content: HTMLElement, anchor: ZoomAnchor){
    const view = viewport.getBoundingClientRect();
    const box = content.getBoundingClientRect();
    viewport.scrollLeft += box.left + anchor.contentX * anchor.ratio - (view.left + anchor.x);
    viewport.scrollTop += box.top + anchor.contentY * anchor.ratio - (view.top + anchor.y);
}
