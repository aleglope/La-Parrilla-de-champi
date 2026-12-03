import { describe, expect, it } from "vitest";
import { getMeatCutId, isPickThrough, resolveMeatIntersection, isTapGesture } from "@/lib/experience3d/meat-selection";
import type { MeatSceneNode } from "@/lib/experience3d/types";

const node = (userData = {}, parent: MeatSceneNode | null = null): MeatSceneNode => ({ userData, parent });

describe("meat picking", () => {
  it("resolves only known semantic IDs through ancestors", () => {
    expect(getMeatCutId(node({}, node({ meatCutId: "cachena" })))).toBe("cachena");
    expect(getMeatCutId(node({ meatCutId: "invented" }))).toBeNull();
    expect(getMeatCutId(node({ meatCutId: "simmental" }))).toBeNull();
  });
  it("ignores marked glass including ancestor flags", () => {
    const glass = node({}, node({ pickThrough: true }));
    expect(isPickThrough(glass)).toBe(true);
    expect(resolveMeatIntersection([{ object: glass, distance: 1 }, { object: node({ meatCutId: "rubia-gallega" }), distance: 2 }])).toBe("rubia-gallega");
  });
  it("does not pick through opaque structure or unknown meat", () => {
    expect(resolveMeatIntersection([{ object: node(), distance: 1 }, { object: node({ meatCutId: "rubia-gallega" }), distance: 2 }])).toBeNull();
  });
  it("sorts intersections and selects the closest visible meat", () => {
    expect(resolveMeatIntersection([{ object: node({ meatCutId: "rubia-gallega" }), distance: 3 }, { object: node({ meatCutId: "cachena" }), distance: 2 }])).toBe("cachena");
  });
  it("accepts taps and rejects drag, hold, or a cancelled pointer", () => {
    const start = { x: 10, y: 20, time: 100, pointerId: 1 };
    expect(isTapGesture(start, { x: 12, y: 22, time: 200, pointerId: 1 })).toBe(true);
    expect(isTapGesture(start, { x: 30, y: 20, time: 200, pointerId: 1 })).toBe(false);
    expect(isTapGesture(start, { x: 10, y: 20, time: 1100, pointerId: 1 })).toBe(false);
    expect(isTapGesture(start, { x: 10, y: 20, time: 200, pointerId: 2 })).toBe(false);
  });
});
