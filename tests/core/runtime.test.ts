import { createReaderRuntime } from "../../src/core/runtime";

const page = (url: string, extra = {}) => ({ original: url, high: url, low: url, ...extra });

describe("createReaderRuntime", () => {
    it("combines reader, pages and UI state and detects the cover", () => {
        const runtime = createReaderRuntime({ pages: [page("/0", { isCover: true }), page("/1"), page("/2")] });
        expect(runtime.reader.store.get()).toMatchObject({ total: 3, hasCover: true });
        expect(runtime.pages.get().list).toHaveLength(3);
        expect(runtime.ui.get().barsHidden).toBe(false);
    });

    it("switching episodes starts over with the new pages", () => {
        const runtime = createReaderRuntime({ pages: [page("/0"), page("/1")], preferences: { mode: "paged" } });
        runtime.reader.actions.goTo(1);
        runtime.ui.set({ scrollPage: 1 });
        runtime.changeEpisode([page("/a"), page("/b"), page("/c")]);
        expect(runtime.reader.store.get()).toMatchObject({ position: 0, total: 3 });
        expect(runtime.pages.get().list[2]?.high).toBe("/c");
        expect(runtime.ui.get().scrollPage).toBe(0);
    });

    it("switching to an episode with the same sheet count does not keep the previous sheets", () => {
        const runtime = createReaderRuntime({ pages: [page("/ep1/0"), page("/ep1/1")] });
        runtime.changeEpisode([page(""), page("")]);
        expect(runtime.pages.get().list.map(item => item.high)).toEqual(["", ""]);
    });

    it("if the same episode's sheet count changes, the total adjusts without returning to the start", () => {
        const runtime = createReaderRuntime({ pages: [page("/0"), page("/1")], preferences: { mode: "paged" } });
        runtime.reader.actions.goTo(1);
        runtime.updatePages([page("/0"), page("/1"), page("/2"), page("/3")]);
        expect(runtime.reader.store.get()).toMatchObject({ total: 4, position: 1 });
        runtime.updatePages([page("/0")]);
        expect(runtime.reader.store.get()).toMatchObject({ total: 1, position: 1 });
    });
});
