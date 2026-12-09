import { hasOpenDialog } from "../../src/core";
import { attachKeyboard, attachScrollTracker, attachWheelZoom, watchIdle } from "../../src/core/controllers";

const press = (key: string, init: KeyboardEventInit = {}) => window.dispatchEvent(new KeyboardEvent("keydown", { key, ...init }));

describe("attachKeyboard", () => {
    const actions = () => ({ next: vi.fn(), previous: vi.fn(), zoomIn: vi.fn(), zoomOut: vi.fn(), resetZoom: vi.fn(), toggleFullscreen: vi.fn() });

    it("arrows in paged mode without zoom; + − 0 and F", () => {
        const spy = actions();
        const detach = attachKeyboard({ ...spy, context: () => ({ paged: true, zoomed: false }) });
        press("ArrowRight"); press("ArrowLeft"); press("+"); press("-"); press("0"); press("f");
        expect(spy.next).toHaveBeenCalledOnce();
        expect(spy.previous).toHaveBeenCalledOnce();
        expect(spy.zoomIn).toHaveBeenCalledOnce();
        expect(spy.zoomOut).toHaveBeenCalledOnce();
        expect(spy.resetZoom).toHaveBeenCalledOnce();
        expect(spy.toggleFullscreen).toHaveBeenCalledOnce();
        detach();
    });

    it("does nothing when zoomed (arrows), with Ctrl, while typing or with a dialog open", () => {
        const spy = actions();
        const detach = attachKeyboard({ ...spy, context: () => ({ paged: true, zoomed: true }) });
        press("ArrowRight");
        press("+", { ctrlKey: true });
        const input = document.createElement("input");
        document.body.append(input);
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }));
        // A visible modal dialog (jsdom does not compute layout: it is faked to take up space).
        const dialog = document.createElement("div");
        dialog.setAttribute("aria-modal", "true");
        dialog.getClientRects = () => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList;
        document.body.append(dialog);
        press("0");
        expect(spy.next).not.toHaveBeenCalled();
        expect(spy.zoomIn).not.toHaveBeenCalled();
        expect(spy.toggleFullscreen).not.toHaveBeenCalled();
        expect(spy.resetZoom).not.toHaveBeenCalled();
        input.remove(); dialog.remove(); detach();
    });

    it("a hidden or non-modal dialog does not block; a field inside a web component does", () => {
        const spy = actions();
        const detach = attachKeyboard({ ...spy, context: () => ({ paged: true, zoomed: false }) });
        const hidden = document.createElement("div");
        hidden.setAttribute("role", "dialog");
        document.body.append(hidden);
        press("ArrowRight");
        expect(spy.next).toHaveBeenCalledOnce();
        const host = document.createElement("x-search");
        const input = document.createElement("input");
        host.attachShadow({ mode: "open" }).append(input);
        document.body.append(host);
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, composed: true }));
        expect(spy.next).toHaveBeenCalledOnce();
        hidden.remove(); host.remove(); detach();
    });

    it("in manga, ← is next and → is previous", () => {
        const spy = actions();
        const detach = attachKeyboard({ ...spy, context: () => ({ paged: true, zoomed: false, direction: "rtl" }) });
        press("ArrowLeft");
        expect(spy.next).toHaveBeenCalledOnce();
        press("ArrowRight");
        expect(spy.previous).toHaveBeenCalledOnce();
        detach();
    });

    it("stops listening once detached", () => {
        const spy = actions();
        attachKeyboard({ ...spy, context: () => ({ paged: true, zoomed: false }) })();
        press("ArrowRight");
        expect(spy.next).not.toHaveBeenCalled();
    });
});

describe("attachWheelZoom", () => {
    it("accumulates Ctrl + wheel into zoom steps and ignores the plain wheel", () => {
        const element = document.createElement("div");
        const onStep = vi.fn();
        const detach = attachWheelZoom(element, { onStep });
        element.dispatchEvent(new WheelEvent("wheel", { deltaY: -100 }));
        element.dispatchEvent(new WheelEvent("wheel", { deltaY: -30, ctrlKey: true, cancelable: true }));
        element.dispatchEvent(new WheelEvent("wheel", { deltaY: -40, ctrlKey: true, cancelable: true }));
        expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
        detach();
    });
});

describe("watchIdle", () => {
    it("goes idle without activity and wakes up with it", () => {
        vi.useFakeTimers();
        const onChange = vi.fn();
        const detach = watchIdle(1000, onChange);
        vi.advanceTimersByTime(1100);
        expect(onChange).toHaveBeenLastCalledWith(false);
        window.dispatchEvent(new Event("pointermove"));
        expect(onChange).toHaveBeenLastCalledWith(true);
        detach();
        vi.useRealTimers();
    });
});

describe("hasOpenDialog", () => {
    it("finds a visible modal even after a hidden one", () => {
        const hidden = document.createElement("div");
        hidden.setAttribute("aria-modal", "true");
        const visible = document.createElement("div");
        visible.setAttribute("aria-modal", "true");
        visible.getClientRects = () => [new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList;
        document.body.append(hidden, visible);
        expect(hasOpenDialog()).toBe(true);
        hidden.remove(); visible.remove();
        expect(hasOpenDialog()).toBe(false);
    });
});

describe("attachScrollTracker", () => {
    it("measures progress on the sheets, not the whole document (content below the reader doesn't count)", () => {
        // The reader's sheets are 2000px tall and scrolled so their bottom meets the bottom of a 1000px viewport;
        // the document continues below (comments, footer).
        const root = document.createElement("div");
        root.getBoundingClientRect = () => ({ top: -1000, height: 2000, bottom: 1000 } as DOMRect);
        Object.defineProperty(window, "innerHeight", { configurable: true, value: 1000 });
        const onProgress = vi.fn();
        const detach = attachScrollTracker({ root, onProgress, onPage: () => {}, onBarsHidden: () => {} });
        expect(onProgress).toHaveBeenLastCalledWith(1);
        detach();
    });
});
