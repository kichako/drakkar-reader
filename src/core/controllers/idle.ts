import type { Detach } from "../shared/dom";

const ACTIVITY = ["pointermove", "pointerdown", "keydown", "touchstart", "wheel"] as const;

/**
 * Reports whether there was any activity (mouse, touch, keyboard, wheel) in the last `timeoutMs`, so controls that get in the way of
 * reading can fade out. Controls in use are kept visible separately (see the `holds` counter in the UI state).
 */
export function watchIdle(timeoutMs: number, onChange: (active: boolean) => void){
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const set = (value: boolean) => { if (value !== active) { active = value; onChange(value); } };
    const arm = () => {
        clearTimeout(timer);
        timer = setTimeout(() => set(false), timeoutMs);
    };
    const wake = () => { set(true); arm(); };

    arm();
    for (const name of ACTIVITY) window.addEventListener(name, wake, { passive: true });

    const detach: Detach = () => {
        clearTimeout(timer);
        for (const name of ACTIVITY) window.removeEventListener(name, wake);
    };
    return detach;
}
