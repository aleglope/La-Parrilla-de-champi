import "server-only";
import { isMeatFridgeEligible } from "./meat-catalog";

/** An explicit off switch hides the experience and its entry points. */
export function is3dExperienceEnabled(): boolean {
  return process.env.ENABLE_3D_EXPERIENCES !== "false";
}

/** Draft assets are available exclusively to the local development preview. */
export function allows3dDrafts(): boolean {
  return is3dExperienceEnabled() && process.env.NODE_ENV === "development";
}

/** Use the same visibility rule for the route and every entry point. */
export function canShowMeatExperience(): boolean {
  return is3dExperienceEnabled() && isMeatFridgeEligible(allows3dDrafts());
}

/** Allow developers to test the tabletop controls on an unindexed local preview. */
export function canPreviewMeatTableAr(): boolean {
  return process.env.ENABLE_MEAT_TABLE_AR_PREVIEW === "true" && allows3dDrafts();
}

/** Show the approved tabletop experience on the public cabinet and opted-in previews. */
export function canShowMeatTableAr(): boolean {
  return canShowMeatExperience()
    && (process.env.NODE_ENV === "production" || canPreviewMeatTableAr());
}
