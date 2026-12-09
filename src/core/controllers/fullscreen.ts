import { listenDocument, type Detach } from "../shared/dom";

// Element fullscreen. Not every browser supports it (iPhone doesn't): `fullscreenSupported` tells whether to offer it.
// `document` properties are read from its prototype (an element with `name="fullscreenElement"` can't fool the reader).
const getter = (name: "fullscreenElement" | "fullscreenEnabled") =>
    typeof Document === "undefined" ? undefined : Object.getOwnPropertyDescriptor(Document.prototype, name)?.get;

function fullscreenElement(): Element | null {
    const value = getter("fullscreenElement")?.call(document);
    return value instanceof Element ? value : null;
}

export function fullscreenSupported(){
    return typeof document !== "undefined" && getter("fullscreenEnabled")?.call(document) === true;
}

/** Whether `element` (or, with no element, anything at all) is in fullscreen. */
export function isFullscreen(element?: Element | null){
    if (typeof document === "undefined") return false;
    const current = fullscreenElement();
    return element === undefined ? !!current : !!current && !!element && current === element;
}

/** Enters or exits fullscreen for this element. If another element holds it (e.g. an app video), the reader takes over instead of exiting. */
export function toggleFullscreen(element: HTMLElement | null){
    if (!element) return;
    const request = isFullscreen(element) ? Document.prototype.exitFullscreen.call(document) : element.requestFullscreen?.();
    // The browser may refuse (no user gesture, iframe without permission): not an error the app needs to see.
    void request?.catch(() => {});
}

/** Notifies when this element enters or exits fullscreen. */
export function watchFullscreen(onChange: (active: boolean) => void, element?: Element | null): Detach {
    return listenDocument("fullscreenchange", () => onChange(isFullscreen(element ?? undefined)));
}
