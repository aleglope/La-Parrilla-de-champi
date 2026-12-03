import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MEAT_SCANS } from "@/lib/experience3d/meat-scan-catalog";
import { translations } from "@/lib/i18n/translations";
import MeatScanDialog from "@/components/meat/MeatScanDialog";

vi.mock("@/lib/i18n/LanguageContext", () => ({ useLanguage: () => ({ language: "es", t: translations.es }) }));
vi.mock("@/components/ar/model-viewer-loader", () => ({ loadModelViewer: () => Promise.resolve() }));

let root: Root | undefined;
let host: HTMLDivElement | undefined;
const tableAr = { src: "/models/meat-ar/rubia-gallega.glb", iosSrc: "/models/meat-ar/rubia-gallega.usdz" } as const;

async function mountTableScan(touch = true) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: touch, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value() { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value() { this.open = false; } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root?.render(<MeatScanDialog scan={MEAT_SCANS[0]} tableAr={tableAr} onClose={vi.fn()} />));
  return host;
}

function getTableAction(container: HTMLElement) {
  return Array.from(container.querySelectorAll("button")).find((button) => button.textContent === translations.es.experience3d.viewAR);
}

afterEach(() => {
  vi.useRealTimers();
  if (root) act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.unstubAllGlobals();
});

describe("meat scan detail", () => {
  it("uses the prepared assets in a single viewer with fixed scale and horizontal placement", async () => {
    const container = await mountTableScan();
    const viewer = container.querySelector("model-viewer");
    expect(container.querySelectorAll("model-viewer")).toHaveLength(1);
    expect(viewer?.getAttribute("src")).toBe(tableAr.src);
    expect(viewer?.getAttribute("ios-src")).toBe(tableAr.iosSrc);
    expect(viewer?.hasAttribute("ar")).toBe(true);
    expect(viewer?.getAttribute("ar-modes")).toBe("scene-viewer quick-look");
    expect(viewer?.getAttribute("ar-scale")).toBe("fixed");
    expect(viewer?.getAttribute("ar-placement")).toBe("floor");
    expect(viewer?.querySelector("[slot=ar-button]")?.hasAttribute("hidden")).toBe(true);
    expect(getTableAction(container)).toBeDefined();
  });

  it("reveals the branded action on late capability and hands off synchronously only once per attempt", async () => {
    vi.useFakeTimers();
    const container = await mountTableScan();
    const viewer = container.querySelector("model-viewer")!;
    let capable = false;
    let complete: (() => void) | undefined;
    const activateAR = vi.fn(() => new Promise<void>((resolve) => { complete = resolve; }));
    Object.defineProperties(viewer, { canActivateAR: { get: () => capable }, activateAR: { value: activateAR } });
    await act(async () => viewer.dispatchEvent(new Event("load")));
    expect(getTableAction(container)).toBeDefined();
    capable = true;
    await act(async () => { vi.advanceTimersByTime(250); });
    const action = getTableAction(container);
    expect(action?.classList.contains("brand-btn")).toBe(true);
    act(() => {
      action?.click();
      expect(activateAR).toHaveBeenCalledOnce();
      action?.click();
      expect(activateAR).toHaveBeenCalledOnce();
    });
    expect(action?.disabled).toBe(true);
    await act(async () => complete?.());
    expect(action?.disabled).toBe(false);
    expect(container.querySelector("dialog")?.open).toBe(true);
    expect(container.querySelector("model-viewer")).toBe(viewer);
  });

  it("reports native launch failure without removing the interactive scan", async () => {
    const container = await mountTableScan();
    const viewer = container.querySelector("model-viewer")!;
    Object.defineProperties(viewer, {
      canActivateAR: { value: true },
      activateAR: { value: vi.fn().mockRejectedValue(new Error("Native AR unavailable")) },
    });
    await act(async () => viewer.dispatchEvent(new Event("load")));
    await act(async () => getTableAction(container)?.click());
    expect(container.querySelector("[role=status]")?.textContent).toBe(translations.es.experience3d.arFailed);
    expect(container.querySelector("model-viewer")).toBe(viewer);
    expect(getTableAction(container)?.disabled).toBe(false);
  });

  it("keeps a native failure visible when the launch promise later resolves", async () => {
    const container = await mountTableScan();
    const viewer = container.querySelector("model-viewer")!;
    let capable = true;
    let complete: (() => void) | undefined;
    Object.defineProperties(viewer, {
      canActivateAR: { get: () => capable },
      activateAR: { value: vi.fn(() => new Promise<void>((resolve) => { complete = resolve; })) },
    });
    await act(async () => viewer.dispatchEvent(new Event("load")));
    act(() => getTableAction(container)?.click());
    await act(async () => {
      viewer.dispatchEvent(new CustomEvent("ar-status", { detail: { status: "failed" } }));
      capable = false;
      complete?.();
    });
    expect(container.querySelector("[role=status]")?.textContent).toBe(translations.es.experience3d.arFailed);
    expect(getTableAction(container)).toBeDefined();
  });

  it("returns to the original 3D scan if the table GLB fails to load", async () => {
    const container = await mountTableScan();
    const viewer = container.querySelector("model-viewer")!;
    await act(async () => viewer.dispatchEvent(new Event("error")));

    expect(container.querySelectorAll("model-viewer")).toHaveLength(1);
    const fallback = container.querySelector("model-viewer");
    expect(fallback?.getAttribute("src")).toBe(MEAT_SCANS[0].src);
    expect(fallback?.hasAttribute("ar")).toBe(false);
    await act(async () => fallback?.dispatchEvent(new Event("load")));
    expect(container.querySelector("[role=status]")?.textContent).toBe(translations.es.experience3d.arFailed);
    expect(getTableAction(container)).toBeDefined();
  });

  it("keeps the mobile action visible and gives a direct link after tapping without AR", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const container = await mountTableScan();
    const viewer = container.querySelector("model-viewer")!;
    const activateAR = vi.fn();
    Object.defineProperties(viewer, { canActivateAR: { value: false }, activateAR: { value: activateAR } });
    await act(async () => viewer.dispatchEvent(new Event("load")));
    await act(async () => { vi.advanceTimersByTime(2_000); });
    expect(container.textContent).not.toContain(translations.es.experience3d.tableArBrowserHint);
    await act(async () => getTableAction(container)?.click());
    expect(activateAR).not.toHaveBeenCalled();
    expect(container.textContent).toContain(translations.es.experience3d.tableArBrowserHint);
    const copyButton = [...container.querySelectorAll("button")].find((button) => button.textContent === "Copiar enlace de esta ficha");
    expect(copyButton).toBeDefined();
    await act(async () => copyButton?.click());
    expect(writeText).toHaveBeenCalledWith(window.location.origin + "/es/carnes#ficha-rubia-gallega");
    expect(container.querySelector("model-viewer")).toBe(viewer);
  });

  it("exposes a selectable link if the browser blocks clipboard access", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("Blocked")) } });
    const container = await mountTableScan();
    await act(async () => getTableAction(container)?.click());
    const copyButton = [...container.querySelectorAll("button")].find((button) => button.textContent === translations.es.experience3d.tableArCopyLink);
    await act(async () => copyButton?.click());
    const input = container.querySelector("input");
    expect(input?.readOnly).toBe(true);
    expect(input?.value).toBe(window.location.origin + "/es/carnes#ficha-rubia-gallega");
    expect(container.textContent).not.toContain(translations.es.experience3d.tableArCopied);
  });

  it("does not display an unsupported AR action on desktop", async () => {
    vi.useFakeTimers();
    const container = await mountTableScan(false);
    await act(async () => container.querySelector("model-viewer")?.dispatchEvent(new Event("load")));
    await act(async () => { vi.advanceTimersByTime(2_000); });
    expect(getTableAction(container)).toBeUndefined();
  });

  it("keeps automatic rotation off for reduced motion and permits manual controls", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value() { this.open = true; } });
    Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value() { this.open = false; } });
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const onClose = vi.fn();
    await act(async () => root?.render(<MeatScanDialog scan={MEAT_SCANS[0]} onClose={onClose} />));
    const viewer = host.querySelector("model-viewer");
    expect(viewer?.getAttribute("src")).toBe(MEAT_SCANS[0].src);
    expect(viewer?.hasAttribute("ar")).toBe(false);
    expect(viewer?.hasAttribute("auto-rotate")).toBe(false);
    await act(async () => viewer?.dispatchEvent(new Event("load")));
    expect(host.textContent).toContain(translations.es.experience3d.scanHistory);
    expect(host.querySelector<HTMLButtonElement>("button")?.getAttribute("aria-label")).toBe(translations.es.experience3d.scanClose);
    expect(viewer?.hasAttribute("auto-rotate")).toBe(false);
    const cancel = new Event("cancel", { cancelable: true });
    act(() => host?.querySelector("dialog")?.dispatchEvent(cancel));
    expect(cancel.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("reports a scan that never finishes loading", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value() { this.open = true; } });
    Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value() { this.open = false; } });
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root?.render(<MeatScanDialog scan={MEAT_SCANS[0]} onClose={vi.fn()} />));
    expect(host.querySelector("model-viewer")).not.toBeNull();
    await act(async () => { vi.advanceTimersByTime(30_001); });
    expect(host.querySelector("[role=status]")?.textContent).toBe(translations.es.experience3d.meatError);
  });
});
