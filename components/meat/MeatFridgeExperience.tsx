"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import BrandButton from "@/components/ui/BrandButton";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { MeatCutId, MeatFridgeAsset } from "@/lib/experience3d/types";
import { getMeatScan, getMeatScanFromHash, meatScanHash, MEAT_SCANS } from "@/lib/experience3d/meat-scan-catalog";
import type { MeatViewCommand } from "./MeatFridgeCanvas";

const MeatFridgeCanvas = dynamic(() => import("./MeatFridgeCanvas"), { ssr: false, loading: FridgeLoading });
const MeatScanDialog = dynamic(() => import("./MeatScanDialog"), { ssr: false });

function FridgeLoading() {
  const { t } = useLanguage();
  return <p role="status" className="absolute inset-0 grid place-items-center font-body text-ash-50">{t.experience3d.loading}</p>;
}

interface MeatFridgeExperienceProps {
  asset: MeatFridgeAsset;
  tableArEnabled?: boolean;
}

export default function MeatFridgeExperience({ asset, tableArEnabled = false }: MeatFridgeExperienceProps) {
  const { t, language } = useLanguage();
  const copy = t.experience3d;
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [resetVersion, setResetVersion] = useState(0);
  const [viewCommand, setViewCommand] = useState<MeatViewCommand | null>(null);
  const [activeScanId, setActiveScanId] = useState<MeatCutId | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const activeScan = getMeatScan(activeScanId);
  const handleError = useCallback(() => setHasError(true), []);
  const handleSelect = useCallback((id: MeatCutId) => {
    const trigger = document.activeElement;
    triggerRef.current = trigger instanceof HTMLElement && trigger.matches(`[data-cut-id="${id}"], [data-scan-id="${id}"]`) ? trigger : null;
    setActiveScanId(id);
  }, []);

  useEffect(() => {
    const openLinkedScan = () => {
      const scan = getMeatScanFromHash(window.location.hash);
      if (scan) handleSelect(scan.id);
    };
    openLinkedScan();
    window.addEventListener("hashchange", openLinkedScan);
    return () => window.removeEventListener("hashchange", openLinkedScan);
  }, [handleSelect]);

  function handleRetry() { setHasError(false); setAttempt((value) => value + 1); }
  function handleView(action: MeatViewCommand["action"]) { setViewCommand((previous) => ({ action, sequence: (previous?.sequence ?? 0) + 1 })); }
  function handleCloseScan() {
    const id = activeScanId;
    setActiveScanId(null);
    if (id && window.location.hash === meatScanHash(id)) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    requestAnimationFrame(() => {
      const target = triggerRef.current?.isConnected && triggerRef.current !== document.body
        ? triggerRef.current : document.querySelector<HTMLElement>(`[data-cut-id="${id}"]`);
      target?.focus();
    });
  }

  return (
    <section className="container-custom py-8 md:py-14" aria-labelledby="meat-title">
      <p className="mb-3 font-body text-sm uppercase tracking-[0.2em] text-ash-300">{copy.meatSubtitle}</p>
      <h2 id="meat-title" className="font-heading text-4xl leading-tight text-ash-50 md:text-5xl">{copy.meatTitle}</h2>
      <p className="mt-4 max-w-2xl font-body text-ash-200">{copy.meatDescription}</p>
      {(asset.state === "draft" || asset.dimensions.status === "estimated") && <p className="mt-3 max-w-2xl text-sm text-ash-300">{copy.approximate}</p>}
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <h3 className="font-heading text-2xl text-ash-50">{copy.selectMeat}</h3>
          <ul className="mt-4 flex flex-wrap gap-3" aria-label={copy.selectMeat}>
            {MEAT_SCANS.map((scan) => (
              <li key={scan.id}>
                <BrandButton
                  type="button"
                  data-cut-id={scan.id}
                  aria-haspopup="dialog"
                  onClick={() => handleSelect(scan.id)}
                  withGlow={false}
                >
                  {scan.name[language]}
                </BrandButton>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-white/15 bg-charcoal-dark sm:aspect-[4/3]">
            {!hasError ? <MeatFridgeCanvas key={attempt} asset={asset} selectedId={activeScanId} onSelect={handleSelect} onError={handleError} resetVersion={resetVersion} viewCommand={viewCommand} />
              : <Image src={asset.poster} alt={copy.meatCanvasLabel} fill sizes="(min-width: 1024px) 65vw, 100vw" className="object-contain" />}
          </div>
          {hasError ? (
            <div className="mt-4 space-y-3">
              <p role="alert" className="font-body text-ash-100">{copy.meatError}</p>
              <BrandButton type="button" onClick={handleRetry} withGlow={false}>{copy.retry}</BrandButton>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-3">
                <BrandButton type="button" size="compact" onClick={() => handleView("left")}>{copy.rotateLeft}</BrandButton>
                <BrandButton type="button" size="compact" onClick={() => handleView("right")}>{copy.rotateRight}</BrandButton>
                <BrandButton type="button" size="compact" onClick={() => handleView("in")}>{copy.zoomIn}</BrandButton>
                <BrandButton type="button" size="compact" onClick={() => handleView("out")}>{copy.zoomOut}</BrandButton>
                <BrandButton type="button" size="compact" onClick={() => setResetVersion((value) => value + 1)}>{copy.resetView}</BrandButton>
              </div>
              <p className="mt-4 font-body text-sm text-ash-200">{copy.meatInstructions}</p>
            </>
          )}
        </div>
      </div>
      {activeScan && <MeatScanDialog
        key={activeScan.id}
        scan={activeScan}
        tableAr={tableArEnabled ? activeScan.tableAr : undefined}
        onClose={handleCloseScan}
      />}
    </section>
  );
}
