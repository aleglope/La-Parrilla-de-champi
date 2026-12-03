"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { isTapGesture, resolveMeatIntersection, type PointerSample } from "@/lib/experience3d/meat-selection";
import { MEAT_SCANS } from "@/lib/experience3d/meat-scan-catalog";
import { placeMeatScan } from "@/lib/experience3d/meat-scan-placement";
import type { MeatCutId, MeatFridgeAsset } from "@/lib/experience3d/types";

export interface MeatViewCommand { action: "left" | "right" | "in" | "out"; sequence: number }

interface MeatFridgeCanvasProps {
  asset: MeatFridgeAsset;
  selectedId: MeatCutId | null;
  onSelect: (id: MeatCutId) => void;
  onError: () => void;
  resetVersion: number;
  viewCommand: MeatViewCommand | null;
}

/** Release only the resources belonging to this independently loaded model. */
function disposeModels(roots: readonly THREE.Object3D[]) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  roots.forEach((root) => root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
  }));
  materials.forEach((material) => Object.values(material).forEach((value) => { if (value instanceof THREE.Texture) textures.add(value); }));
  const images = new Set<{ close: () => void }>();
  textures.forEach((texture) => {
    const image: unknown = texture.source.data;
    if (image && typeof image === "object" && "close" in image && typeof image.close === "function") images.add(image as { close: () => void });
    texture.dispose();
  });
  images.forEach((image) => image.close());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

export default function MeatFridgeCanvas({ asset, selectedId, onSelect, onError, resetVersion, viewCommand }: MeatFridgeCanvasProps) {
  const { t, language } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const commandRef = useRef<((action: MeatViewCommand["action"]) => void) | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { resetRef.current?.(); }, [resetVersion]);
  useEffect(() => { if (viewCommand) commandRef.current?.(viewCommand.action); }, [viewCommand]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    setIsLoading(true);
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" }); }
    catch { onError(); return; }

    let isDisposed = false;
    let isInView = true;
    let frame: number | null = null;
    let model: THREE.Object3D | null = null;
    let ownedScenes: THREE.Object3D[] = [];
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    const controls = new OrbitControls(camera, canvas);
    // Direct manipulation needs no inertial or autonomous animation loop.
    controls.enableDamping = false;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI / 3;
    controls.maxPolarAngle = Math.PI * 0.58;
    controls.minAzimuthAngle = -Math.PI * 0.42;
    controls.maxAzimuthAngle = Math.PI * 0.42;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x454254, 2.2));
    const frontLight = new THREE.DirectionalLight(0xfff5ec, 3.2);
    frontLight.position.set(1, 3, 4);
    scene.add(frontLight);
    const raycaster = new THREE.Raycaster();
    const meshes: THREE.Mesh[] = [];
    const scanAnchors = new Map<MeatCutId, THREE.Object3D>();
    const hotspotButtons = new Map(MEAT_SCANS.map((scan) => [scan.id, overlayRef.current?.querySelector<HTMLButtonElement>(`[data-scan-id="${scan.id}"]`)]));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => { if (!isDisposed && !model) { controller.abort(); onError(); } }, 30000);

    function updateHotspots() {
      scanAnchors.forEach((anchor, id) => {
        const button = hotspotButtons.get(id);
        if (!button) return;
        const point = anchor.getWorldPosition(new THREE.Vector3()).project(camera);
        const visible = point.z > -1 && point.z < 1 && Math.abs(point.x) < 0.94 && Math.abs(point.y) < 0.94;
        button.style.visibility = visible ? "visible" : "hidden";
        if (visible) {
          button.style.left = `${(point.x + 1) * 50}%`;
          button.style.top = `${(1 - point.y) * 50}%`;
        }
      });
    }
    function invalidate() {
      if (isDisposed || document.hidden || !isInView || frame !== null) return;
      frame = requestAnimationFrame(() => { frame = null; if (!isDisposed && !document.hidden && isInView) { renderer.render(scene, camera); updateHotspots(); } });
    }
    function resize() {
      const width = host!.clientWidth;
      const height = host!.clientHeight;
      if (!width || !height || isDisposed) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      invalidate();
    }
    function reset() {
      if (!model) return;
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const distance = Math.max(size.y, size.x / camera.aspect) / (2 * Math.tan(halfFov)) * 1.18 + size.z / 2;
      camera.position.set(center.x, center.y + size.y * 0.02, center.z + distance);
      controls.target.copy(center);
      controls.minDistance = Math.max(size.y * 0.7, 0.5);
      controls.maxDistance = distance * 1.6;
      controls.update();
      invalidate();
    }
    resetRef.current = reset;
    commandRef.current = (action) => {
      if (!model) return;
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      if (action === "left") spherical.theta -= 0.16;
      if (action === "right") spherical.theta += 0.16;
      if (action === "in") spherical.radius *= 0.85;
      if (action === "out") spherical.radius /= 0.85;
      spherical.theta = THREE.MathUtils.clamp(spherical.theta, controls.minAzimuthAngle, controls.maxAzimuthAngle);
      spherical.radius = THREE.MathUtils.clamp(spherical.radius, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
      controls.update(); invalidate();
    };
    controls.addEventListener("change", invalidate);
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);
    window.addEventListener("resize", resize);
    const intersectionObserver = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => { isInView = entry.isIntersecting; invalidate(); }) : null;
    intersectionObserver?.observe(host);
    document.addEventListener("visibilitychange", invalidate);
    function handleContextLoss(event: Event) { event.preventDefault(); if (!isDisposed) onError(); }
    canvas.addEventListener("webglcontextlost", handleContextLoss);
    let pointer: PointerSample | null = null;
    let maxTravel = 0;
    let hasMultiplePointers = false;
    const activePointers = new Set<number>();
    function sample(event: PointerEvent): PointerSample { return { x: event.clientX, y: event.clientY, time: event.timeStamp, pointerId: event.pointerId }; }
    function handlePointerDown(event: PointerEvent) {
      if (event.button !== 0) return;
      activePointers.add(event.pointerId);
      if (activePointers.size > 1) hasMultiplePointers = true;
      if (activePointers.size === 1) { pointer = sample(event); maxTravel = 0; hasMultiplePointers = false; }
    }
    function handlePointerMove(event: PointerEvent) {
      if (pointer?.pointerId === event.pointerId) maxTravel = Math.max(maxTravel, Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y));
    }
    function handlePointerUp(event: PointerEvent) {
      activePointers.delete(event.pointerId);
      if (!pointer || pointer.pointerId !== event.pointerId) return;
      const start = pointer; pointer = null;
      if (!model || hasMultiplePointers || maxTravel > 8 || !isTapGesture(start, sample(event))) return;
      const bounds = canvas!.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1), camera);
      const visibleMeshes = meshes.filter((mesh) => { for (let node: THREE.Object3D | null = mesh; node; node = node.parent) if (!node.visible) return false; return true; });
      const id = resolveMeatIntersection(raycaster.intersectObjects(visibleMeshes, false));
      if (id) onSelect(id);
    }
    function handlePointerCancel(event: PointerEvent) { activePointers.delete(event.pointerId); pointer = null; hasMultiplePointers = true; }
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerCancel);
    resize();

    function registerMeshes(root: THREE.Object3D) {
      root.traverse((object) => {
        if (object instanceof THREE.Mesh) meshes.push(object);
      });
    }

    async function loadScan(fridge: THREE.Object3D, scan: typeof MEAT_SCANS[number]) {
      let parsed: Awaited<ReturnType<GLTFLoader["parseAsync"]>> | null = null;
      let isAdopted = false;
      try {
        const scanResponse = await fetch(scan.src, { signal: controller.signal });
        if (!scanResponse.ok) throw new Error(`Scan response: ${scanResponse.status}`);
        const scanData = await scanResponse.arrayBuffer();
        if (isDisposed) return;
        parsed = await new GLTFLoader().parseAsync(scanData, scan.src.slice(0, scan.src.lastIndexOf("/") + 1));
        if (isDisposed) { disposeModels(parsed.scenes); return; }
        const placed = placeMeatScan(parsed.scene, scan.shelf);
        placed.userData.meatCutId = scan.id;
        fridge.add(placed);
        ownedScenes.push(...parsed.scenes);
        isAdopted = true;
        fridge.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(placed);
        const point = new THREE.Vector3(bounds.getCenter(new THREE.Vector3()).x, bounds.max.y + 0.025, bounds.max.z + 0.025);
        const anchor = new THREE.Object3D();
        placed.add(anchor);
        anchor.position.copy(placed.worldToLocal(point));
        scanAnchors.set(scan.id, anchor);
        registerMeshes(placed);
        invalidate();
      } catch (error) {
        if (parsed && !isAdopted && !isDisposed) disposeModels(parsed.scenes);
        if (!isDisposed && !controller.signal.aborted) console.warn("Meat scan unavailable:", scan.id, error);
      }
    }

    async function loadModel() {
      try {
        const response = await fetch(asset.src, { signal: controller.signal });
        if (!response.ok) throw new Error(`Model response: ${response.status}`);
        const data = await response.arrayBuffer();
        if (isDisposed) return;
        const result = await new GLTFLoader().parseAsync(data, asset.src.slice(0, asset.src.lastIndexOf("/") + 1));
        if (isDisposed) { disposeModels(result.scenes); return; }
        const fridge = result.scene;
        model = fridge;
        // Keep all scenes owned until cleanup: their buffers and textures may be shared.
        ownedScenes = result.scenes;
        registerMeshes(fridge);
        scene.add(fridge);
        reset(); setIsLoading(false); window.clearTimeout(timeout);
        MEAT_SCANS.forEach((scan) => { void loadScan(fridge, scan); });
      } catch (error) {
        if (!isDisposed && !controller.signal.aborted) { console.error("Meat model load failed:", error); onError(); }
      }
    }
    void loadModel();
    return () => {
      isDisposed = true;
      controller.abort(); window.clearTimeout(timeout);
      if (frame !== null) cancelAnimationFrame(frame);
      resetRef.current = null; commandRef.current = null;
      resizeObserver?.disconnect(); intersectionObserver?.disconnect();
      window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", invalidate);
      canvas.removeEventListener("webglcontextlost", handleContextLoss);
      canvas.removeEventListener("pointerdown", handlePointerDown); canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp); canvas.removeEventListener("pointercancel", handlePointerCancel);
      controls.removeEventListener("change", invalidate); controls.dispose();
      disposeModels(ownedScenes);
      scanAnchors.clear(); scene.clear();
      renderer.renderLists.dispose(); renderer.dispose();
      // Strict Mode replays effects on the same connected canvas. A queued forced
      // loss would invalidate its next renderer; release the context only on removal.
      if (!canvas.isConnected) renderer.forceContextLoss();
    };
  }, [asset.src, onSelect, onError]);

  return <>
    <canvas ref={canvasRef} role="img" aria-label={t.experience3d.meatCanvasLabel} className="absolute inset-0 h-full w-full touch-none" />
    <div ref={overlayRef} className="pointer-events-none absolute inset-0" aria-label={t.experience3d.scanPoints}>
      {MEAT_SCANS.map((scan) => <Button key={scan.id} variant="unstyled" data-scan-id={scan.id} onClick={() => onSelect(scan.id)}
        aria-label={`${t.experience3d.viewScan} ${scan.name[language]}`}
        className={`pointer-events-auto absolute z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-fire-red/90 text-xl font-bold text-white shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-blue ${selectedId === scan.id ? "ring-4 ring-flame-blue/60" : ""}`}
        style={{ visibility: "hidden" }}><span aria-hidden="true">+</span></Button>)}
    </div>
    {isLoading && <p role="status" className="absolute inset-0 flex items-center justify-center bg-charcoal-dark/90 font-body text-ash-50">{t.experience3d.loading}</p>}
  </>;
}
