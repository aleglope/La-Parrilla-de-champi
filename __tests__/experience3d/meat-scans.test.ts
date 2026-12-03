import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { MEAT_SCANS } from "@/lib/experience3d/meat-scan-catalog";
import { placeMeatScan } from "@/lib/experience3d/meat-scan-placement";

describe("restaurant meat scans", () => {
  it("maps only the two approved local scans to distinct files", () => {
    expect(MEAT_SCANS.map((scan) => scan.id)).toEqual(["rubia-gallega", "cachena"]);
    expect(new Set(MEAT_SCANS.map((scan) => scan.src)).size).toBe(2);
    expect(MEAT_SCANS.every((scan) => /^\/models\/fridge\/[a-z0-9-]+\.glb$/.test(scan.src))).toBe(true);
  });

  it("fits a scan to its shelf without shifting the original asset", () => {
    const root = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.3));
    root.add(mesh);
    const before = mesh.position.clone();
    const placed = placeMeatScan(root, { x: -0.38, y: 0.555, z: 0.01, width: 0.26, yaw: 0 });
    const bounds = new THREE.Box3().setFromObject(placed);
    expect(bounds.min.y).toBeCloseTo(0.555, 3);
    expect(bounds.getCenter(new THREE.Vector3()).x).toBeCloseTo(-0.38, 3);
    expect(bounds.getCenter(new THREE.Vector3()).z).toBeCloseTo(0.01, 3);
    expect(bounds.getSize(new THREE.Vector3()).x).toBeCloseTo(0.26, 3);
    expect(mesh.position.equals(before)).toBe(true);
  });
});
