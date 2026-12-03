import type { MeatFridgeAsset } from "./types";

export const MEAT_MENU_SECTION_ID = "carnes-a-la-brasa";

export const MEAT_FRIDGE_ASSET: MeatFridgeAsset = {
  src: "/models/fridge/champi-fridge-display.glb", poster: "/images/3d/champi-fridge-display.webp", state: "published",
  dimensions: { width: 1.22, height: 1.5450001, depth: 0.7156069, status: "estimated" },
  appearance: "passed",
  integrity: { bytes: 1430868, sha256: "7a5cf750001811c0ada295f828e24e06457341fd79a7fad5556dfc28edd377ec" },
};

/** Verify the cabinet assets. The exhibit discloses estimated dimensions in its copy. */
export function isMeatFridgeEligible(allowDrafts = false): boolean {
  const asset = MEAT_FRIDGE_ASSET;
  if (!/^\/models\/fridge\/[a-z0-9-]+\.glb$/.test(asset.src)
    || !/^\/images\/3d\/[a-z0-9-]+\.webp$/.test(asset.poster)
    || ![asset.dimensions.width, asset.dimensions.height, asset.dimensions.depth].every((value) => Number.isFinite(value) && value > 0)) return false;
  return allowDrafts || (asset.state === "published" && asset.appearance === "passed"
    && Boolean(asset.integrity
      && Number.isSafeInteger(asset.integrity.bytes) && asset.integrity.bytes > 0
      && /^[a-f0-9]{64}$/.test(asset.integrity.sha256)));
}

