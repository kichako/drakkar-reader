import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ComicReader, es, Reader } from "../../src/react";

const page = (url: string) => ({ original: url, high: url, low: url, width: 800, height: 1200 });
const pages = [page("/1.webp"), page("/2.webp"), page("/3.webp")];

describe("<ComicReader>", () => {
    it("in paged mode turns pages and reaches the end", () => {
        render(<ComicReader pages={ pages } locale={ es } preferences={{ mode: "paged" }} end={ <p>Fin del número</p> } />);
        const next = () => fireEvent.click(screen.getAllByRole("button", { name: "Página siguiente" }).at(-1)!);
        expect(screen.getAllByText("1 / 3")[0]).toBeTruthy();
        next();
        expect(screen.getAllByText("2 / 3")[0]).toBeTruthy();
        next(); next();
        expect(screen.getByText("Fin del número")).toBeTruthy();
    });

    it("in scroll mode renders every sheet with its alt text", () => {
        render(<ComicReader pages={ pages } locale={ es } />);
        expect(screen.getAllByRole("img", { name: /Página \d/ })).toHaveLength(3);
    });

    it("settings change the mode and report the preference", () => {
        const onPreferencesChange = vi.fn();
        render(<ComicReader pages={ pages } locale={ es } onPreferencesChange={ onPreferencesChange } />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        fireEvent.click(screen.getByRole("radio", { name: "Paginado" }));
        expect(onPreferencesChange).toHaveBeenCalledWith({ mode: "paged", layout: "single", quality: "high" });
    });

    it("the dark background is chosen in settings and applied on the root", () => {
        const { container } = render(<ComicReader pages={ pages } locale={ es } />);
        expect(container.querySelector(".dr-reader")?.getAttribute("data-theme")).toBe("light");
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        fireEvent.click(screen.getByRole("radio", { name: "Oscuro" }));
        expect(container.querySelector(".dr-reader")?.getAttribute("data-theme")).toBe("dark");
    });

    it("with a fixed background, no choice is offered", () => {
        const { container } = render(<ComicReader pages={ pages } locale={ es } themeChoice={ false } preferences={{ theme: "dark" }} />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        expect(screen.queryByRole("radio", { name: "Oscuro" })).toBeNull();
        expect(container.querySelector(".dr-reader")?.getAttribute("data-theme")).toBe("dark");
    });

    it("in manga, the left half and the ← key go to the next page", () => {
        const { container } = render(<ComicReader pages={ pages } locale={ es } preferences={{ mode: "paged" }} direction="rtl" />);
        expect(container.querySelector(".dr-reader")?.getAttribute("data-direction")).toBe("rtl");
        fireEvent.click(container.querySelector('.dr-tap-zone[data-side="left"]')!);
        expect(screen.getAllByText("2 / 3")[0]).toBeTruthy();
        fireEvent.keyDown(window, { key: "ArrowLeft" });
        expect(screen.getAllByText("3 / 3")[0]).toBeTruthy();
        fireEvent.keyDown(window, { key: "ArrowRight" });
        expect(screen.getAllByText("2 / 3")[0]).toBeTruthy();
    });

    it("settings list the shortcuts unless the keyboard is disabled", () => {
        const { unmount } = render(<ComicReader pages={ pages } locale={ es } preferences={{ mode: "paged" }} />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        expect(screen.getByText("Cambiar de página")).toBeTruthy();
        expect(screen.getByText("Zoom")).toBeTruthy();
        unmount();
        render(<ComicReader pages={ pages } locale={ es } keyboard={ false } />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        expect(screen.queryByText("Atajos")).toBeNull();
    });

    it("does not offer the mode when it cannot be changed", () => {
        render(<ComicReader pages={ pages } locale={ es } allowedModes={ ["scroll"] } />);
        fireEvent.click(screen.getByRole("button", { name: "Ajustes de lectura" }));
        expect(screen.queryByRole("radio", { name: "Paginado" })).toBeNull();
    });

    it("labels can be overridden without affecting the rest", () => {
        render(<ComicReader pages={ pages } locale={ es } labels={{ settings: "Opciones" }} />);
        expect(screen.getByRole("button", { name: "Opciones" })).toBeTruthy();
    });

    it("requests missing URLs in chunks", async () => {
        const loadPages = vi.fn(async ({ from, to }: { from: number; to: number }) => Array.from({ length: to - from + 1 }, (_, offset) => ({ high: `/signed/${ from + offset }.webp` })));
        const empty = Array.from({ length: 4 }, () => ({ original: "", high: "", low: "" }));
        // In StrictMode React mounts, unmounts and remounts: the loader must keep working.
        render(<StrictMode><ComicReader pages={ empty } loadPages={ loadPages } /></StrictMode>);
        await waitFor(() => expect(loadPages).toHaveBeenCalled());
        await waitFor(() => expect(screen.getAllByRole("img", { name: /Page/ }).length).toBeGreaterThan(0));
        expect(screen.getAllByRole("img", { name: /Page/ })[0]?.getAttribute("src")).toBe("/signed/0.webp");
    });

    it("resumes a partially read episode and reports it", async () => {
        const onResume = vi.fn();
        render(<ComicReader pages={ pages } preferences={{ mode: "paged" }} initialProgress={ 0.5 } onResume={ onResume } />);
        await act(() => new Promise(resolve => requestAnimationFrame(() => resolve(undefined))));
        expect(onResume).toHaveBeenCalledWith(expect.objectContaining({ progress: 0.5 }));
        expect(screen.getAllByText("2 / 3")[0]).toBeTruthy();
    });
});

describe("standalone parts", () => {
    it("can be arranged freely and unsafe links are not linked", () => {
        render(
            <Reader.Root pages={ pages } locale={ es }>
                <Reader.Counter />
                <Reader.Link href="/series/x">Back</Reader.Link>
                <Reader.Link href="javascript:alert(1)">Bad</Reader.Link>
            </Reader.Root>,
        );
        expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/series/x");
        expect(screen.queryByRole("link", { name: "Bad" })).toBeNull();
    });

    it("throws a clear error outside <Reader.Root>", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => render(<Reader.Counter />)).toThrow("Reader.Root");
    });
});
