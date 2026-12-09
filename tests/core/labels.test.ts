import { en, es, mergeLabels } from "../../src/core/i18n";

describe("mergeLabels", () => {
    it("uses English by default", () => {
        expect(mergeLabels().cover).toBe("Cover");
    });

    it("overrides only the given labels, on top of the chosen base", () => {
        const labels = mergeLabels({ end: "Continuará" }, es);
        expect(labels.end).toBe("Continuará");
        expect(labels.cover).toBe("Portada");
    });

    it("supports any language, with functions for labels that take data", () => {
        const pt = mergeLabels({ page: number => `Página ${ number }`, pageCounter: (current, total) => `${ current } de ${ total }` }, en);
        expect(pt.pageCounter(3, 20)).toBe("3 de 20");
    });
});
