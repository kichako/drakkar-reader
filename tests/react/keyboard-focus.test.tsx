import { fireEvent, render } from "@testing-library/react";
import type { ReaderRuntime } from "../../src/core";
import { Reader } from "../../src/react";
import { useReaderContext } from "../../src/react/context/reader-context";

const page = (url: string) => ({ original: url, high: url, low: url, width: 800, height: 1200 });
it("a focusable app wrapper around the only reader keeps its arrow keys", () => {
    let rt: ReaderRuntime | null = null;
    function G(){ rt = useReaderContext().runtime; return null; }
    render(<main tabIndex={ -1 } id="main"><Reader.Root pages={ [page("/a"), page("/b"), page("/c")] } preferences={{ mode: "paged" }}><G /><Reader.Pages /></Reader.Root></main>);
    const main = document.getElementById("main")!;
    main.focus();
    fireEvent.keyDown(main, { key: "ArrowRight" });
    expect(rt!.reader.store.get().position).toBe(1);
});
