import { PAGE_QUALITIES } from "../types/page";
import type { ReaderPreferences } from "../types";

// Allowed values for each preference. External input (app storage, sometimes hand-edited) is filtered against this.
const ALLOWED: { [Key in keyof ReaderPreferences]: readonly ReaderPreferences[Key][] } = {
    mode: ["scroll", "paged"],
    layout: ["single", "double"],
    quality: PAGE_QUALITIES,
    theme: ["light", "dark"],
};

/** Only known preferences with a valid value; anything else (extra keys, made-up values) is dropped. */
export function validPreferences(input: Partial<Record<keyof ReaderPreferences, unknown>> | undefined): Partial<ReaderPreferences> {
    const result: Partial<Record<keyof ReaderPreferences, unknown>> = {};
    for (const key of Object.keys(ALLOWED) as (keyof ReaderPreferences)[]) {
        const value = input?.[key];
        if ((ALLOWED[key] as readonly unknown[]).includes(value)) result[key] = value;
    }
    return result as Partial<ReaderPreferences>;
}
