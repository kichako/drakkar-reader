import { safeUrl } from "../sources/safe-url";

/**
 * Downloads upcoming images (the next pages) ahead of time so page turns are instant. Low priority, so they don't compete with
 * the sheet being viewed.
 */
export function preloadImages(urls: string[], referrerPolicy?: ReferrerPolicy){
    for (const url of urls) {
        const safe = safeUrl(url);
        if (!safe) continue;
        const image = new Image();
        image.fetchPriority = "low";
        if (referrerPolicy) image.referrerPolicy = referrerPolicy;
        image.src = safe;
    }
}
