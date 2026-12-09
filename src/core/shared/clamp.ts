/** The value constrained to [min, max]. */
export function clamp(value: number, min: number, max: number){
    return Math.min(Math.max(value, min), max);
}
