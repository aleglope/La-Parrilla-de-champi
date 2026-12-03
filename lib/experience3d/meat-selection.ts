import { getMeatScan } from "./meat-scan-catalog";
import type { MeatCutId, MeatSceneNode } from "./types";

/** Read semantic extras from the hit mesh or its parent collection. */
export function getMeatCutId(node: MeatSceneNode | null): MeatCutId | null {
  for (let current = node; current; current = current.parent) {
    const scan = getMeatScan(current.userData.meatCutId);
    if (scan) return scan.id;
  }
  return null;
}

/** Only explicitly marked display glass may be crossed by a picking ray. */
export function isPickThrough(node: MeatSceneNode | null): boolean {
  for (let current = node; current; current = current.parent) {
    if (current.userData.pickThrough === true) return true;
  }
  return false;
}

/** The closest solid hit decides selection, including unknown pieces and frame blockers. */
export function resolveMeatIntersection(hits: readonly { object: MeatSceneNode; distance: number }[]): MeatCutId | null {
  const hit = [...hits].sort((a, b) => a.distance - b.distance).find(({ object }) => !isPickThrough(object));
  return hit ? getMeatCutId(hit.object) : null;
}

export interface PointerSample { x: number; y: number; time: number; pointerId: number }

/** Rotation, a long press and a different pointer must not activate a meat item. */
export function isTapGesture(start: PointerSample, end: PointerSample): boolean {
  return start.pointerId === end.pointerId && end.time >= start.time && end.time - start.time <= 600
    && Math.hypot(end.x - start.x, end.y - start.y) <= 8;
}
