import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NeonSignCanvas } from "@/components/rotulos/NeonSignCanvas";

const { createRenderer, loadModel } = vi.hoisted(() => ({
  createRenderer: vi.fn(),
  loadModel: vi.fn(),
}));

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();
  return {
    ...actual,
    WebGLRenderer: class {
      constructor(options: unknown) {
        return createRenderer(options);
      }
    },
    PMREMGenerator: class {
      fromScene() {
        return new actual.WebGLRenderTarget();
      }
      dispose() {}
    },
  };
});

vi.mock("three/examples/jsm/loaders/GLTFLoader.js", () => ({
  GLTFLoader: class {
    setDRACOLoader() {}
    load(...args: unknown[]) {
      loadModel(...args);
    }
  },
}));

vi.mock("three/examples/jsm/loaders/DRACOLoader.js", () => ({
  DRACOLoader: class {
    setDecoderPath() {}
    dispose() {}
  },
}));

describe("Rótulos 3D de la carta", () => {
  let host: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    for (const name of ["IntersectionObserver", "ResizeObserver"]) {
      vi.stubGlobal(name, class {
        observe() {}
        disconnect() {}
      });
    }
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    createRenderer.mockReset();
    loadModel.mockReset();
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  it("mantiene la carta y el otro rótulo si falla un contexto", () => {
    const canvas = document.createElement("canvas");
    createRenderer
      .mockImplementationOnce(() => {
        throw new Error("Error creating WebGL context.");
      })
      .mockReturnValueOnce({
        domElement: canvas,
        setPixelRatio: vi.fn(),
        forceContextLoss: vi.fn(),
        dispose: vi.fn(),
      });

    act(() => {
      root.render(
        <>
          <a href="tel:+34711224328">Reservar</a>
          <NeonSignCanvas src="/primero.glb" alt="Primer rótulo" />
          <NeonSignCanvas src="/segundo.glb" alt="Segundo rótulo" />
          <button>Postres</button>
        </>
      );
    });

    expect(host.querySelector("a")?.getAttribute("href")).toBe("tel:+34711224328");
    expect(host.querySelector("button")?.textContent).toBe("Postres");
    const primero = host.querySelector('[aria-label="Primer rótulo"]');
    expect(primero?.getAttribute("data-estado")).toBe("error");
    expect(primero?.getAttribute("aria-hidden")).toBe("true");
    expect(primero?.querySelector("canvas")).toBeNull();
    const segundo = host.querySelector('[aria-label="Segundo rótulo"]');
    expect(segundo?.querySelector("canvas")).toBe(canvas);
    expect(loadModel).toHaveBeenCalledTimes(1);
    expect(loadModel.mock.calls[0][0]).toBe("/segundo.glb");
  });
});
