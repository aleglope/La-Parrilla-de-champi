"use client";

import { useEffect, useId, useRef } from "react";
import Image from "next/image";
import BrandButton from "@/components/ui/BrandButton";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { MeatScanAsset, MeatTableArAsset } from "@/lib/experience3d/meat-scan-catalog";
import { useMeatScanViewer } from "./useMeatScanViewer";

interface MeatScanDialogProps {
  scan: MeatScanAsset;
  tableAr?: MeatTableArAsset;
  onClose: () => void;
}

export default function MeatScanDialog({ scan, tableAr, onClose }: MeatScanDialogProps) {
  const { t, language } = useLanguage();
  const copy = t.experience3d;
  const name = scan.name[language];
  const { breedPhoto } = scan;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scaleNoticeId = useId();
  const { hostRef, phase, isPlaying, setIsPlaying, rotate, capability, launch, openTableAR, isTouch } =
    useMeatScanViewer(scan.src, name, tableAr);
  const showTableAction = phase === "ready" && capability === "supported";
  const showBrowserHint = isTouch && phase === "ready" && capability === "unsupported";
  const tableStatus = {
    idle: showBrowserHint ? copy.tableArBrowserHint : "",
    opening: copy.arLaunching,
    failed: copy.arFailed,
  }[launch];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("[data-close-scan]")?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const sourceLink = (
    <a href={scan.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-body text-sm text-ash-200 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-flame-blue">
      {copy.scanSource}
    </a>
  );

  return (
    <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="meat-scan-title"
      className="fixed inset-0 m-auto max-h-[min(94dvh,850px)] w-[min(94vw,1060px)] max-w-none overflow-y-auto rounded-xl border border-ash-400/40 bg-charcoal-dark p-0 text-ash-50 shadow-2xl backdrop:bg-black/85">
      <div className={`grid lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] ${breedPhoto ? "lg:h-[min(90dvh,780px)] lg:grid-rows-[minmax(0,1fr)]" : ""}`}>
        <div className="relative min-h-[300px] bg-charcoal-light/40 sm:min-h-[440px]">
          <div ref={hostRef} className="absolute inset-0" />
          {phase !== "ready" && <p role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-charcoal/80 px-6 text-center font-body text-ash-50">
            {phase === "error" ? copy.meatError : copy.loading}
          </p>}
        </div>
        <div className={`p-6 sm:p-8 ${breedPhoto ? "lg:overflow-y-auto" : ""}`}>
          <div className="flex items-start justify-between gap-4">
            <h2 id="meat-scan-title" className="font-heading text-3xl leading-tight">{name}</h2>
            <BrandButton type="button" size="compact" data-close-scan onClick={onClose} className="shrink-0" aria-label={copy.scanClose}>×</BrandButton>
          </div>
          {showTableAction && (
            <div className="mt-4">
              <BrandButton type="button" size="compact" aria-describedby={scaleNoticeId}
                disabled={launch === "opening"} onClick={openTableAR}>
                {copy.viewAR}
              </BrandButton>
              <p id={scaleNoticeId} className="mt-2 font-body text-sm text-ash-300">{copy.tableArScaleNotice}</p>
            </div>
          )}
          {tableAr && <p role="status" className={tableStatus ? "mt-3 font-body text-sm text-ash-200" : "sr-only"}>
            {tableStatus}
          </p>}
          <h3 className="mt-8 font-heading text-xl text-ash-50">{copy.scanHistory}</h3>
          <p className="mt-3 font-body leading-relaxed text-ash-200">{scan.story[language]}</p>
          {breedPhoto && (
            <figure className="mt-5">
              <Image
                src={breedPhoto.src}
                width={breedPhoto.width}
                height={breedPhoto.height}
                alt={breedPhoto.alt[language]}
                sizes="(min-width: 1024px) 310px, 85vw"
                className="h-auto w-full rounded-lg"
              />
              <figcaption className="mt-2">{sourceLink}</figcaption>
            </figure>
          )}
          <p className="mt-5 border-t border-white/15 pt-5 font-body text-sm leading-relaxed text-ash-300">{copy.scanNotice}</p>
          {!breedPhoto && <p className="mt-3">{sourceLink}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <BrandButton type="button" size="compact" disabled={phase !== "ready"} onClick={() => rotate(-1)}>{copy.rotateLeft}</BrandButton>
            <BrandButton type="button" size="compact" disabled={phase !== "ready"} onClick={() => rotate(1)}>{copy.rotateRight}</BrandButton>
            <BrandButton type="button" size="compact" disabled={phase !== "ready"} onClick={() => setIsPlaying((value) => !value)}>{isPlaying ? copy.scanPause : copy.scanPlay}</BrandButton>
          </div>
          <p className="mt-4 font-body text-sm text-ash-300">{copy.scanHint}</p>
        </div>
      </div>
    </dialog>
  );
}
