import Image from "next/image";
import type { Locale } from "@/i18n-config";
import BrandButton from "@/components/ui/BrandButton";
import { MEAT_FRIDGE_ASSET } from "@/lib/experience3d/meat-catalog";
import { localeHref } from "@/lib/i18n/href";
import { translations } from "@/lib/i18n/translations";

interface MeatFridgePreviewProps {
  readonly lang: Locale;
}

export default function MeatFridgePreview({ lang }: MeatFridgePreviewProps) {
  const { meatCanvasLabel, meatLink } = translations[lang].experience3d;

  return (
    <div className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-white/15 bg-charcoal-dark/80 p-2.5 text-left sm:gap-4">
      <Image
        src={MEAT_FRIDGE_ASSET.poster}
        alt={meatCanvasLabel}
        width={112}
        height={112}
        sizes="(min-width: 640px) 112px, 80px"
        className="h-20 w-20 shrink-0 rounded-lg bg-charcoal-light/40 object-contain sm:h-28 sm:w-28"
      />
      <BrandButton href={localeHref(lang, "/carnes")} withGlow={false}>
        {meatLink}
      </BrandButton>
    </div>
  );
}
