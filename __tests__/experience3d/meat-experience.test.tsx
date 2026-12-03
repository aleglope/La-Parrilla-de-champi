import { afterEach, describe, expect, it, vi } from "vitest";
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { translations } from "@/lib/i18n/translations";
import { MEAT_FRIDGE_ASSET } from "@/lib/experience3d/meat-catalog";
import type { MeatScanAsset } from "@/lib/experience3d/meat-scan-catalog";
import MeatFridgeExperience from "@/components/meat/MeatFridgeExperience";
import MeatsPage, { generateMetadata } from "@/app/[lang]/carnes/page";
import MeatFridgeCanvas from "@/components/meat/MeatFridgeCanvas";
import * as THREE from "three";

const settings = vi.hoisted(() => ({ language: "es" as "es" | "gl" }));
const rendererState = vi.hoisted(() => ({ forced: vi.fn(), disposed: vi.fn(), parse: vi.fn() }));
vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();
  return { ...actual, WebGLRenderer: class {
    canvas: HTMLCanvasElement;
    renderLists = { dispose: vi.fn() };
    constructor({ canvas }: { canvas: HTMLCanvasElement }) { this.canvas = canvas; }
    setPixelRatio() {} setSize() {} render() {}
    dispose() { rendererState.disposed(); }
    forceContextLoss() {
      rendererState.forced();
      // Native context loss is queued; a later Strict Mode setup may already be listening.
      queueMicrotask(() => this.canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
    }
  } };
});
vi.mock("three/examples/jsm/loaders/GLTFLoader.js", () => ({ GLTFLoader: class { parseAsync(...args: unknown[]) { return rendererState.parse(...args); } } }));
vi.mock("@/lib/i18n/LanguageContext", () => ({ useLanguage: () => ({ language: settings.language, t: translations[settings.language] }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("next/image", () => ({ default: (props: any) => <img src={props.src} alt={props.alt} /> }));
vi.mock("next/dynamic", () => ({ default: (loader: () => Promise<unknown>) => String(loader).includes("MeatScanDialog")
  ? ({ scan }: { scan: MeatScanAsset }) => <div data-testid="scan-dialog">{scan.name[settings.language]}</div>
  : (props: any) => <div data-testid="canvas" data-command={props.viewCommand?.action} data-sequence={props.viewCommand?.sequence}><button onClick={() => props.onSelect("cachena")}>Canvas selection</button><button onClick={() => props.onError()}>Canvas error</button></div> }));
let root: Root;
let host: HTMLDivElement;
afterEach(() => { if (root) act(() => root.unmount()); host?.remove(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); settings.language = "es"; });
const render = () => {
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  act(() => root.render(<MeatFridgeExperience asset={MEAT_FRIDGE_ASSET} />));
};
const click = (text: string) => { const button = [...host.querySelectorAll("button")].find((b) => b.textContent === text)!; act(() => button.click()); };

describe("meat experience", () => {
  it("mounts the live cabinet immediately and offers only the two scan buttons", () => {
    render();
    expect(host.querySelector('[data-testid="canvas"]')).not.toBeNull();
    expect(host.querySelector("img")).toBeNull();
    expect([...host.querySelectorAll("button[data-cut-id]")].map((button) => button.textContent)).toEqual(["Rubia gallega", "Cachena"]);
    expect(host.textContent).not.toContain("Explorar las vitrinas");
    click("Cachena"); expect(host.querySelector('[data-testid="scan-dialog"]')?.textContent).toBe("Cachena");
  });
  it("opens the same scan dialog from a cabinet hotspot", () => {
    render();
    click("Canvas selection"); expect(host.querySelector('[data-testid="scan-dialog"]')?.textContent).toBe("Cachena");
    expect(host.querySelector('[data-testid="canvas"]')).not.toBeNull();
  });
  it("offers recovery and keeps the list on GPU failure", () => {
    render(); click("Canvas error");
    expect(host.querySelector('[data-testid="canvas"]')).toBeNull(); expect(host.textContent).toContain(translations.es.experience3d.meatError);
    expect(host.querySelector("img")).not.toBeNull();
    click("Rubia gallega"); expect(host.querySelector('[data-testid="scan-dialog"]')?.textContent).toBe("Rubia gallega");
    click(translations.es.experience3d.retry); expect(host.querySelector('[data-testid="canvas"]')).not.toBeNull();
  });
  it("uses the same Galician copy for selection and detail", () => {
    settings.language = "gl"; render(); click("Rubia galega");
    expect(host.querySelector('[data-testid="scan-dialog"]')?.textContent).toBe("Rubia galega");
    expect(host.textContent).toContain(translations.gl.experience3d.meatTitle);
  });
  it("offers separate rotate/zoom actions without replacing the active renderer", () => {
    render();
    const canvas = host.querySelector('[data-testid="canvas"]');
    click(translations.es.experience3d.rotateLeft); expect(canvas?.getAttribute("data-command")).toBe("left");
    click(translations.es.experience3d.rotateRight); expect(canvas?.getAttribute("data-command")).toBe("right");
    click(translations.es.experience3d.zoomIn); expect(canvas?.getAttribute("data-command")).toBe("in");
    click(translations.es.experience3d.zoomOut); expect(canvas?.getAttribute("data-command")).toBe("out");
    expect(host.querySelector('[data-testid="canvas"]')).toBe(canvas); expect(canvas?.getAttribute("data-sequence")).toBe("4");
  });
});

describe("meat server route", () => {
  it("rejects invalid locales and the explicitly disabled public route", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await expect(MeatsPage({ params: { lang: "fr" } })).rejects.toThrow("NOT_FOUND");
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("ENABLE_3D_EXPERIENCES", "false");
    await expect(MeatsPage({ params: { lang: "es" } })).rejects.toThrow("NOT_FOUND");
    await expect(generateMetadata({ params: { lang: "es" } })).rejects.toThrow("NOT_FOUND");
  });
  it("serves the approved public route with the tabletop control and normal indexing", async () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("ENABLE_3D_EXPERIENCES", undefined);
    const page = await MeatsPage({ params: { lang: "es" } });
    const experience = page.props.children.find((child: { type: unknown }) => child.type === MeatFridgeExperience);
    expect(experience.props.tableArEnabled).toBe(true);
    expect(experience.props.asset.dimensions.status).toBe("estimated");
    expect((await generateMetadata({ params: { lang: "es" } })).robots).toBeUndefined();
  });
  it("serves local preview metadata in the selected locale and honors the explicit off switch", async () => {
    vi.stubEnv("NODE_ENV", "development"); vi.stubEnv("ENABLE_3D_EXPERIENCES", undefined);
    const metadata = await generateMetadata({ params: { lang: "gl" } });
    expect(metadata.description).toBe(translations.gl.experience3d.meatMetaDescription);
    expect(metadata.title).toBe(translations.gl.experience3d.meatTitle);
    await expect(MeatsPage({ params: { lang: "gl" } })).resolves.toBeTruthy();
    vi.stubEnv("ENABLE_3D_EXPERIENCES", "false");
    await expect(MeatsPage({ params: { lang: "gl" } })).rejects.toThrow("NOT_FOUND");
  });
});

describe("real canvas effect lifecycle", () => {
  function sharedModel() {
    const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const bitmap = { close: vi.fn() };
    const texture = new THREE.Texture();
    texture.source.data = bitmap;
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const scene = new THREE.Group();
    const first = new THREE.Mesh(geometry, material);
    const second = new THREE.Mesh(geometry, material);
    scene.add(first, second);
    // A second glTF scene may reference the same owned geometry/material/texture.
    const otherScene = new THREE.Group();
    otherScene.add(new THREE.Mesh(geometry, material));
    const dispose = { geometry: vi.spyOn(geometry, "dispose"), material: vi.spyOn(material, "dispose"), texture: vi.spyOn(texture, "dispose"), bitmap: bitmap.close };
    return { scene, scenes: [scene, otherScene], first, second, material, dispose };
  }

  it("shows the cabinet while independent scan requests remain pending", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const fridge = new THREE.Group();
    rendererState.parse.mockReset().mockResolvedValueOnce({ scene: fridge, scenes: [fridge] });
    let requests = 0;
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => ++requests === 1
      ? Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) })
      : new Promise(() => {})));
    host = document.createElement("div"); document.body.append(host); root = createRoot(host);
    await act(async () => root.render(<MeatFridgeCanvas asset={MEAT_FRIDGE_ASSET} selectedId={null} onSelect={() => {}} onError={() => {}} resetVersion={0} viewCommand={null} />));
    expect(requests).toBe(3);
    expect(host.querySelector('[role="status"]')).toBeNull();
  });

  it("disposes a late parsed GLB with shared real Three resources once after the view closes", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const fixture = sharedModel();
    let resolveParse!: (result: { scene: THREE.Group; scenes: THREE.Group[] }) => void;
    rendererState.parse.mockReset().mockReturnValue(new Promise((resolve) => { resolveParse = resolve; }));
    const fetchModel = vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) });
    vi.stubGlobal("fetch", fetchModel);
    const onSelect = vi.fn();
    const onError = vi.fn();
    host = document.createElement("div"); document.body.append(host); root = createRoot(host);
    await act(async () => root.render(<MeatFridgeCanvas asset={MEAT_FRIDGE_ASSET} selectedId={null} onSelect={onSelect} onError={onError} resetVersion={0} viewCommand={null} />));
    expect(rendererState.parse).toHaveBeenCalledTimes(1);
    await act(async () => root.render(<p data-testid="closed">Closed view</p>));
    expect(fetchModel.mock.calls[0][1].signal.aborted).toBe(true);
    Object.values(fixture.dispose).forEach((dispose) => expect(dispose).not.toHaveBeenCalled());
    await act(async () => resolveParse({ scene: fixture.scene, scenes: fixture.scenes }));
    Object.values(fixture.dispose).forEach((dispose) => expect(dispose).toHaveBeenCalledTimes(1));
    expect(host.innerHTML).toBe('<p data-testid="closed">Closed view</p>');
    expect(onSelect).not.toHaveBeenCalled(); expect(onError).not.toHaveBeenCalled();
  });

  it("renders with the source materials and releases shared resources once after closing", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const fixture = sharedModel();
    rendererState.parse.mockReset().mockResolvedValueOnce({ scene: fixture.scene, scenes: fixture.scenes }).mockRejectedValue(new Error("scan unavailable in fixture"));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) }));
    const onSelect = vi.fn(); const onError = vi.fn();
    host = document.createElement("div"); document.body.append(host); root = createRoot(host);
    await act(async () => root.render(<MeatFridgeCanvas asset={MEAT_FRIDGE_ASSET} selectedId="cachena" onSelect={onSelect} onError={onError} resetVersion={0} viewCommand={null} />));
    expect(host.querySelector('[role="status"]')).toBeNull();
    expect(fixture.first.material).toBe(fixture.material);
    expect(fixture.second.material).toBe(fixture.material);
    Object.values(fixture.dispose).forEach((dispose) => expect(dispose).not.toHaveBeenCalled());
    await act(async () => root.render(null));
    Object.values(fixture.dispose).forEach((dispose) => expect(dispose).toHaveBeenCalledTimes(1));
    expect(onSelect).not.toHaveBeenCalled(); expect(onError).not.toHaveBeenCalled();
  });

  it("survives Strict Mode replay, disposes replay resources, and preserves genuine context loss fallback", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    rendererState.forced.mockClear(); rendererState.disposed.mockClear();
    const scene = new THREE.Group();
    rendererState.parse.mockResolvedValue({ scene, scenes: [scene] });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) }));
    const onError = vi.fn();
    host = document.createElement("div"); document.body.append(host); root = createRoot(host);
    await act(async () => {
      root.render(<StrictMode><MeatFridgeCanvas asset={MEAT_FRIDGE_ASSET} selectedId={null} onSelect={() => {}} onError={onError} resetVersion={0} viewCommand={null} /></StrictMode>);
    });
    expect(rendererState.disposed).toHaveBeenCalledTimes(1);
    expect(rendererState.forced).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(host.querySelector('[role="status"]')).toBeNull();
    act(() => host.querySelector("canvas")!.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
    expect(onError).toHaveBeenCalledTimes(1);
    await act(async () => root.render(null));
    expect(rendererState.forced).toHaveBeenCalledTimes(1);
    expect(rendererState.disposed).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
