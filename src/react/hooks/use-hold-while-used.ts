import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { useReaderContext } from "../context/reader-context";

/**
 * Marks a control as "in use" while the pointer is over it or keyboard focus is inside, so it doesn't hide (or become `inert`,
 * which would drop focus) while someone is using it. Returns the handlers and ref for the element and whether it's in use.
 */
export function useHoldWhileUsed<Element extends HTMLElement>(){
    const { runtime } = useReaderContext();
    const element = useRef<Element>(null);
    const [pointer, setPointer] = useState(false);
    const [focus, setFocus] = useState(false);
    const inUse = pointer || focus;

    // One hold while in use, released when it stops being used or the control unmounts (also when React hides and shows it again).
    useEffect(() => {
        if (!inUse) return;
        runtime.ui.set(state => ({ holds: state.holds + 1 }));
        return () => runtime.ui.set(state => ({ holds: Math.max(0, state.holds - 1) }));
    }, [runtime, inUse]);

    // A focused element that disappears (a panel closing, a button unmounting) doesn't fire `blur`: check after every render.
    useLayoutEffect(() => {
        if (focus && !element.current?.contains(document.activeElement)) setFocus(false);
    });

    return {
        inUse,
        ref: element,
        handlers: {
            onPointerEnter: () => setPointer(true),
            onPointerLeave: () => setPointer(false),
            onFocus: () => setFocus(true),
            onBlur: (event: FocusEvent<HTMLElement>) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocus(false); },
        },
    };
}
