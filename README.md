# @kichako/drakkar-reader

A comic and webtoon reader for the web.

It supports the two ways people usually read comics online: scrolling down a long vertical strip, webtoon style, or turning pages one at a time (or two side by side, like an open book). On top of that it handles right-to-left reading for manga, zoom with buttons, keys, the trackpad and pinch gestures, three image qualities, and page URLs that are signed and expire, which it fetches a few at a time while the reader moves through the episode.

The package has three entry points:

| Import | What it is |
| --- | --- |
| `@kichako/drakkar-reader` | The core, in plain TypeScript with no framework: state, navigation, zoom, page loading and browser event handling. |
| `@kichako/drakkar-reader/react` | React components built on the core. Use the ready-made `<ComicReader>`, or assemble your own layout from the parts. |
| `@kichako/drakkar-reader/styles.css` | An optional stylesheet. Every part works without it, just unstyled. |

There are no runtime dependencies. React 19 or newer is an optional peer dependency, needed only for the `/react` entry. The package is ESM-only; `require()` works on Node 20.19 and later.

> Status: 0.x. The API may still change between minor versions.

[Leer en español](./README.es.md)

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [Pages](#pages)
- [Loading signed URLs on demand](#loading-signed-urls-on-demand)
- [Episodes](#episodes)
- [Saving the reader's preferences](#saving-the-readers-preferences)
- [Progress and resuming](#progress-and-resuming)
- [Manga (right to left)](#manga-right-to-left)
- [Languages and text](#languages-and-text)
- [Styling](#styling)
- [Building your own layout](#building-your-own-layout)
- [Hooks](#hooks)
- [Links and icons](#links-and-icons)
- [Keyboard, touch and accessibility](#keyboard-touch-and-accessibility)
- [Security](#security)
- [Server rendering, Next.js and CSP](#server-rendering-nextjs-and-csp)
- [Using the core without React](#using-the-core-without-react)
- [API reference](#api-reference)
- [Development](#development)

## Install

```sh
npm install @kichako/drakkar-reader
# or: pnpm add @kichako/drakkar-reader
```

## Quick start

```tsx
import { ComicReader } from "@kichako/drakkar-reader/react";
import "@kichako/drakkar-reader/styles.css";

const pages = [
    { original: "/media/ep1/01.webp", high: "/media/ep1/01-high.webp", low: "/media/ep1/01-low.webp", width: 1600, height: 2400 },
    { original: "/media/ep1/02.webp", high: "/media/ep1/02-high.webp", low: "/media/ep1/02-low.webp", width: 1600, height: 2400 },
];

export function EpisodePage(){
    return <ComicReader pages={ pages } title={ <a href="/series/my-comic">My Comic · Episode 1</a> } />;
}
```

That gives you the reader in scroll mode, with a progress bar along the top, a floating page counter and a bar at the bottom holding your title, the settings panel and a full screen button. In paged mode the floating group also gets previous/next buttons and zoom controls. Text is in English unless you pass another language.

## Pages

Each page is a plain object:

```ts
interface ReaderPage {
    original: string; // full-size file
    high: string;     // what most people read
    low: string;      // "data saver"
    width?: number;   // size of the original, in pixels
    height?: number;
    isCover?: boolean; // only meaningful on the first page
}
```

If you only have one size of each image, put the same URL in all three fields.

Send `width` and `height` whenever you know them. With the sizes, the reader reserves the right amount of space before an image arrives, so the page doesn't jump around while it loads, and in paged mode it can fit one or two pages on screen before they've downloaded.

When the first page has `isCover: true`, it is shown but not counted: the counter, the screen reader labels and the error messages call the following sheet "Page 1". In two-page mode the first sheet always stands alone and the pairs start after it.

Every URL goes through `safeUrl` before it reaches the DOM (see [Security](#security)). A URL that doesn't pass is treated as empty.

## Loading signed URLs on demand

If your images sit behind short-lived signed URLs, you probably don't want to sign 200 of them every time someone opens an episode. Leave the URLs empty (`""`) and pass a `loadPages` function instead. The reader asks for the sheets it's about to show, a few at a time:

```tsx
const pages = episode.pages.map(page => ({ original: "", high: "", low: "", width: page.width, height: page.height }));

async function loadPages({ from, to, qualities }){
    const response = await fetch(`/api/episodes/${ episode.id }/pages?from=${ from }&to=${ to }&q=${ qualities.join(",") }`);
    return response.json(); // [{ high: "https://cdn…?sig=…" }, …] in order, one per sheet from `from` to `to`
}

<ComicReader pages={ pages } loadPages={ loadPages } episodeKey={ episode.id } />
```

The loader only asks for what's missing, never asks twice for something already on its way, and asks for at most 8 sheets per request. If a request throws, it's retried once after a short pause; if that fails too, the sheets are requested again the next time they come into view. You can return partial objects: anything you leave out or set to `""` keeps the value the reader already had, and a URL that has already loaded is never swapped for a new one (that would download the image again).

When an image fails to load, which usually means its signature expired, the reader drops that URL and asks for a fresh one. It does this at most twice per sheet per minute. If it still can't get a working image, the page shows a "Retry" button and `onExpired` is called, for example so you can refresh the whole page list. That callback falls under the same limit, so a file that is simply broken can't turn into a loop of requests.

## Episodes

Pass a stable `episodeKey`, such as the episode id. When it changes, the reader treats what follows as a new episode: it goes back to the first page (in scroll mode it also scrolls back to where the reader starts), resets the zoom, forgets the previous episode's URLs and ignores anything that was still loading for it.

If `pages` changes but `episodeKey` stays the same, the reader assumes it's the same episode with fresher URLs. New non-empty values replace the old ones and the reading position is kept. If the number of pages changed, the reader adjusts to the new total without jumping back to the start.

## Saving the reader's preferences

The reader remembers four choices:

| Preference | Values | Default |
| --- | --- | --- |
| `mode` | `"scroll"` or `"paged"` | `"scroll"` |
| `layout` | `"single"` or `"double"` (paged mode on wide screens) | `"single"` |
| `quality` | `"original"`, `"high"` or `"low"` | `"high"` |
| `theme` | `"light"` or `"dark"` | `"light"` (see below) |

The library never stores anything itself. You decide where preferences live, whether that's a cookie, `localStorage` or the user's account:

```tsx
<ComicReader
    pages={ pages }
    preferences={ savedPreferences }
    onPreferencesChange={ preferences => localStorage.setItem("reader", JSON.stringify(preferences)) }
/>
```

It's fine if your saved preferences only become available after the first render, for instance when you read `localStorage` in an effect: whenever `preferences` changes, the reader applies it. Values it doesn't recognize, such as an edited cookie or an old format, are ignored in favor of the defaults.

About the theme: until one is chosen, the React reader follows the operating system's color scheme, including when it changes, and `onPreferencesChange` leaves `theme` out so you don't save the system's setting as if it were a choice. Once the reader picks a background in the settings, or your app passes a `theme`, that choice sticks. Server-rendered HTML starts light, so if you want a dark first paint, keep the chosen theme in a cookie and pass it in `preferences`.

Two more props shape the settings panel. `allowedModes={["scroll"]}` limits the modes on offer, which is useful for a vertical strip that makes no sense paged; with only one mode left, the option disappears. `themeChoice={false}` hides the background option, and together with `preferences={{ theme: "dark" }}` gives you a reader that is always dark.

## Progress and resuming

```tsx
<ComicReader
    pages={ pages }
    initialProgress={ saved?.progress }          // 0 to 1
    onProgress={ progress => saveProgress(episode.id, progress) }
    onResume={ ({ progress, restart }) => toast("Picked up where you left off", { action: { label: "Start over", onClick: restart } }) }
/>
```

`onProgress` fires once the reader settles rather than on every scroll frame. Just opening an episode doesn't count as progress, and neither does staying on the first sheet in paged mode. In scroll mode, progress is measured on the pages themselves, so whatever your app shows above or below the reader (comments, a footer) doesn't count. When the episode changes or the reader unmounts while a value is still pending, it's reported to the callback of the episode it belongs to, so the end of an episode isn't lost when someone taps straight through to the next one.

When `initialProgress` falls somewhere in the middle of the episode, the reader jumps there (once per episode) and calls `onResume`. What you show is up to you: a toast, a banner, or nothing at all. `restart()` takes the reader back to the beginning. Values very close to the start or the end are treated as a fresh start.

## Manga (right to left)

```tsx
<ComicReader pages={ pages } direction="rtl" />
```

In paged mode the left arrow key and a tap on the left half move forward, the first page of each pair sits on the right, the progress bar fills from the right and the floating "next" button moves to the left. The root element gets `data-direction="rtl"` so your own styles can follow. Scroll mode is the same in both directions.

## Languages and text

English (`en`) and Spanish (`es`) are included:

```tsx
import { es } from "@kichako/drakkar-reader/react";

<ComicReader pages={ pages } locale={ es } />
// or by name, which also works from a React Server Component:
<ComicReader pages={ pages } locale="es" />
```

To change a few strings, pass `labels`; they're merged on top of the locale:

```tsx
<ComicReader pages={ pages } locale="en" labels={{ end: "To be continued", qualityLow: "Low" }} />
```

For any other language, pass a complete dictionary as `locale`. Fill in the `ReaderLabels` type and TypeScript will point out anything missing. Strings that contain data are functions:

```ts
import { en, type ReaderLabels } from "@kichako/drakkar-reader";

export const fr: ReaderLabels = {
    ...en,
    page: number => `Page ${ number }`,
    pageCounter: (current, total) => `${ current } / ${ total }`,
    nextPage: "Page suivante",
    // …
};
```

`mergeLabels(overrides, base)` is the same merge the reader uses internally, if you need it somewhere else.

## Styling

The stylesheet is plain CSS inside a cascade layer called `drakkar-reader`. Any CSS of yours that isn't in a layer beats it without specificity tricks. Everything is scoped to `.dr-*` classes and driven by custom properties on the root element, so the usual way to theme it is to set a few variables:

```tsx
<ComicReader pages={ pages } style={{ "--dr-accent": "#c2185b", "--dr-font": "Inter, sans-serif" }} />
```

| Variable | What it controls |
| --- | --- |
| `--dr-bg`, `--dr-fg` | Background and text color (redefined for `data-theme="dark"`) |
| `--dr-accent` | Buttons, selected options, progress bar |
| `--dr-on-accent` | Text on top of the accent color |
| `--dr-accent-text` | The accent when used as text or an outline (lighter in dark mode) |
| `--dr-muted`, `--dr-surface`, `--dr-line` | Secondary text, panels, borders |
| `--dr-radius` | Corner radius of panels and buttons |
| `--dr-font` | Font family (inherited by default) |
| `--dr-bar-height` | Height of the bar |
| `--dr-page-width` | Maximum width of pages in scroll mode |
| `--dr-page-gap` | Space between pages in scroll mode |
| `--dr-target` | Minimum size of touch targets (44px) |

The reader also exposes its state as attributes, so you can style any situation without JavaScript. The root carries `data-theme="light|dark"` and, when reading right to left in paged mode, `data-direction="rtl"`. The bars have `data-position="top|bottom"` and `data-hidden` while hidden, the paged view has `data-zoomed` and `data-end`, and selected options in the settings panel have `data-checked`. For example, to change the dark theme's colors, target `.dr-reader[data-theme="dark"]`.

You can also leave the stylesheet out and style the classes yourself, or pass `className` to any part. The stylesheet respects `prefers-reduced-motion`, works in Windows high-contrast mode (`forced-colors`), keeps the bars clear of the notch and the home indicator on phones, and hides the reader when printing.

### Tailwind CSS

The reader works with Tailwind (tested with v4). For Tailwind's utilities to override the reader's styles, the `drakkar-reader` layer has to come between Tailwind's base and its utilities. One line at the very top of your main CSS file, before `@import "tailwindcss"`, takes care of it:

```css
@layer theme, base, drakkar-reader, components, utilities;
@import "tailwindcss";
```

Alternatively, skip that line and import the stylesheet into Tailwind's components layer:

```css
@import "tailwindcss";
@import "@kichako/drakkar-reader/styles.css" layer(components);
```

Either way, utility classes now win over the reader's defaults:

```tsx
<Reader.Bar className="bg-zinc-950/90 text-white">…</Reader.Bar>
<Reader.Root pages={ pages } className="[--dr-accent:var(--color-emerald-500)] [--dr-font:var(--font-sans)]">…</Reader.Root>
```

The state attributes work with Tailwind's variants (`data-hidden:opacity-0`, `data-[theme=dark]:…`). Inner elements that don't take a `className`, such as the settings panel, can be reached from a parent with an arbitrary variant like `[&_.dr-settings-panel]:rounded-none`.

Without either setup, the reader's rules win over utilities whenever its stylesheet loads after Tailwind's. That's fine if you only theme it through the variables.

## Building your own layout

`<ComicReader>` is a small component that arranges the parts in one particular way. For a different arrangement, use the parts directly. They all have to be inside `<Reader.Root>`, but within it you can place them however you like:

```tsx
import { Reader } from "@kichako/drakkar-reader/react";

<Reader.Root pages={ pages } locale="en" direction="rtl">
    <Reader.Bar position="top">
        <Reader.Link href="/series/my-comic">Back to series</Reader.Link>
        <Reader.Counter />
        <Reader.Settings shortcuts={ false } />
    </Reader.Bar>

    <Reader.Pages end={ <NextEpisodeCard /> } />

    <Reader.Floating>
        <Reader.PreviousPage />
        <Reader.NextPage />
    </Reader.Floating>
</Reader.Root>
```

`Reader.Root` takes all the props described above. Every part accepts `className`. These are the parts:

| Part | What it does |
| --- | --- |
| `Reader.Pages` | The pages in whichever mode is active. `end` is shown after the last page: below it in scroll mode, as a final sheet in paged mode. When the reader switches modes, it keeps the place: paged mode opens the sheet that was in the middle of the screen, and scroll mode scrolls to the sheet that was open. |
| `Reader.ScrollPages`, `Reader.PagedPages` | One mode each, if you want to force a mode or lay them out separately. They load their own pages; keeping the place between modes is up to you. `PagedPages` also takes `end`. |
| `Reader.PageImage` | A single sheet, with size reservation, URL refresh and the "Retry" state. Takes `page`, `index`, `quality`, and optionally `eager`, `priority` and `style`. |
| `Reader.Bar` | The toolbar. In scroll mode it hides while scrolling down and comes back when scrolling up, near the end, on a tap or when Tab is pressed. It stays visible while it has the focus or the pointer. `position` is `"top"` or `"bottom"`. |
| `Reader.Floating` | The floating controls. In paged mode they fade out after a short idle time, but never while in use. `position` is `"top"` or `"bottom"`. |
| `Reader.Counter` | "3 / 24", or "4–5 / 24" for a pair of pages. |
| `Reader.LiveRegion` | Announces page changes in paged mode to screen readers. `Root` already includes one. |
| `Reader.ProgressBar` | Reading progress, as a native `<progress>`. |
| `Reader.PreviousPage`, `Reader.NextPage` | Page buttons. They only render in paged mode. |
| `Reader.ZoomControls` | Zoom out, the current level (click it to switch between 100 % and 200 %) and zoom in. Paged mode only. |
| `Reader.FullscreenButton` | Renders nothing on browsers without the Fullscreen API, such as Safari on iPhone. |
| `Reader.Settings` | A button and a panel with mode, layout, background, quality and the keyboard shortcuts (`shortcuts={false}` leaves the list out). The panel closes with Esc, its close button or a tap outside; a tap on the page that closes it doesn't also turn the page. |
| `Reader.Shortcuts` | The keyboard shortcuts list on its own. |
| `Reader.Link` | A link rendered through your router (see below), with an optional `label` for its accessible name. Unsafe URLs render as plain text. |

## Hooks

For controls of your own inside `Reader.Root`:

```tsx
import { useReaderActions, useReaderView } from "@kichako/drakkar-reader/react";

function JumpToStart(){
    const { atStart } = useReaderView();
    const { goTo } = useReaderActions();
    return <button disabled={ atStart } onClick={ () => goTo(0) }>First page</button>;
}
```

| Hook | Returns |
| --- | --- |
| `useReaderState(select?)` | The reader state: `position`, `zoom`, `total`, `hasCover`, `mode`, `layout`, `quality`, `theme`, `direction`, `wide`, `allowedModes`. |
| `useReaderView()` | Values derived from it: `mode`, `paged`, `double`, `first`, `count`, `atStart`, `atEnd`, `rtl`, `canChangeMode`, `pagedProgress`. |
| `useReaderUi(select?)` | Interface state: `barsHidden`, `settingsOpen`, `scrollPage`, `scrollProgress`, `active`, `fullscreen`, and `holds` (how many controls are in use right now). |
| `useReaderActions()` | `next`, `previous`, `goTo`, `zoomIn`, `zoomOut`, `setZoom`, `toggleZoom`, `resetZoom`, `setMode`, `setLayout`, `setQuality`, `setTheme`, `applyPreferences`, `setDirection`. The reader also uses `setWide`, `setTotal`, `setAllowedModes` and `reset` internally; you rarely need them. |
| `usePages()` | The current page list, with whatever URLs have loaded so far. |
| `useReadingProgress()` | Progress from 0 to 1, in either mode. |
| `useCounterText()` | The counter text, already translated. |

Passing a selector to `useReaderState` or `useReaderUi` means the component only re-renders when that slice changes. The selector should return a primitive or an existing object; building a new object or array on every call makes React re-render forever.

The `set*` actions for preferences call `onPreferencesChange`. `applyPreferences` doesn't, because it's meant for values coming from your app.

## Links and icons

The reader renders links as plain `<a>` elements by default. For client-side navigation, pass your router's link component:

```tsx
import { Link } from "react-router";       // or: import Link from "next/link";

<ComicReader pages={ pages } renderLink={ ({ href, ...props }) => <Link to={ href } { ...props } /> } />
```

The built-in icons are small inline SVGs, and you can replace any of them:

```tsx
<ComicReader pages={ pages } icons={{ settings: <GearIcon />, close: <XIcon /> }} />
```

The names are `previous`, `next`, `zoomIn`, `zoomOut`, `fullscreen`, `exitFullscreen`, `settings`, `retry` and `close`.

## Keyboard, touch and accessibility

| Key | Action (paged mode) |
| --- | --- |
| ← → | Previous / next page (the other way round when reading right to left) |
| + − (or = _) | Zoom in / out |
| 0 | Reset zoom |
| F | Full screen (in either mode) |

While a page is zoomed in, the arrow keys scroll it instead of turning it. Ctrl or Cmd with the mouse wheel, or a trackpad pinch, zooms the page rather than the browser.

The shortcuts stay out of the way: they do nothing while someone is typing (including in fields inside web components), while a modal dialog is open, while the settings panel is open, or when Ctrl, Cmd or Alt is held. A key pressed while the focus is on one of your own controls, such as a button or a link outside the reader, is left to that control (a focused element that contains the reader, like a `<main>` your router focuses after navigating, doesn't count). With several readers on one page, only the last one the user interacted with responds. `keyboard={false}` turns the shortcuts off.

On touch screens, a tap on either half of the page turns it in paged mode, and shows or hides the bars in scroll mode. Swipe to turn pages, pinch to zoom, and drag to move around a zoomed page.

Every control is a real button with a visible focus ring. Hidden controls are made `inert`, so they can't receive focus, and controls never hide while they have it. Pages have alt text ("Page 3", "Cover"), page changes in paged mode are announced through an `aria-live="polite"` region, and a page that fails to load uses `role="status"` rather than an alert, so several expiring at once don't overwhelm a screen reader.

## Security

The reader treats page data as untrusted, even though it comes through your app: page URLs may well originate from user uploads.

`safeUrl` checks every image source and every link. It accepts `http:` and `https:` URLs, `blob:` URLs, base64 `data:` URLs for raster images (`png`, `jpeg`, `webp`, `gif`, `avif`) and same-site paths (`/…`, `./…`, `../…`). It rejects everything else, including `javascript:`, `vbscript:`, `data:text/html` and SVG data URLs, protocol-relative URLs (`//host`), and anything containing backslashes or control characters, which browsers normalize in ways that could point `/\evil.com` at another site.

There's no `innerHTML`, `dangerouslySetInnerHTML` or `eval` anywhere: all text goes through React. Incoming preferences and numbers (sizes, progress, page counts) are validated, so a tampered cookie can't break the reader, and page proportions are clamped so an absurd size can't produce a page millions of pixels tall. The library never stores data or makes network requests of its own; `loadPages` and your callbacks do that.

Images are requested with `referrerPolicy="strict-origin-when-cross-origin"`, so an image CDN sees your site's origin but not the full reader URL. Bear in mind that any `http(s)` URL you pass in will be requested by the browser, cookies and all. If page URLs can come from users, restrict them to your own storage or CDN on the server, and consider `referrerPolicy="no-referrer"`.

## Server rendering, Next.js and CSP

Both entries render on the server, and nothing touches `window` until the component mounts. The React entry ships with `"use client"`.

You can render `<ComicReader>` from a React Server Component as long as every prop is serializable, which rules out functions. Pass `locale="es"` instead of the `es` object, and put callbacks such as `loadPages`, `onProgress` and `renderLink` in a small client wrapper:

```tsx
"use client";
import { ComicReader, type ComicReaderProps } from "@kichako/drakkar-reader/react";

export function EpisodeReader(props: ComicReaderProps){
    return <ComicReader { ...props } onProgress={ saveProgress } loadPages={ loadPages } />;
}
```

With a strict Content Security Policy, two directives need attention. `img-src` must allow `data:`, because a tiny transparent image sits over the pages to block "save image" on long press (one per page in paged mode, one over the whole list in scroll mode). And page sizes are set through inline `style` attributes, which in server-rendered HTML count as inline styles: you'll need `style-src-attr 'unsafe-inline'` (or `style-src 'unsafe-inline'`). Styles applied after hydration aren't affected.

## Using the core without React

Everything the React parts do comes from the core, so you can write an adapter for another framework or for plain DOM. `createReaderRuntime` brings together the reader state, the page list with its loader, and the interface state:

```ts
import { createReaderRuntime, attachKeyboard } from "@kichako/drakkar-reader";

const runtime = createReaderRuntime({ pages, loadPages, direction: "rtl", preferences: { mode: "paged" }, onPreferencesChange: save });
runtime.connect();

function update(){
    const view = runtime.reader.view();
    // Ask for the URLs of what's visible and a little ahead (only does something with `loadPages`).
    void runtime.loader.ensure(view.first, view.first + view.count + 2, [runtime.reader.store.get().quality]);
    render(view, runtime.pages.get().list);
}
runtime.reader.store.subscribe(update);
runtime.pages.subscribe(update);
update();

const detach = attachKeyboard({
    context: () => ({ paged: runtime.reader.view().paged, zoomed: runtime.reader.store.get().zoom > 1, direction: runtime.reader.store.get().direction }),
    next: runtime.reader.actions.next,
    previous: runtime.reader.actions.previous,
    zoomIn: runtime.reader.actions.zoomIn,
    zoomOut: runtime.reader.actions.zoomOut,
    resetZoom: runtime.reader.actions.resetZoom,
});

// later
detach();
runtime.disconnect();
```

`createReaderRuntime` returns `reader`, `pages`, `ui` and `loader`, plus `changeEpisode`, `updatePages`, `setLoadPages`, `connect` and `disconnect`. Beyond that, the core exports the building blocks the React parts use:

| Area | Exports |
| --- | --- |
| State | `createReader`, `createStore`, `readerView`, `validPreferences`, `DEFAULT_PREFERENCES` |
| Pages | `createPageLoader`, `mergePage`, `missingSheets`, `pageSource`, `effectiveQuality`, `safeUrl`, `PAGE_QUALITIES` |
| Navigation | `visibleSheets`, `nextPosition`, `previousPosition`, `stepForSide`, `counterText`, `sheetLabel`, `sheetNumber` |
| Zoom | `zoomIn`, `zoomOut`, `normalizeZoom`, `fitSheets`, `aspectOf`, `captureAnchor`, `restoreAnchor` |
| Progress | `scrollProgress`, `pagedProgress`, `shouldResume`, `positionFromProgress` |
| Input | `attachKeyboard`, `attachTouchGestures`, `attachWheelZoom`, `attachDragPan` |
| Browser | `attachScrollTracker`, `watchIdle`, `watchMedia`, `matchesMedia`, `watchFullscreen`, `toggleFullscreen`, `fullscreenSupported`, `isFullscreen`, `preloadImages` |
| Text | `en`, `es`, `mergeLabels` |

Each `attach*` and `watch*` function returns another function that removes what it added. A Web Component build is planned; until then, the core is the way to use the reader with Vue, Svelte, Angular or Astro.

## API reference

### `<ComicReader>` and `<Reader.Root>` props

| Prop | Type | Description |
| --- | --- | --- |
| `pages` | `ReaderPage[]` | Required. The episode's pages. |
| `episodeKey` | `string` | Identifies the episode; changing it starts a new one. |
| `loadPages` | `(request) => Promise<Partial<ReaderPage>[]>` | Fetches URLs for sheets `from`–`to` in the given qualities. |
| `onExpired` | `() => void` | An image failed and couldn't be refreshed automatically. |
| `preferences` | `Partial<ReaderPreferences>` | Saved preferences. |
| `onPreferencesChange` | `(preferences: SavedPreferences) => void` | The reader changed a preference. `theme` is only included once one has been chosen. |
| `allowedModes` | `ReadingMode[]` | Limits the available modes. |
| `direction` | `"ltr" \| "rtl"` | Reading direction (paged mode). |
| `initialProgress` | `number` | Saved progress (0–1) to resume from. |
| `onResume` | `({ progress, restart }) => void` | Called after jumping to the saved progress. |
| `onProgress` | `(progress: number) => void` | Reading progress, debounced. |
| `locale` | `ReaderLabels \| "en" \| "es"` | Base language. Defaults to `"en"`. |
| `labels` | `Partial<ReaderLabels>` | Overrides for individual strings. |
| `icons` | `Partial<ReaderIcons>` | Icon overrides. |
| `renderLink` | `RenderLink` | How links are rendered (your router's link). |
| `themeChoice` | `boolean` | Shows the background option in the settings. Defaults to `true`. |
| `keyboard` | `boolean` | Keyboard shortcuts. Defaults to `true`. |
| `referrerPolicy` | `ReferrerPolicy` | Referrer sent with image requests. Defaults to `"strict-origin-when-cross-origin"`. |
| `scroller` | `RefObject<HTMLElement \| null>` | The scroll container in scroll mode, when the reader doesn't scroll with the window. |
| `className`, `style` | | Applied to the root element. |

`<ComicReader>` also takes `title` (content for the start of the bar), `tools` (extra buttons before the settings), `end` (shown after the last page) and `barPosition` (`"top"` or `"bottom"`).

## Development

```sh
pnpm install
pnpm dev         # playground at http://localhost:5310
pnpm test        # Vitest + jsdom
pnpm typecheck
pnpm build       # dist/
pnpm check       # all of the above, as CI runs it
```

The source follows the package layout: `src/core` holds the framework-free logic, one folder per concern (sources, navigation, zoom, state, controllers and so on), `src/react` holds the React parts and hooks, and `src/styles` holds the stylesheet.

## License

MIT © Edward Umaña (kichako)
