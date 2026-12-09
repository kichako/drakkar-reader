import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ComicReader, en, es, type LoadPages, type ReaderPage } from "../src/react";
import "../src/styles/index.css";
import { samplePages } from "./sample-pages";

// Playground: the reader with a demo theme (font and corner radius), sample pages and controls to try
// locales, the top bar, chunked loading and manga reading.

// The library's default colors (light and dark) are used as-is; the demo theme only sets the font and corner radius.
const DEMO_THEME = { "--dr-radius": "14px", "--dr-font": "Hind, system-ui, sans-serif" } as React.CSSProperties;

// Left side of the bar: a round series icon, the series name in uppercase and the issue number.
function DemoTitle({ series, chapter }: { series: string; chapter: string }){
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <span aria-hidden="true" style={{ width: 48, height: 48, flexShrink: 0, borderRadius: "50%", background: "#005578" }} />
            <span style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.15, paddingTop: 4 }}>
                <strong style={{ fontSize: 18, fontWeight: 500, textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ series }</strong>
                <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.6 }}>{ chapter }</span>
            </span>
        </div>
    );
}
function Playground(){
    const [pages, setPages] = useState<ReaderPage[] | null>(null);
    const [locale, setLocale] = useState<"es" | "en">("en");
    const [top, setTop] = useState(false);
    const [lazy, setLazy] = useState(false);
    const [manga, setManga] = useState(false);

    useEffect(() => { void samplePages(12).then(setPages); }, []);
    if (!pages) return <p style={{ padding: 16 }}>Drawing pages…</p>;

    // Simulated chunked loading: pages arrive without URLs and get "signed" after a delay.
    const shown = lazy ? pages.map((page, index) => index < 2 ? page : { ...page, original: "", high: "", low: "" }) : pages;
    const loadPages: LoadPages = async ({ from, to }) => {
        await new Promise(resolve => setTimeout(resolve, 400));
        return pages.slice(from, to + 1);
    };

    return (
        <div>
            <div style={{ position: "fixed", top: 8, left: 8, zIndex: 60, display: "flex", gap: 8, padding: 8, background: "#fff", border: "1px solid #ccc", borderRadius: 8, fontSize: 13 }}>
                <label><input type="checkbox" checked={ locale === "es" } onChange={ event => setLocale(event.target.checked ? "es" : "en") } /> Spanish</label>
                <label><input type="checkbox" checked={ top } onChange={ event => setTop(event.target.checked) } /> Bar on top</label>
                <label><input type="checkbox" checked={ lazy } onChange={ event => setLazy(event.target.checked) } /> Chunked loading</label>
                <label><input type="checkbox" checked={ manga } onChange={ event => setManga(event.target.checked) } /> Manga</label>
            </div>
            <ComicReader
                key={ String(lazy) }
                episodeKey={ String(lazy) }
                pages={ shown }
                loadPages={ lazy ? loadPages : undefined }
                locale={ locale === "es" ? es : en }
                barPosition={ top ? "top" : "bottom" }
                direction={ manga ? "rtl" : "ltr" }
                style={ DEMO_THEME }
                title={ <DemoTitle series="Sea of Ash" chapter="#1: Departure" /> }
                end={ <p style={{ textAlign: "center", padding: 48 }}>End of issue</p> }
                onResume={ info => console.info("resumed", info.progress) }
            />
        </div>
    );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Playground /></StrictMode>);
