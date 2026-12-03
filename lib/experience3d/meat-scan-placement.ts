import * as THREE from "three";
import type { MeatScanShelf } from "./meat-scan-catalog";

/** Preserve the imported scene and place a scaled wrapper on a shelf. */
export function placeMeatScan(source: THREE.Object3D, shelf: MeatScanShelf): THREE.Group {
  const placed = new THREE.Group();
  placed.rotation.y = shelf.yaw;
  placed.add(source);
  placed.updateMatrixWorld(true);
  const initial = new THREE.Box3().setFromObject(placed);
  const width = initial.getSize(new THREE.Vector3()).x;
  if (!Number.isFinite(width) || width <= 0) throw new Error("Meat scan has no usable bounds");
  placed.scale.setScalar(shelf.width / width);
  placed.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(placed);
  const center = bounds.getCenter(new THREE.Vector3());
  placed.position.set(shelf.x - center.x, shelf.y - bounds.min.y, shelf.z - center.z);
  placed.updateMatrixWorld(true);
  return placed;
}
