import type { Locale } from "@/i18n-config";

export type LocalizedText = Record<Locale, string>;
export type AssetState = "draft" | "published";
export type ReviewStatus = "pending" | "passed";

/** Physical dimensions in metres; estimated measurements never imply calibration. */
export interface PhysicalDimensions {
  width: number;
  height: number;
  depth: number;
  status: "estimated" | "validated";
}

export interface AssetIntegrity {
  bytes: number;
  sha256: string;
}

export interface DishARAsset {
  dishId: string;
  revision: string;
  src: string;
  iosSrc: string;
  poster: string;
  state: AssetState;
  dimensions: PhysicalDimensions;
  qa: Record<"appearance" | "portion" | "ios" | "android", ReviewStatus>;
  integrity?: { glb: AssetIntegrity; usdz: AssetIntegrity };
}

export type MeatCutId = "rubia-gallega" | "cachena";

export interface MeatFridgeAsset {
  src: string;
  poster: string;
  state: AssetState;
  dimensions: PhysicalDimensions;
  appearance: ReviewStatus;
  integrity?: AssetIntegrity;
}

/** Structural shape lets selection rules work independently of the rendering library. */
export interface MeatSceneNode {
  userData: Record<string, unknown>;
  parent: MeatSceneNode | null;
}
