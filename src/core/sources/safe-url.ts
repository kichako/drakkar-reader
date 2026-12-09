// URLs the reader accepts for images and links: http(s), same-origin paths, blob: and image data: URLs.
// Anything else (javascript:, vbscript:, data:text/html…) is dropped: data is not trusted even when it comes from the app.
const ALLOWED_SCHEMES = new Set(["http:", "https:", "blob:"]);
const DATA_IMAGE = /^data:image\/(png|jpe?g|webp|gif|avif);base64,/i;

// Browsers treat "\\" as "/" and strip tabs and newlines: "/\\other-site" or "/<TAB>/other-site" end up as
// "//other-site" (a different origin). Legitimate URLs never need them, so they're rejected anywhere.
const AMBIGUOUS = /[\\\u0000-\u001F\u007F]/;

/** Returns the URL if it's safe, or "" otherwise. */
export function safeUrl(value: unknown): string {
    if (typeof value !== "string") return "";
    const url = value.trim();
    if (url === "" || AMBIGUOUS.test(url)) return "";
    if (DATA_IMAGE.test(url)) return url;
    // Same-origin paths ("/media/1.webp", "./a.png"), but not "//other-site" (a different origin).
    if ((url.startsWith("/") && !url.startsWith("//")) || url.startsWith("./") || url.startsWith("../")) return url;

    try {
        return ALLOWED_SCHEMES.has(new URL(url).protocol) ? url : "";
    } catch {
        return "";
    }
}
