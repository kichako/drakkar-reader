import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReaderRuntime } from "../../src/core";
import { Reader } from "../../src/react";
import { useReaderContext } from "../../src/react/context/reader-context";

const page = (url: string) => ({ original: url, high: url, low: url, width: 800, height: 1200 });
it("a focused floating control that unmounts doesn't pin the floating controls visible", () => {
    let rt: ReaderRuntime | null = null;
    function G(){ rt = useReaderContext().runtime; return null; }
    render(<Reader.Root pages={ [page("/a"), page("/b")] } preferences={{ mode: "paged" }}><G /><Reader.Pages /><Reader.Floating><Reader.ZoomControls /></Reader.Floating></Reader.Root>);
    const toggle = screen.getByRole("button", { name: /toggle zoom/ });
    act(() => toggle.focus());
    fireEvent.keyDown(toggle, { key: "ArrowRight" });
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "ArrowRight" });
    expect(rt!.reader.view().atEnd).toBe(true);
    act(() => rt!.ui.set({ active: false }));
    const floating = document.querySelector(".dr-floating")!;
    expect({ holds: rt!.ui.get().holds, hidden: floating.hasAttribute("data-hidden") }).toEqual({ holds: 0, hidden: true });
});
