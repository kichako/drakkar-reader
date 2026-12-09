import { useEffect, useId, useRef } from "react";
import { eventOrigin, listenDocument } from "../../core";
import { useReaderContext } from "../context/reader-context";
import { useReaderActions, useReaderState, useReaderUi, useReaderView } from "../hooks/use-reader";
import { OptionGroup } from "./option-group";
import { Shortcuts } from "./shortcuts";

/**
 * Reading settings: mode, pages per spread (paged mode only, when it fits), background, quality and the shortcut list. A panel next to its button; closes on Esc or
 * on a tap outside (inside the reader, that tap doesn't turn the page; outside, in the app, the tap proceeds as usual).
 */
export function Settings({ className = "", shortcuts = true }: { className?: string; /** The shortcut list at the bottom of the panel. */ shortcuts?: boolean }){
    const { runtime, labels, icons, themeChoice, root } = useReaderContext();
    const open = useReaderUi(state => state.settingsOpen);
    const view = useReaderView();
    const { layout, quality, theme, wide } = useReaderState(state => state);
    const actions = useReaderActions();
    const panelId = useId();
    const wrapper = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const setOpen = (settingsOpen: boolean) => runtime.ui.set({ settingsOpen });

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            button.current?.focus();
        };
        // A tap outside closes the panel. If it lands inside the reader (for example, on a page-turn zone), the tap and its click are
        // also swallowed so it only closes. Outside the reader is the app's UI: close and leave everything else alone.
        const inside = (element: Element | null | undefined, event: Event) => {
            const origin = eventOrigin(event);
            return !!element && origin instanceof Node && element.contains(origin);
        };
        const onOutside = (event: PointerEvent) => {
            if (inside(wrapper.current, event)) return;
            setOpen(false);
            if (!inside(root.current, event)) return;
            event.preventDefault();
            event.stopPropagation();
            // Only the click that follows inside the reader is swallowed; a click elsewhere belongs to the app.
            const detachClick = listenDocument("click", click => {
                detachClick();
                if (!inside(root.current, click)) return;
                click.preventDefault();
                click.stopPropagation();
            }, true);
            // If the click never arrives (the tap turned into a scroll), don't keep waiting for the next one.
            setTimeout(detachClick, 500);
        };
        const detachKey = listenDocument("keydown", onKey);
        const detachOutside = listenDocument("pointerdown", onOutside, true);
        wrapper.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
        return () => {
            detachKey();
            detachOutside();
        };
    }, [open]);

    return (
        <div ref={ wrapper } className={ `dr-settings ${ className }` }>
            <button ref={ button } type="button" aria-label={ labels.settings } aria-expanded={ open } aria-controls={ panelId } onClick={ () => setOpen(!open) } className="dr-icon-button">
                { icons.settings }
            </button>
            { open && (
                <div id={ panelId } role="dialog" aria-label={ labels.settings } className="dr-settings-panel">
                    <button type="button" onClick={ () => { setOpen(false); button.current?.focus(); } } aria-label={ labels.close } className="dr-icon-button dr-settings-close">{ icons.close }</button>
                    { view.canChangeMode && (
                        <OptionGroup legend={ labels.mode } value={ view.mode } onChange={ actions.setMode } options={ [{ value: "scroll", label: labels.modeScroll }, { value: "paged", label: labels.modePaged }] } />
                    ) }
                    { view.paged && wide && (
                        <OptionGroup legend={ labels.layout } value={ layout } onChange={ actions.setLayout } options={ [{ value: "single", label: labels.layoutSingle }, { value: "double", label: labels.layoutDouble }] } />
                    ) }
                    { themeChoice && (
                        <OptionGroup legend={ labels.theme } value={ theme } onChange={ actions.setTheme } options={ [{ value: "light", label: labels.themeLight }, { value: "dark", label: labels.themeDark }] } />
                    ) }
                    <OptionGroup legend={ labels.quality } value={ quality } onChange={ actions.setQuality } options={ [{ value: "original", label: labels.qualityOriginal }, { value: "high", label: labels.qualityHigh }, { value: "low", label: labels.qualityLow }] } />
                    { shortcuts && <Shortcuts /> }
                </div>
            ) }
        </div>
    );
}
