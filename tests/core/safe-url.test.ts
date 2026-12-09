import { safeUrl } from "../../src/core/sources/safe-url";

describe("safeUrl", () => {
    it("accepts web URLs and same-site paths", () => {
        expect(safeUrl("https://cdn.example.com/p/1.webp?sig=abc")).toBe("https://cdn.example.com/p/1.webp?sig=abc");
        expect(safeUrl("http://localhost:3000/media/1.webp")).toBe("http://localhost:3000/media/1.webp");
        expect(safeUrl("/media/episodes/1.webp")).toBe("/media/episodes/1.webp");
        expect(safeUrl("./page.png")).toBe("./page.png");
        expect(safeUrl("blob:https://example.com/123")).toBe("blob:https://example.com/123");
        expect(safeUrl("data:image/webp;base64,AAAA")).toBe("data:image/webp;base64,AAAA");
    });

    it("rejects dangerous schemes and other sites disguised as paths", () => {
        expect(safeUrl("javascript:alert(1)")).toBe("");
        expect(safeUrl(" JavaScript:alert(1)")).toBe("");
        expect(safeUrl("vbscript:msgbox(1)")).toBe("");
        expect(safeUrl("data:text/html,<script>alert(1)</script>")).toBe("");
        expect(safeUrl("//evil.example.com/x.png")).toBe("");
        // Regression: inputs that browsers normalize to "//other-site".
        expect(safeUrl("/\\evil.example.com/x.png")).toBe("");
        expect(safeUrl("/\t/evil.example.com/x.png")).toBe("");
        expect(safeUrl("/\n/evil.example.com")).toBe("");
        expect(safeUrl("https://cdn.example.com/a\\b.png")).toBe("");
        expect(safeUrl("")).toBe("");
        expect(safeUrl(42)).toBe("");
    });
});
