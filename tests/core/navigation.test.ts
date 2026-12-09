import { counterText, nextPosition, previousPosition, stepForSide, visibleSheets } from "../../src/core/navigation";
import { es } from "../../src/core/i18n";

describe("visibleSheets", () => {
    it("in single-page mode the sheet at the position is visible", () => {
        expect(visibleSheets(3, 10, false)).toEqual({ first: 3, count: 1 });
    });

    it("in double-page mode the cover is shown alone, then pages in pairs", () => {
        expect(visibleSheets(0, 10, true)).toEqual({ first: 0, count: 1 });
        expect(visibleSheets(1, 10, true)).toEqual({ first: 1, count: 2 });
        expect(visibleSheets(2, 10, true)).toEqual({ first: 1, count: 2 });
        expect(visibleSheets(9, 10, true)).toEqual({ first: 9, count: 1 });
        expect(visibleSheets(10, 10, true)).toEqual({ first: 10, count: 1 });
    });
});

describe("page turning", () => {
    it("advances by what is visible and does not go past the end", () => {
        expect(nextPosition(1, 2, 10)).toBe(3);
        expect(nextPosition(9, 1, 10)).toBe(10);
        expect(nextPosition(10, 1, 10)).toBe(10);
    });

    it("goes back one page, or one pair in double-page mode", () => {
        expect(previousPosition(3)).toBe(2);
        expect(previousPosition(0)).toBe(0);
        // Double layout, 6 sheets: 0, (1,2), (3,4), 5. Back from (3,4) lands on the pair (1,2), and from (1,2) on the cover.
        expect(visibleSheets(previousPosition(3), 6, true).first).toBe(1);
        expect(visibleSheets(previousPosition(1), 6, true).first).toBe(0);
    });

    it("going back from the end in double layout shows a lone last sheet (regression)", () => {
        // 4 sheets: 0, (1,2), 3, end. Back from the end must show 3, not (1,2).
        expect(visibleSheets(previousPosition(4), 4, true)).toEqual({ first: 3, count: 1 });
        // 5 sheets: 0, (1,2), (3,4), end. Back from the end shows the last pair.
        expect(visibleSheets(previousPosition(5), 5, true)).toEqual({ first: 3, count: 2 });
    });
});

describe("counterText", () => {
    it("counts pages, pairs, cover and end", () => {
        expect(counterText(es, 2, 1, 10, false)).toBe("3 / 10");
        expect(counterText(es, 3, 2, 10, false)).toBe("4–5 / 10");
        expect(counterText(es, 10, 1, 10, false)).toBe("Fin");
        expect(counterText(es, 0, 1, 10, true)).toBe("Portada");
        expect(counterText(es, 1, 1, 10, true)).toBe("1 / 9");
    });
});

describe("stepForSide", () => {
    it("left to right, the right side is next; in manga, the reverse", () => {
        expect(stepForSide("right", "ltr")).toBe("next");
        expect(stepForSide("left", "ltr")).toBe("previous");
        expect(stepForSide("left", "rtl")).toBe("next");
        expect(stepForSide("right", "rtl")).toBe("previous");
    });
});
