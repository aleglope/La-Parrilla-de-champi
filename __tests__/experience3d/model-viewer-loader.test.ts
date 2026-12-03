import { afterEach, describe, expect, it, vi } from "vitest";
import { loadModelViewer } from "@/components/ar/model-viewer-loader";

afterEach(() => {
  document.querySelectorAll("script[data-dish-model-viewer]").forEach((script) => script.remove());
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("lazy model-viewer registration", () => {
  it("shares a single request, removes a failed script and allows retry", async () => {
    vi.spyOn(customElements, "get").mockReturnValue(undefined);
    vi.spyOn(customElements, "whenDefined").mockReturnValue(new Promise(() => {}));
    const first = loadModelViewer();
    const second = loadModelViewer();
    expect(second).toBe(first);
    const script = document.querySelector<HTMLScriptElement>("script[data-dish-model-viewer]")!;
    expect(script.type).toBe("module");
    expect(script.getAttribute("src")).toBe("/vendor/model-viewer-4.4.0.min.js");
    script.dispatchEvent(new Event("error"));
    await expect(first).rejects.toThrow();
    expect(document.querySelector("script[data-dish-model-viewer]")).toBeNull();
    const retry = loadModelViewer();
    expect(retry).not.toBe(first);
    const retryScript = document.querySelector<HTMLScriptElement>("script[data-dish-model-viewer]")!;
    expect(retryScript.getAttribute("src")).toBe("/vendor/model-viewer-4.4.0.min.js?retry=1");
    expect(retryScript.src).not.toBe(script.src);
    retryScript.dispatchEvent(new Event("error"));
    await expect(retry).rejects.toThrow();
  });

  it("times out registration without leaving a permanent loading state", async () => {
    vi.useFakeTimers();
    vi.spyOn(customElements, "get").mockReturnValue(undefined);
    vi.spyOn(customElements, "whenDefined").mockReturnValue(new Promise(() => {}));
    const request = loadModelViewer();
    const assertion = expect(request).rejects.toThrow("timed out");
    await vi.advanceTimersByTimeAsync(20_000);
    await assertion;
    expect(document.querySelector("script[data-dish-model-viewer]")).toBeNull();
  });

  it("reuses an already registered element without loading a script", async () => {
    vi.spyOn(customElements, "get").mockReturnValue(class extends HTMLElement {});
    await loadModelViewer();
    expect(document.querySelector("script[data-dish-model-viewer]")).toBeNull();
  });
});
