import { createReader, createStore } from "../../src/core/state";

describe("createStore", () => {
    it("notifies only when something changes", () => {
        const store = createStore({ count: 0 });
        const listener = vi.fn();
        store.subscribe(listener);
        store.set({ count: 0 });
        store.set(state => ({ count: state.count + 1 }));
        expect(listener).toHaveBeenCalledTimes(1);
        expect(store.get().count).toBe(1);
    });
});

describe("createReader", () => {
    it("turns pages and reaches the end", () => {
        const { actions, view } = createReader({ total: 3, preferences: { mode: "paged" } });
        actions.next(); actions.next(); actions.next(); actions.next();
        expect(view().atEnd).toBe(true);
        actions.previous();
        expect(view().first).toBe(2);
    });

    it("in double-page mode advances in pairs when the screen is wide", () => {
        const { actions, view } = createReader({ total: 6, preferences: { mode: "paged", layout: "double" } });
        actions.next();
        expect(view().count).toBe(1);
        actions.setWide(true);
        expect(view()).toMatchObject({ first: 1, count: 2 });
        actions.next();
        expect(view()).toMatchObject({ first: 3, count: 2 });
    });

    it("respects the allowed modes", () => {
        const { view } = createReader({ total: 5, preferences: { mode: "paged" }, allowedModes: ["scroll"] });
        expect(view().mode).toBe("scroll");
        expect(view().canChangeMode).toBe(false);
    });

    it("reports preference changes and resets zoom when the mode changes", () => {
        const onPreferencesChange = vi.fn();
        const { actions, store } = createReader({ total: 5, onPreferencesChange });
        actions.zoomIn();
        actions.setMode("paged");
        expect(store.get().zoom).toBe(1);
        expect(onPreferencesChange).toHaveBeenCalledWith({ mode: "paged", layout: "single", quality: "high" });
    });

    it("applies external preferences without reporting them back", () => {
        const onPreferencesChange = vi.fn();
        const { actions, store } = createReader({ total: 5, onPreferencesChange });
        actions.applyPreferences({ mode: "paged", theme: "dark", quality: undefined });
        expect(store.get()).toMatchObject({ mode: "paged", theme: "dark", quality: "high" });
        // Regression: extra keys and bogus values are discarded.
        actions.applyPreferences({ quality: "constructor", total: -5, zoom: 1e9 } as never);
        expect(store.get()).toMatchObject({ quality: "high", total: 5, zoom: 1 });
        expect(onPreferencesChange).not.toHaveBeenCalled();
    });

    it("ignores positions and totals that are not numbers", () => {
        const { actions, store } = createReader({ total: Number.NaN, preferences: { mode: "x" } as never });
        expect(store.get()).toMatchObject({ total: 0, mode: "scroll" });
        actions.reset(3);
        actions.goTo(Number.NaN);
        expect(store.get().position).toBe(0);
    });

    it("a new episode starts from the beginning", () => {
        const { actions, store } = createReader({ total: 5 });
        actions.goTo(4); actions.zoomIn();
        actions.reset(10, true);
        expect(store.get()).toMatchObject({ position: 0, zoom: 1, total: 10, hasCover: true });
    });
});

describe("system theme", () => {
    it("follows the system until a theme is chosen, and only reports a chosen theme", () => {
        const onPreferencesChange = vi.fn();
        const { actions, store } = createReader({ total: 3, onPreferencesChange });
        actions.setSystemTheme("dark");
        expect(store.get().theme).toBe("dark");
        actions.setQuality("low");
        expect(onPreferencesChange).toHaveBeenLastCalledWith({ mode: "scroll", layout: "single", quality: "low" });
        actions.setTheme("light");
        actions.setSystemTheme("dark");
        expect(store.get().theme).toBe("light");
        expect(onPreferencesChange).toHaveBeenLastCalledWith({ mode: "scroll", layout: "single", quality: "low", theme: "light" });
    });

    it("a theme passed by the app counts as chosen", () => {
        const { actions, store } = createReader({ total: 3, preferences: { theme: "light" } });
        actions.setSystemTheme("dark");
        expect(store.get().theme).toBe("light");
    });
});
