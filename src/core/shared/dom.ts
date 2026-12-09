// Document access goes through its prototype: a page element with `name="querySelector"` (or another `document` property name)
// can shadow that property on the `document` object, but not on `Document.prototype`.
const DocumentApi = typeof Document === "undefined" ? undefined : Document.prototype;

/** `document.querySelector`, safe against elements whose `name` shadows the property. */
export function queryDocument(selector: string){
    return DocumentApi ? (DocumentApi.querySelector.call(document, selector) as Element | null) : null;
}

/** `document.addEventListener` / `removeEventListener`, with the same protection. Returns the detach function. */
export function listenDocument<K extends keyof DocumentEventMap>(type: K, listener: (event: DocumentEventMap[K]) => void, options?: boolean | AddEventListenerOptions): Detach {
    DocumentApi!.addEventListener.call(document, type, listener as EventListener, options);
    return () => DocumentApi!.removeEventListener.call(document, type, listener as EventListener, options);
}

/** The actual element where the event started (inside a web component, `event.target` is the component, not the field). */
export function eventOrigin(event: Event): EventTarget | null {
    return event.composedPath?.()[0] ?? event.target;
}

/** Whether focus is on something editable (keys there belong to the field, not the reader). */
export function isTypingTarget(target: EventTarget | null){
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return true;
    const role = target.getAttribute("role");
    return role === "textbox" || role === "combobox" || role === "searchbox";
}

/**
 * Whether a visible modal dialog is open on the page (reader shortcuts must not act behind it). Dialogs hidden with CSS or
 * non-modal ones don't count: the page may have dialogs mounted but closed.
 */
export function hasOpenDialog(){
    if (!DocumentApi) return false;
    const candidates = DocumentApi.querySelectorAll.call(document, "dialog:modal, [aria-modal=true]") as NodeListOf<Element>;
    return [...candidates].some(element => element.getClientRects().length > 0);
}

/** Every controller returns a function to detach itself. */
export type Detach = () => void;
