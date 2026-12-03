import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { allows3dDrafts, canShowMeatExperience, canShowMeatTableAr, canPreviewMeatTableAr, is3dExperienceEnabled } from "@/lib/experience3d/feature";
import { isMeatFridgeEligible } from "@/lib/experience3d/meat-catalog";

afterEach(() => vi.unstubAllEnvs());

describe("3D environment boundary", () => {
  it("enables tabletop AR only for an explicitly opted-in development preview", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_3D_EXPERIENCES", undefined);
    vi.stubEnv("ENABLE_MEAT_TABLE_AR_PREVIEW", undefined);
    expect(canPreviewMeatTableAr()).toBe(false);
    expect(canShowMeatTableAr()).toBe(false);

    vi.stubEnv("ENABLE_MEAT_TABLE_AR_PREVIEW", "true");
    expect(canPreviewMeatTableAr()).toBe(true);
    expect(canShowMeatTableAr()).toBe(true);

    vi.stubEnv("ENABLE_3D_EXPERIENCES", "false");
    expect(canPreviewMeatTableAr()).toBe(false);

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_3D_EXPERIENCES", "true");
    expect(canPreviewMeatTableAr()).toBe(false);
  });
  it("publishes the approved experience by default and allows explicitly disabling it", () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("ENABLE_3D_EXPERIENCES", undefined);
    expect(is3dExperienceEnabled()).toBe(true);
    expect(allows3dDrafts()).toBe(false);
    expect(isMeatFridgeEligible()).toBe(true);
    expect(canShowMeatExperience()).toBe(true);
    expect(canShowMeatTableAr()).toBe(true);
    vi.stubEnv("ENABLE_3D_EXPERIENCES", "false");
    expect(canShowMeatExperience()).toBe(false);
    expect(canShowMeatTableAr()).toBe(false);
  });
  it("permits development preview and supports an explicit local off switch", () => {
    vi.stubEnv("NODE_ENV", "development"); vi.stubEnv("ENABLE_3D_EXPERIENCES", undefined);
    expect(allows3dDrafts()).toBe(true);
    expect(isMeatFridgeEligible(true)).toBe(true);
    expect(canShowMeatExperience()).toBe(true);
    vi.stubEnv("ENABLE_3D_EXPERIENCES", "false");
    expect(is3dExperienceEnabled()).toBe(false);
    expect(allows3dDrafts()).toBe(false);
    expect(canShowMeatExperience()).toBe(false);
  });
});
