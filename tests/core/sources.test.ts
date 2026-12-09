import { effectiveQuality, pageSource } from "../../src/core/sources/pick-source";
import { missingSheets, toRanges } from "../../src/core/sources/missing";

const page = (url: string) => ({ original: url, high: url, low: url });

describe("sources", () => {
    it("requests the original at high zoom, except in data saver mode", () => {
        expect(effectiveQuality("high", 2)).toBe("original");
        expect(effectiveQuality("low", 3)).toBe("low");
        expect(effectiveQuality("high", 1.5)).toBe("high");
    });

    it("the URL goes through safeUrl", () => {
        expect(pageSource(page("javascript:alert(1)"), "high")).toBe("");
        expect(pageSource(page("/a.webp"), "high")).toBe("/a.webp");
        expect(pageSource(undefined, "high")).toBe("");
    });

    it("finds sheets without a URL and groups them into chunks", () => {
        const pages = [page("/1"), page(""), page(""), page("/4"), page("")];
        expect(missingSheets(pages, 0, 10, ["high"])).toEqual([1, 2, 4]);
        expect(toRanges([1, 2, 4], 8)).toEqual([[1, 2], [4, 4]]);
        expect(toRanges([0, 1, 2, 3, 4], 2)).toEqual([[0, 1], [2, 3], [4, 4]]);
    });
});
