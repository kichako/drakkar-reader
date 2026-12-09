import { createPageLoader, type LoadPagesRequest } from "../../src/core/sources";

const empty = () => ({ original: "", high: "", low: "" });
const signed = ({ from, to }: LoadPagesRequest) => Array.from({ length: to - from + 1 }, (_, offset) => ({ high: `/p/${ from + offset }?sig=1`, width: 800, height: 1200 }));

describe("createPageLoader", () => {
    it("requests only what is missing, in chunks, and notifies with the new pages", async () => {
        const requests: LoadPagesRequest[] = [];
        const onChange = vi.fn();
        const pages = [{ original: "", high: "/p/0", low: "" }, ...Array.from({ length: 11 }, empty)];
        const loader = createPageLoader({ pages, chunkSize: 4, onChange, load: async request => { requests.push(request); return signed(request); } });

        await loader.ensure(0, 9, ["high"]);
        expect(requests.map(({ from, to }) => [from, to])).toEqual([[1, 4], [5, 8], [9, 9]]);
        expect(loader.getPages()[9]?.high).toBe("/p/9?sig=1");
        expect(loader.getPages()[10]?.high).toBe("");
        expect(onChange).toHaveBeenCalled();
    });

    it("does not repeat a request already in flight", async () => {
        let calls = 0;
        const loader = createPageLoader({ pages: Array.from({ length: 3 }, empty), onChange: () => {}, load: async request => { calls++; return signed(request); } });
        await Promise.all([loader.ensure(0, 2, ["high"]), loader.ensure(0, 2, ["high"])]);
        expect(calls).toBe(1);
    });

    it("retries a failed request", async () => {
        let calls = 0;
        const loader = createPageLoader({ pages: [empty()], retryDelayMs: 1, onChange: () => {}, load: async request => { if (++calls === 1) throw new Error("red"); return signed(request); } });
        await loader.ensure(0, 0, ["high"]);
        expect(calls).toBe(2);
        expect(loader.getPages()[0]?.high).toBe("/p/0?sig=1");
    });

    it("discards dangerous incoming URLs", async () => {
        const loader = createPageLoader({ pages: [empty()], onChange: () => {}, load: async () => [{ high: "javascript:alert(1)" }] });
        await loader.ensure(0, 0, ["high"]);
        expect(loader.getPages()[0]?.high).toBe("");
    });

    it("reloads an expired sheet, but not endlessly", async () => {
        const loader = createPageLoader({ pages: [{ original: "", high: "/viejo", low: "" }], refreshLimit: 2, onChange: () => {}, load: async request => signed(request) });
        expect(await loader.refresh(0, ["high"])).toBe("loaded");
        expect(await loader.refresh(0, ["high"])).toBe("loaded");
        expect(await loader.refresh(0, ["high"])).toBe("limited");
    });

    it("requests nothing while disabled and resumes when re-enabled", async () => {
        const load = vi.fn(async (request: LoadPagesRequest) => signed(request));
        const loader = createPageLoader({ pages: [empty()], onChange: () => {}, load });
        loader.setActive(false);
        await loader.ensure(0, 0, ["high"]);
        expect(load).not.toHaveBeenCalled();
        loader.setActive(true);
        await loader.ensure(0, 0, ["high"]);
        expect(load).toHaveBeenCalledOnce();
    });

    it("requests nothing without an adapter: the app provides the URLs", async () => {
        const loader = createPageLoader({ pages: [{ original: "/a", high: "/a", low: "/a" }], onChange: () => {} });
        await loader.ensure(0, 0, ["high"]);
        expect(await loader.refresh(0, ["high"])).toBe("failed");
        loader.setPages([{ original: "/b", high: "/b", low: "" }]);
        expect(loader.getPages()[0]).toMatchObject({ high: "/b", low: "/a" });
    });
});

describe("episode change", () => {
    it("reset replaces without mixing and discards late results from the previous episode", async () => {
        let release!: () => void;
        const gate = new Promise<void>(resolve => { release = resolve; });
        const load = vi.fn(async ({ from, to }: LoadPagesRequest) => { await gate; return Array.from({ length: to - from + 1 }, (_, offset) => ({ high: `/ep1/${ from + offset }` })); });
        const loader = createPageLoader({ pages: [{ original: "", high: "/ep1/0", low: "" }, empty()], onChange: () => {}, load });
        const pending = loader.ensure(1, 1, ["high"]);
        loader.reset([empty(), empty()]);
        expect(loader.getPages()[0]?.high).toBe("");
        release();
        await pending;
        expect(loader.getPages()[1]?.high).toBe("");
    });

    it("after reset the same sheets can be requested again and the reload budget starts over", async () => {
        const load = vi.fn(async (request: LoadPagesRequest) => signed(request));
        const loader = createPageLoader({ pages: [{ original: "", high: "/a", low: "" }], refreshLimit: 1, onChange: () => {}, load });
        expect(await loader.refresh(0, ["high"])).toBe("loaded");
        expect(await loader.refresh(0, ["high"])).toBe("limited");
        loader.reset([empty()]);
        await loader.ensure(0, 0, ["high"]);
        expect(loader.getPages()[0]?.high).toBe("/p/0?sig=1");
        expect(await loader.refresh(0, ["high"])).toBe("loaded");
    });

    it("refresh is cancelled if the episode changes midway, and fails without an adapter", async () => {
        let release!: () => void;
        const gate = new Promise<void>(resolve => { release = resolve; });
        const loader = createPageLoader({ pages: [{ original: "", high: "/a", low: "" }], onChange: () => {}, load: async request => { await gate; return signed(request); } });
        const result = loader.refresh(0, ["high"]);
        loader.reset([empty()]);
        release();
        expect(await result).toBe("cancelled");
        const noAdapter = createPageLoader({ pages: [{ original: "", high: "/a", low: "" }], onChange: () => {} });
        expect(await noAdapter.refresh(0, ["high"])).toBe("failed");
    });

    it("setLoad uses the latest adapter", async () => {
        const first = vi.fn(async (request: LoadPagesRequest) => signed(request));
        const second = vi.fn(async (request: LoadPagesRequest) => signed(request));
        const loader = createPageLoader({ pages: [empty()], onChange: () => {}, load: first });
        loader.setLoad(second);
        await loader.ensure(0, 0, ["high"]);
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledOnce();
    });

    it("discards invalid dimensions", async () => {
        const loader = createPageLoader({ pages: [{ original: "", high: "", low: "", width: -5, height: Number.NaN }], onChange: () => {}, load: async () => [{ high: "/x", width: "100" as never, isCover: "yes" as never }] });
        await loader.ensure(0, 0, ["high"]);
        expect(loader.getPages()[0]).toEqual({ original: "", high: "/x", low: "" });
    });
});

describe("keeping loaded URLs", () => {
    it("fills only empty qualities, so an image that already loaded is not downloaded again", async () => {
        const load = async ({ from, to }: LoadPagesRequest) => Array.from({ length: to - from + 1 }, () => ({ original: "/new-original", high: "/new-high" }));
        const loader = createPageLoader({ pages: [{ original: "", high: "/old-high", low: "" }], onChange: () => {}, load });
        await loader.ensure(0, 0, ["original", "high"]);
        expect(loader.getPages()[0]).toMatchObject({ original: "/new-original", high: "/old-high" });
    });
});

describe("refresh budget", () => {
    it("also applies without an adapter, so an app answering onExpired with broken URLs can't loop", async () => {
        const loader = createPageLoader({ pages: [{ original: "/a", high: "/a", low: "/a" }], onChange: () => {} });
        expect(await loader.refresh(0, ["high"])).toBe("failed");
        expect(await loader.refresh(0, ["high"])).toBe("failed");
        expect(await loader.refresh(0, ["high"])).toBe("limited");
    });
});
