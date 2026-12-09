// Tracks the readers mounted on the page and the last one used (touched or focused). With several readers, keyboard input goes to
// the one containing focus or, if focus isn't inside any reader, to the last one used (or the only one there is).
const mounted = new Set<HTMLElement>();
let lastUsed: HTMLElement | null = null;

export function registerReader(root: HTMLElement){
    mounted.add(root);
    const markUsed = () => { lastUsed = root; };
    root.addEventListener("pointerdown", markUsed);
    root.addEventListener("focusin", markUsed);
    return () => {
        mounted.delete(root);
        if (lastUsed === root) lastUsed = null;
        root.removeEventListener("pointerdown", markUsed);
        root.removeEventListener("focusin", markUsed);
    };
}

/** Whether the reader with this root should handle an event that started at `origin`. */
export function readerOwns(root: HTMLElement, origin: EventTarget | null){
    if (origin instanceof Node && root.contains(origin)) return true;
    for (const other of mounted) if (other !== root && origin instanceof Node && other.contains(origin)) return false;
    // Focus on one of the app's own elements (a button, a link, a menu): the key is theirs, not the reader's.
    // A wrapper that contains the reader (a focused <main>, the body) doesn't count as the app's own control.
    if (origin instanceof Element && !origin.contains(root)) return false;
    if (mounted.size <= 1) return true;
    return lastUsed ? lastUsed === root : [...mounted][0] === root;
}
