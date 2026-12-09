import { fitSheets, MAX_ZOOM, normalizeZoom, zoomIn, zoomOut } from "../../src/core/zoom";

describe("zoom", () => {
    it("steps up and down within the limits", () => {
        expect(zoomIn(1)).toBe(1.5);
        expect(zoomIn(1.7)).toBe(2);
        expect(zoomIn(4)).toBe(MAX_ZOOM);
        expect(zoomOut(2)).toBe(1.5);
        expect(zoomOut(1)).toBe(1);
    });

    it("normalizes free pinch zoom", () => {
        expect(normalizeZoom(1.02)).toBe(1);
        expect(normalizeZoom(2.345)).toBe(2.35);
        expect(normalizeZoom(9)).toBe(4);
        expect(normalizeZoom(Number.NaN)).toBe(1);
    });
});

describe("fitSheets", () => {
    const page = { original: "", high: "", low: "", width: 800, height: 1200 };

    it("fits a page to the height when the area is wide", () => {
        const fit = fitSheets({ width: 2000, height: 900 }, [page]);
        expect(fit.height).toBe(900);
        expect(fit.widths[0]).toBe(600);
    });

    it("two pages share the width and scale with zoom", () => {
        const fit = fitSheets({ width: 800, height: 1000 }, [page, page], 2);
        expect(fit.height).toBe(1200);
        expect(fit.widths).toEqual([800, 800]);
    });

    it("there is no size until the area is measured", () => {
        expect(fitSheets({ width: 0, height: 0 }, [page]).height).toBe(0);
    });
});
