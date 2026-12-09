import { Activity, StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createReader, type ReaderRuntime } from "../../src/core";
import { ComicReader, Reader, es } from "../../src/react";
import { useReaderContext } from "../../src/react/context/reader-context";

const page = (url: string) => ({ original: url, high: url, low: url, width: 800, height: 1200 });
const pagesOf = (n: number, prefix = "/p") => Array.from({ length: n }, (_, i) => page(`${ prefix }${ i }.webp`));
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(() => resolve(undefined))));
const sleep = (ms: number) => act(() => new Promise(resolve => setTimeout(resolve, ms)));

let captured: ReaderRuntime | null = null;
function Grab(){ captured = useReaderContext().runtime; return null; }

// Regression tests for bugs found in review: each test describes the correct behavior.
describe("reader behavior", () => {
    it("double layout: going back from the end shows a lone last sheet", () => {
        const reader = createReader({ total: 4, preferences: { mode: "paged", layout: "double" } });
        reader.actions.setWide(true);
        const seen: string[] = [];
        const snap = () => { const v = reader.view(); seen.push(`${ v.first }x${ v.count }`); };
        snap(); reader.actions.next(); snap(); reader.actions.next(); snap(); reader.actions.next(); snap();
        // forward: 0x1, 1x2, 3x1, 4x1(end)
        expect(seen).toEqual(["0x1", "1x2", "3x1", "4x1"]);
        reader.actions.previous();
        expect(`${ reader.view().first }x${ reader.view().count }`).toBe("3x1");
    });

    it("paged mode: opening a short episode is not reported as progress", async () => {
        const onProgress = vi.fn();
        const { unmount } = render(<ComicReader pages={ pagesOf(10) } preferences={{ mode: "paged" }} onProgress={ onProgress } />);
        await sleep(800);
        unmount();
        expect(onProgress).not.toHaveBeenCalled();
    });

    it("paged mode: a saved value that lands on the first sheet does not resume", async () => {
        const onResume = vi.fn();
        render(<ComicReader pages={ pagesOf(10) } preferences={{ mode: "paged" }} initialProgress={ 1 / 11 } onResume={ onResume } />);
        await frame();
        expect(onResume).not.toHaveBeenCalled();
    });

    it("switching episodes flushes the last progress to the episode it belongs to", async () => {
        const ep1 = vi.fn();
        const ep2 = vi.fn();
        let rt: ReaderRuntime | null = null;
        function G(){ rt = useReaderContext().runtime; return null; }
        const Wrap = ({ ep }: { ep: 1 | 2 }) => (
            <Reader.Root episodeKey={ String(ep) } pages={ ep === 1 ? pagesOf(10, "/a") : pagesOf(40, "/b") } preferences={{ mode: "paged" }} onProgress={ ep === 1 ? ep1 : ep2 }>
                <G />
            </Reader.Root>
        );
        const { rerender, unmount } = render(<Wrap ep={ 1 } />);
        await sleep(800);
        ep1.mockClear();
        act(() => rt!.reader.actions.goTo(10)); // the end: progress 1
        await sleep(100);
        rerender(<Wrap ep={ 2 } />);           // user taps "next episode" quickly
        await sleep(800);
        const ep1Calls = ep1.mock.calls.map(c => c[0]);
        unmount();
        const ep2Calls = ep2.mock.calls.map(c => c[0]);
        expect({ ep1Calls, ep2Calls }).toEqual({ ep1Calls: [1], ep2Calls: [] });
    });

    it("closing the settings with an outside tap releases the bar so it can hide again", async () => {
        render(
            <>
                <button type="button">App</button>
                <Reader.Root pages={ pagesOf(3) } locale={ es }>
                    <Grab />
                    <Reader.Pages />
                    <Reader.Bar><Reader.Settings /></Reader.Bar>
                </Reader.Root>
            </>,
        );
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        expect(document.activeElement?.tagName).toBe("INPUT");
        expect(captured!.ui.get().holds).toBe(1);
        fireEvent.pointerDown(screen.getByRole("button", { name: "App" }));
        screen.getByRole("button", { name: "App" }).focus();
        expect(screen.queryByRole("dialog")).toBeNull();
        // scroll down hides the bars
        act(() => captured!.ui.set({ barsHidden: true }));
        const nav = document.querySelector("nav.dr-bar")!;
        expect({ holds: captured!.ui.get().holds, hidden: nav.hasAttribute("data-hidden") }).toEqual({ holds: 0, hidden: true });
    });

    it("onExpired fires under StrictMode", async () => {
        const onExpired = vi.fn();
        render(<StrictMode><ComicReader pages={ pagesOf(2) } onExpired={ onExpired } /></StrictMode>);
        const img = screen.getAllByRole("img", { name: /Page 1/ })[0]!;
        fireEvent.error(img);
        await sleep(10);
        expect(screen.getAllByText(/could not be loaded/).length).toBeGreaterThan(0);
        expect(onExpired).toHaveBeenCalled();
    });

    it("the progress bar only fills from the right in paged mode", () => {
        render(<ComicReader pages={ pagesOf(3) } direction="rtl" />);
        expect(document.querySelector("progress")!.getAttribute("dir")).toBeNull();
    });

    it("the system theme is not reported as a chosen preference", () => {
        const original = window.matchMedia;
        window.matchMedia = ((q: string) => ({ matches: q.includes("dark"), media: q, addEventListener(){}, removeEventListener(){} })) as unknown as typeof window.matchMedia;
        try {
            const onPreferencesChange = vi.fn();
            render(<ComicReader pages={ pagesOf(2) } locale={ es } onPreferencesChange={ onPreferencesChange } />);
            fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
            fireEvent.click(screen.getByRole("radio", { name: "Ahorro de datos" }));
            expect(onPreferencesChange.mock.calls[0]![0].theme).toBeUndefined();
        } finally { window.matchMedia = original; }
    });

    it("a new episode in scroll mode scrolls the container back to the top", () => {
        const scroller = { current: null as HTMLDivElement | null };
        const calls: unknown[] = [];
        const App = ({ ep }: { ep: string }) => (
            <div ref={ node => { scroller.current = node; if (node) node.scrollTo = ((o: unknown) => calls.push(o)) as typeof node.scrollTo; } }>
                <ComicReader episodeKey={ ep } pages={ pagesOf(5, `/${ ep }/`) } scroller={ scroller } />
            </div>
        );
        const spyWin = vi.spyOn(window, "scrollTo");
        const { rerender } = render(<App ep="1" />);
        rerender(<App ep="2" />);
        expect(calls.length + spyWin.mock.calls.length).toBeGreaterThan(0);
    });

    it("the in-use counter stays balanced when <Activity> hides and shows the bar", async () => {
        let rt: ReaderRuntime | null = null;
        function G(){ rt = useReaderContext().runtime; return null; }
        const App = ({ mode }: { mode: "visible" | "hidden" }) => (
            <Reader.Root pages={ pagesOf(2) }>
                <G />
                <Activity mode={ mode }><Reader.Bar><button type="button">x</button></Reader.Bar></Activity>
            </Reader.Root>
        );
        const { rerender } = render(<App mode="visible" />);
        fireEvent.pointerEnter(document.querySelector("nav")!);
        expect(rt!.ui.get().holds).toBe(1);
        rerender(<App mode="hidden" />);
        rerender(<App mode="visible" />);
        fireEvent.pointerLeave(document.querySelector("nav")!);
        expect(rt!.ui.get().holds).toBe(0);
    });

    it("a reader with keyboard={false} never takes the keys from another reader", () => {
        let a: ReaderRuntime | null = null;
        let b: ReaderRuntime | null = null;
        function GA(){ a = useReaderContext().runtime; return null; }
        function GB(){ b = useReaderContext().runtime; return null; }
        render(<>
            <Reader.Root pages={ pagesOf(5) } preferences={{ mode: "paged" }}><GB /><Reader.Pages /></Reader.Root>
            <Reader.Root pages={ pagesOf(5) } preferences={{ mode: "paged" }} keyboard={ false }><GA /><Reader.Pages /></Reader.Root>
        </>);
        const roots = document.querySelectorAll<HTMLElement>("[data-reader]");
        fireEvent.pointerDown(roots[1]!);
        fireEvent.keyDown(window, { key: "ArrowRight" });
        expect(b!.reader.store.get().position).toBe(1);
        void a;
    });

});
