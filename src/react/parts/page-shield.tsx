// Transparent 1×1 image over each page: right-click, drag or long-press hit this empty image instead of the page.
// It doesn't prevent screenshots; it just deters casual copying.
const BLANK = "data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==";

export function PageShield(){
    return <img src={ BLANK } alt="" aria-hidden="true" draggable={ false } className="dr-shield" />;
}
