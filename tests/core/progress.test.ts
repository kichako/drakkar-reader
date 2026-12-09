import { FINISHED, pagedProgress, positionFromProgress, scrollProgress, shouldResume, STARTED } from "../../src/core/progress";

describe("progress", () => {
    it("in paged mode, the end counts as one more sheet", () => {
        expect(pagedProgress(0, 1, 9)).toBe(0.1);
        expect(pagedProgress(9, 1, 9)).toBe(1);
        expect(pagedProgress(0, 1, 0)).toBe(0);
    });

    it("in scroll mode, by scroll position and rounded", () => {
        expect(scrollProgress(333, 1000)).toBe(0.33);
        expect(scrollProgress(5000, 1000)).toBe(1);
        expect(scrollProgress(10, 0)).toBe(0);
    });

    it("only started, unfinished episodes are resumed", () => {
        expect(shouldResume(STARTED - 0.01)).toBe(false);
        expect(shouldResume(0.5)).toBe(true);
        expect(shouldResume(FINISHED)).toBe(false);
        expect(shouldResume(undefined)).toBe(false);
    });

    it("saved progress returns to the same sheet", () => {
        const total = 9;
        for (let sheet = 0; sheet < total; sheet++) expect(positionFromProgress(pagedProgress(sheet, 1, total), total)).toBe(sheet);
    });
});
