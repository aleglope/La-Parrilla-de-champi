// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MEAT_FRIDGE_ASSET } from "@/lib/experience3d/meat-catalog";
import { getMeatScan, MEAT_SCANS } from "@/lib/experience3d/meat-scan-catalog";
import type { AssetIntegrity } from "@/lib/experience3d/types";

function checkFile(src: string, integrity?: AssetIntegrity) {
  const bytes = readFileSync(resolve(process.cwd(), "public", src.slice(1)));
  expect(bytes.length).toBe(integrity?.bytes);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(integrity?.sha256);
  return bytes;
}

function readGLB(bytes: Buffer) {
  expect(bytes.toString("ascii", 0, 4)).toBe("glTF");
  expect(bytes.readUInt32LE(4)).toBe(2);
  expect(bytes.readUInt32LE(8)).toBe(bytes.length);
  return JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12))) as {
    buffers: Array<{ uri?: string }>;
    extensionsUsed?: string[];
    images?: Array<{ uri?: string; bufferView?: number; mimeType?: string }>;
    nodes: Array<{ extras?: { meatCutId?: string; pickThrough?: boolean } }>;
  };
}

describe("shipped 3D assets", () => {
  it("keeps the cabinet export free of old meats and preserves its selectable glass", () => {
    const bytes = checkFile(MEAT_FRIDGE_ASSET.src, MEAT_FRIDGE_ASSET.integrity);
    const model = readGLB(bytes);
    expect(bytes.length).toBeLessThanOrEqual(8_000_000);
    expect(model.nodes.some((node) => node.extras?.meatCutId)).toBe(false);
    expect(model.nodes.filter((node) => node.extras?.pickThrough)).toHaveLength(2);
    expect(model.buffers.every((buffer) => !buffer.uri)).toBe(true);
    expect((model.images ?? []).every((image) => image.bufferView !== undefined)).toBe(true);
  });

  it.each(MEAT_SCANS)("keeps the active $id scan self-contained", (scan) => {
    const bytes = readFileSync(resolve(process.cwd(), "public", scan.src.slice(1)));
    const model = readGLB(bytes);
    expect(model.buffers.every((buffer) => !buffer.uri)).toBe(true);
    expect(model.images?.length).toBeGreaterThan(0);
    expect(model.images?.every((image) => image.bufferView !== undefined)).toBe(true);
  });

  it.each(["rubia-gallega", "cachena"])("ships standalone Android and iPhone exports for %s", (id) => {
    const tableAr = getMeatScan(id)?.tableAr;
    if (!tableAr) throw new Error(`Missing tabletop AR exports for ${id}`);
    const glb = readGLB(readFileSync(resolve(process.cwd(), "public", tableAr.src.slice(1))));
    expect(glb.buffers.every((buffer) => !buffer.uri)).toBe(true);
    expect(glb.images?.every((image) => image.bufferView !== undefined)).toBe(true);
    const sceneViewerExtensions = ["KHR_materials_unlit", "KHR_texture_transform", "KHR_materials_pbrSpecularGlossiness"];
    expect(glb.extensionsUsed?.every((extension) => sceneViewerExtensions.includes(extension)) ?? true).toBe(true);

    const usdz = readFileSync(resolve(process.cwd(), "public", tableAr.iosSrc.slice(1)));
    expect(usdz.readUInt32LE(0)).toBe(0x04034b50);
    expect(usdz.readUInt16LE(8)).toBe(0);
  });
});
