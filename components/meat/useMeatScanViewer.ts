import { useEffect, useRef, useState } from "react";
import { loadModelViewer } from "@/components/ar/model-viewer-loader";
import type { MeatTableArAsset } from "@/lib/experience3d/meat-scan-catalog";

interface ScanViewerElement extends HTMLElement {
  cameraOrbit: string;
  getCameraOrbit: () => { theta: number; phi: number; radius: number };
  jumpCameraToGoal: () => void;
  readonly canActivateAR: boolean;
  activateAR: () => Promise<void>;
}

const AR_CHECK_INTERVAL_MS = 100;
const AR_CHECK_LIMIT = 20;

function createViewer(src: string, name: string, iosSrc?: string): ScanViewerElement {
  const viewer = document.createElement("model-viewer") as ScanViewerElement;
  viewer.setAttribute("src", src);
  viewer.setAttribute("alt", name);
  viewer.setAttribute("camera-controls", "");
  viewer.setAttribute("touch-action", "pan-y");
  viewer.setAttribute("interaction-prompt", "none");
  viewer.setAttribute("loading", "eager");
  viewer.setAttribute("camera-orbit", "25deg 65deg auto");
  viewer.setAttribute("auto-rotate-delay", "0");
  viewer.setAttribute("rotation-per-second", "6deg");
  viewer.setAttribute("shadow-intensity", "0.5");
  viewer.style.cssText = "display:block;width:100%;height:100%;background:transparent;";

  if (iosSrc) {
    viewer.setAttribute("ios-src", iosSrc);
    viewer.setAttribute("ar", "");
    viewer.setAttribute("ar-modes", "scene-viewer quick-look");
    viewer.setAttribute("ar-scale", "fixed");
    viewer.setAttribute("ar-placement", "floor");
    const defaultAction = document.createElement("span");
    defaultAction.slot = "ar-button";
    defaultAction.hidden = true;
    viewer.append(defaultAction);
  }

  return viewer;
}

export function useMeatScanViewer(src: string, name: string, tableAr?: MeatTableArAsset) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<ScanViewerElement | null>(null);
  const mediaRef = useRef<MediaQueryList | null>(null);
  const pendingLaunch = useRef<object | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [isPlaying, setIsPlaying] = useState(false);
  const [capability, setCapability] = useState<"checking" | "supported" | "unsupported">("checking");
  const [launch, setLaunch] = useState<"idle" | "opening" | "failed">("idle");
  const [isTouch, setIsTouch] = useState(false);
  const arSrc = tableAr?.src;
  const iosSrc = tableAr?.iosSrc;

  useEffect(() => {
    let active = true;
    let removeViewer: (() => void) | undefined;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    mediaRef.current = media;
    setPhase("loading");
    setCapability("checking");
    setLaunch("idle");
    setIsPlaying(!media.matches);
    setIsTouch(Boolean(iosSrc) && window.matchMedia("(pointer: coarse)").matches);

    const handleMotionChange = () => { if (media.matches) setIsPlaying(false); };
    media.addEventListener("change", handleMotionChange);

    function showViewer(modelSrc: string, modelIosSrc?: string) {
      if (!active || !hostRef.current) return;
      const viewer = createViewer(modelSrc, name, modelIosSrc);
      viewerRef.current = viewer;
      let capabilityTimer: number | undefined;

      function handleLoad() {
        window.clearTimeout(loadTimer);
        setPhase("ready");
        if (!modelIosSrc) return;
        if (viewer.canActivateAR) {
          setCapability("supported");
          return;
        }

        // The SDK exposes a getter and may finish platform detection after the scan loads.
        let attempts = 0;
        capabilityTimer = window.setInterval(() => {
          attempts += 1;
          if (!viewer.canActivateAR && attempts < AR_CHECK_LIMIT) return;
          window.clearInterval(capabilityTimer);
          setCapability(viewer.canActivateAR ? "supported" : "unsupported");
        }, AR_CHECK_INTERVAL_MS);
      }

      function handleError() {
        removeViewer?.();
        if (modelIosSrc) {
          setPhase("loading");
          setCapability("unsupported");
          setLaunch("failed");
          showViewer(src);
        } else {
          setLaunch("idle");
          setPhase("error");
        }
      }

      function handleARStatus(event: Event) {
        if ((event as CustomEvent<{ status: string }>).detail?.status !== "failed") return;
        pendingLaunch.current = null;
        setLaunch("failed");
        // The SDK emits failure before updating canActivateAR when it switches mode.
        queueMicrotask(() => {
          if (viewerRef.current !== viewer) return;
          setCapability(viewer.canActivateAR ? "supported" : "unsupported");
        });
      }

      const loadTimer = window.setTimeout(handleError, 30_000);
      viewer.addEventListener("load", handleLoad, { once: true });
      viewer.addEventListener("error", handleError);
      if (modelIosSrc) viewer.addEventListener("ar-status", handleARStatus);
      removeViewer = () => {
        window.clearTimeout(loadTimer);
        window.clearInterval(capabilityTimer);
        viewer.removeEventListener("load", handleLoad);
        viewer.removeEventListener("error", handleError);
        viewer.removeEventListener("ar-status", handleARStatus);
        viewer.remove();
        viewerRef.current = null;
        pendingLaunch.current = null;
      };
      hostRef.current.append(viewer);
    }

    loadModelViewer()
      .then(() => showViewer(arSrc ?? src, iosSrc))
      .catch(() => { if (active) setPhase("error"); });

    return () => {
      active = false;
      media.removeEventListener("change", handleMotionChange);
      removeViewer?.();
      mediaRef.current = null;
    };
  }, [src, name, arSrc, iosSrc]);

  useEffect(() => {
    viewerRef.current?.toggleAttribute("auto-rotate", isPlaying);
  }, [isPlaying, phase]);

  function rotate(direction: -1 | 1) {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const orbit = viewer.getCameraOrbit();
    viewer.cameraOrbit = `${orbit.theta + direction * 0.3}rad ${orbit.phi}rad ${orbit.radius}m`;
    if (mediaRef.current?.matches) viewer.jumpCameraToGoal();
  }

  function openTableAR() {
    const viewer = viewerRef.current;
    if (phase !== "ready" || !viewer?.canActivateAR || pendingLaunch.current) return;
    const attempt = {};
    pendingLaunch.current = attempt;
    setLaunch("opening");

    function complete(next: "idle" | "failed") {
      if (pendingLaunch.current !== attempt) return;
      pendingLaunch.current = null;
      setLaunch(next);
    }

    // The native viewer needs the trusted tap. Call it before awaiting anything.
    try {
      viewer.activateAR().then(() => complete("idle"), () => complete("failed"));
    } catch {
      complete("failed");
    }
  }

  return { hostRef, phase, isPlaying, setIsPlaying, rotate, capability, launch, openTableAR, isTouch };
}
