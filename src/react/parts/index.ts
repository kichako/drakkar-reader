import { Bar, Floating } from "./chrome";
import { Counter, LiveRegion } from "./counter";
import { FullscreenButton } from "./fullscreen-button";
import { Link } from "./link";
import { NextPage, PreviousPage } from "./page-buttons";
import { PageImage } from "./page-image";
import { PagedPages } from "./paged-pages";
import { Pages } from "./pages";
import { ProgressBar } from "./progress-bar";
import { Root } from "./root";
import { ScrollPages } from "./scroll-pages";
import { Settings } from "./settings";
import { Shortcuts } from "./shortcuts";
import { ZoomControls } from "./zoom-controls";

/** The reader parts, to arrange freely inside <Reader.Root>. */
export const Reader = {
    Root,
    Pages,
    ScrollPages,
    PagedPages,
    PageImage,
    Bar,
    Floating,
    Counter,
    LiveRegion,
    ProgressBar,
    PreviousPage,
    NextPage,
    ZoomControls,
    FullscreenButton,
    Settings,
    Shortcuts,
    Link,
};

export type { ReaderRootProps } from "./root";
