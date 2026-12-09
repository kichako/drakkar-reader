import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReaderRuntime } from "../../src/core";
import { ComicReader, Reader, es } from "../../src/react";
import { useReaderContext } from "../../src/react/context/reader-context";

// Regression tests: each one reproduces a previously found bug and checks its fix.
const page = (url: string) => ({ original: url, high: url, low: url, width: 800, height: 1200 });
const empty = () => ({ original: "", high: "", low: "" });
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(() => resolve(undefined))));

describe("regressions", () => {
    it("resuming works inside StrictMode", async () => {
        const onResume = vi.fn();
        const pages = Array.from({ length: 10 }, (_, index) => page(`/${ index }.webp`));
        render(<StrictMode><ComicReader pages={ pages } locale={ es } preferences={{ mode: "paged" }} initialProgress={ 0.5 } onResume={ onResume } /></StrictMode>);
        await frame();
        expect(onResume).toHaveBeenCalledOnce();
        expect(screen.getAllByText("6 / 10")[0]).toBeTruthy();
    });

    it("on episode change uses the new loadPages and does not show the previous sheets", async () => {
        const first = vi.fn(async ({ from, to }: { from: number; to: number }) => Array.from({ length: to - from + 1 }, (_, offset) => ({ high: `/ep1/${ from + offset }.webp` })));
        const second = vi.fn(async ({ from, to }: { from: number; to: number }) => Array.from({ length: to - from + 1 }, (_, offset) => ({ high: `/ep2/${ from + offset }.webp` })));
        const pages = [empty(), empty()];
        const { rerender } = render(<ComicReader episodeKey="ep1" pages={ pages } loadPages={ first } />);
        await waitFor(() => expect(screen.getAllByRole("img", { name: /Page/ })[0]?.getAttribute("src")).toBe("/ep1/0.webp"));
        rerender(<ComicReader episodeKey="ep2" pages={ [empty(), empty()] } loadPages={ second } />);
        await waitFor(() => expect(second).toHaveBeenCalled());
        await waitFor(() => expect(screen.getAllByRole("img", { name: /Page/ })[0]?.getAttribute("src")).toBe("/ep2/0.webp"));
        expect(screen.queryAllByRole("img").some(image => image.getAttribute("src")?.startsWith("/ep1/"))).toBe(false);
    });

    it("with settings open, tapping the page only closes them (no page turn) and taps elsewhere in the app pass through", () => {
        const pages = [page("/1"), page("/2"), page("/3")];
        const host = vi.fn();
        render(<><button type="button" onPointerDown={ host }>App</button><ComicReader pages={ pages } locale={ es } preferences={{ mode: "paged" }} /></>);
        const openSettings = () => fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));

        openSettings();
        const zone = document.querySelector<HTMLElement>('.dr-tap-zone[data-step="next"]')!;
        fireEvent.pointerDown(zone);
        fireEvent.click(zone);
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(screen.getAllByText("1 / 3")[0]).toBeTruthy();

        openSettings();
        fireEvent.pointerDown(screen.getByRole("button", { name: "App" }));
        expect(host).toHaveBeenCalledOnce();
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("respects allowedModes changed after the first render", () => {
        const pages = [page("/1"), page("/2")];
        const { rerender } = render(<ComicReader pages={ pages } locale={ es } />);
        rerender(<ComicReader pages={ pages } locale={ es } allowedModes={ ["scroll"] } />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        expect(screen.queryByRole("radio", { name: "Paginado" })).toBeNull();
    });

    it("uses the latest onPreferencesChange", () => {
        const first = vi.fn();
        const second = vi.fn();
        const pages = [page("/1")];
        const { rerender } = render(<ComicReader pages={ pages } locale={ es } onPreferencesChange={ first } />);
        rerender(<ComicReader pages={ pages } locale={ es } onPreferencesChange={ second } />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        fireEvent.click(screen.getByRole("radio", { name: "Paginado" }));
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
    });
});

describe("accessibility", () => {
    it("floating controls do not hide while focused", async () => {
        vi.useFakeTimers();
        const pages = [{ original: "/1", high: "/1", low: "/1" }, { original: "/2", high: "/2", low: "/2" }];
        const { container } = render(<ComicReader pages={ pages } locale={ es } preferences={{ mode: "paged" }} />);
        const floating = container.querySelector<HTMLElement>(".dr-floating")!;
        const next = floating.querySelector<HTMLButtonElement>('button[aria-label="Página siguiente"]')!;
        act(() => { next.focus(); });
        act(() => { vi.advanceTimersByTime(5000); });
        expect(floating.hasAttribute("inert")).toBe(false);
        act(() => { next.blur(); });
        act(() => { vi.advanceTimersByTime(5000); window.dispatchEvent(new Event("pointermove")); vi.advanceTimersByTime(5000); });
        expect(floating.hasAttribute("inert")).toBe(true);
        vi.useRealTimers();
    });

    it("the bar has its own accessible name", () => {
        render(<ComicReader pages={ [{ original: "/1", high: "/1", low: "/1" }] } locale={ es } />);
        expect(screen.getByRole("navigation", { name: "Lector" })).toBeTruthy();
    });
});

describe("integration", () => {
    it("accepts the locale by key (useful from a Server Component)", () => {
        render(<ComicReader pages={ [{ original: "/1", high: "/1", low: "/1" }] } locale="es" />);
        expect(screen.getByRole("button", { name: "Ajustes de lectura" })).toBeTruthy();
    });

    it("reports the last pending progress when the reader closes", async () => {
        const onProgress = vi.fn();
        const pages = Array.from({ length: 10 }, (_, index) => ({ original: `/${ index }`, high: `/${ index }`, low: `/${ index }` }));
        const { unmount } = render(<ComicReader pages={ pages } locale="es" preferences={{ mode: "paged" }} onProgress={ onProgress } />);
        fireEvent.click(screen.getAllByRole("button", { name: "Página siguiente" }).at(-1)!);
        unmount();
        expect(onProgress).toHaveBeenCalledOnce();
        expect(onProgress.mock.calls[0]![0]).toBeCloseTo(2 / 11, 2);
    });

    it("with a cover, the image and the error notice use the same numbering as the counter", () => {
        const pages = [{ original: "/0", high: "/0", low: "/0", isCover: true }, { original: "/1", high: "/1", low: "/1" }];
        render(<ComicReader pages={ pages } locale="es" />);
        expect(screen.getByRole("img", { name: "Portada" })).toBeTruthy();
        expect(screen.getByRole("img", { name: "Página 1" })).toBeTruthy();
    });

    it("images do not send the reader's full URL to other sites", () => {
        render(<ComicReader pages={ [{ original: "/1", high: "/1", low: "/1" }] } locale="es" />);
        expect(screen.getByRole("img", { name: "Página 1" }).getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
    });
});

describe("switching modes", () => {
    it("opens in paged mode the sheet that was being read in scroll mode", () => {
        const pages = Array.from({ length: 6 }, (_, index) => page(`/${ index }`));
        let runtime!: ReaderRuntime;
        const Probe = () => { runtime = useReaderContext().runtime; return null; };
        render(<Reader.Root pages={ pages } locale="es"><Reader.Pages /><Reader.Counter /><Reader.Settings /><Probe /></Reader.Root>);
        // jsdom has no layout, so the sheet under the middle of the screen is set the way the scroll tracker would.
        act(() => runtime.ui.set({ scrollPage: 3 }));
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        fireEvent.click(screen.getByRole("radio", { name: "Paginado" }));
        expect(screen.getAllByText("4 / 6")[0]).toBeTruthy();
    });

    it("Tab brings the hidden bar back so its controls can be reached", () => {
        render(<ComicReader pages={ [page("/1"), page("/2")] } locale="es" />);
        const bar = screen.getByRole("navigation", { name: "Lector" });
        fireEvent.click(document.querySelector(".dr-scroll")!);
        expect(bar.hasAttribute("inert")).toBe(true);
        fireEvent.keyDown(document.querySelector(".dr-scroll")!, { key: "Tab" });
        expect(bar.hasAttribute("inert")).toBe(false);
    });
});

describe("host page", () => {
    it("a tap inside the reader that never becomes a click doesn't swallow the app's next click", () => {
        const host = vi.fn();
        render(<><button type="button" onClick={ host }>App</button><ComicReader pages={ [page("/1"), page("/2")] } locale="es" preferences={{ mode: "paged" }} /></>);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        fireEvent.pointerDown(document.querySelector('.dr-tap-zone[data-step="next"]')!);
        fireEvent.click(screen.getByRole("button", { name: "App" }));
        expect(host).toHaveBeenCalledOnce();
    });

    it("keys pressed on the app's own controls are left to them", () => {
        render(<><button type="button">App</button><ComicReader pages={ [page("/1"), page("/2")] } locale="es" preferences={{ mode: "paged" }} /></>);
        fireEvent.keyDown(screen.getByRole("button", { name: "App" }), { key: "ArrowRight" });
        expect(screen.getAllByText("1 / 2")[0]).toBeTruthy();
        fireEvent.keyDown(document.body, { key: "ArrowRight" });
        expect(screen.getAllByText("2 / 2")[0]).toBeTruthy();
    });

    it("an image that keeps failing calls onExpired at most twice a minute", async () => {
        const onExpired = vi.fn();
        render(<ComicReader pages={ [page("/broken.webp")] } locale="es" onExpired={ onExpired } />);
        const image = () => screen.getByRole("img", { name: "Página 1" });
        for (let attempt = 0; attempt < 5; attempt++) {
            await act(async () => { image().dispatchEvent(new Event("error")); });
            const retry = screen.queryByRole("button", { name: /Reintentar/ });
            if (retry) fireEvent.click(retry);
        }
        expect(onExpired.mock.calls.length).toBeLessThanOrEqual(2);
    });
});
