import { barsHiddenAfterScroll, pinchZoom, swipeSide } from "../../src/core/gestures";

describe("gestures", () => {
    it("a long horizontal swipe reveals a side", () => {
        expect(swipeSide(-80, 10)).toBe("right");
        expect(swipeSide(80, 10)).toBe("left");
        expect(swipeSide(-30, 0)).toBeNull();
        expect(swipeSide(-80, 70)).toBeNull();
    });

    it("a pinch scales the starting zoom", () => {
        expect(pinchZoom(1, 100, 200)).toBe(2);
        expect(pinchZoom(2, 100, 50)).toBe(1);
        expect(pinchZoom(1, 100, 1000)).toBe(4);
        expect(pinchZoom(1.5, 0, 100)).toBe(1.5);
    });

    it("the bars hide when scrolling down and return when scrolling up or at the end", () => {
        expect(barsHiddenAfterScroll(500, 520, 5000)).toBe(true);
        expect(barsHiddenAfterScroll(520, 500, 5000)).toBe(false);
        expect(barsHiddenAfterScroll(500, 503, 5000)).toBeNull();
        expect(barsHiddenAfterScroll(4900, 4950, 5000)).toBe(false);
        expect(barsHiddenAfterScroll(40, 80, 5000)).toBe(false);
    });
});
