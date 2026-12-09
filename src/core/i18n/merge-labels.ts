import { en } from "./en";
import type { ReaderLabels } from "./labels";

/**
 * The strings the reader will use: a base (English by default, or the one passed in) with the app's overrides on top.
 * Pass every string to translate into any language, or just a few to tweak them ("End" → "To be continued").
 */
export function mergeLabels(overrides: Partial<ReaderLabels> = {}, base: ReaderLabels = en): ReaderLabels {
    return { ...base, ...overrides };
}
