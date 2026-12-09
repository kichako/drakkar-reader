import type { ReaderPage } from "../src/core";

// Sample pages drawn on a canvas (no files): one color per page, its number and some small text to test zooming.
const COLORS = ["#005578", "#7a2e1f", "#2f3b2a", "#3a2e5c", "#1a1b25", "#8a6d1f"];

async function drawPage(index: number, width: number, height: number){
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.fillStyle = COLORS[index % COLORS.length]!;
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.font = `bold ${ width / 4 }px system-ui`;
    context.fillText(index === 0 ? "★" : String(index), width / 2, height / 2);
    context.font = `${ width / 40 }px system-ui`;
    for (let line = 0; line < 12; line++) context.fillText("Small text to test zooming · page " + index, width / 2, height * 0.62 + line * width / 30);
    const blob = await new Promise<Blob>(resolve => canvas.toBlob(result => resolve(result!), "image/webp", 0.8));
    return URL.createObjectURL(blob);
}

/** `count` pages, the first one a cover. */
export async function samplePages(count: number){
    const urls = await Promise.all(Array.from({ length: count }, (_, index) => drawPage(index, 800, index % 5 === 4 ? 2400 : 1200)));
    const pages: ReaderPage[] = urls.map((url, index) => ({ original: url, high: url, low: url, width: 800, height: index % 5 === 4 ? 2400 : 1200, isCover: index === 0 }));
    return pages;
}
