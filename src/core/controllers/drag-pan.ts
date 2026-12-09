import type { Detach } from "../shared/dom";

/** When zoomed, dragging with the mouse pans the view (the browser already handles touch panning). */
export function attachDragPan(element: HTMLElement, isEnabled: () => boolean): Detach {
    let drag: { x: number; y: number; left: number; top: number } | null = null;

    const onDown = (event: PointerEvent) => {
        if (!isEnabled() || event.pointerType !== "mouse" || event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop };
        element.setPointerCapture?.(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
        if (!drag) return;
        element.scrollLeft = drag.left - (event.clientX - drag.x);
        element.scrollTop = drag.top - (event.clientY - drag.y);
    };
    const onUp = () => { drag = null; };

    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onUp);
    return () => {
        element.removeEventListener("pointerdown", onDown);
        element.removeEventListener("pointermove", onMove);
        element.removeEventListener("pointerup", onUp);
        element.removeEventListener("pointercancel", onUp);
    };
}
