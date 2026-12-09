import { clamp } from "../shared/clamp";
import { FINISHED, STARTED } from "./thresholds";

/** Whether saved progress is worth resuming: neither barely opened nor finished. */
export function shouldResume(saved: number | null | undefined): saved is number {
    return typeof saved === "number" && saved >= STARTED && saved < FINISHED;
}

/** The paged-mode sheet for a saved progress value (the inverse of `pagedProgress`). */
export function positionFromProgress(saved: number, total: number){
    return clamp(Math.round(saved * (total + 1)) - 1, 0, Math.max(total - 1, 0));
}
