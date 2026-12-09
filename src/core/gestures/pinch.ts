import { normalizeZoom } from "../zoom/steps";

/** Distance between two fingers. */
export function fingerDistance(a: { clientX: number; clientY: number }, b: { clientX: number; clientY: number }){
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

/** Zoom after spreading or pinching: the starting zoom scaled by how much the finger distance changed. */
export function pinchZoom(startZoom: number, startDistance: number, distance: number){
    return startDistance > 0 ? normalizeZoom(startZoom * (distance / startDistance)) : startZoom;
}
