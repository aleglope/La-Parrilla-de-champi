import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, type Locale } from "@/i18n-config";
import BrandButton from "@/components/ui/BrandButton";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { localeHref } from "@/lib/i18n/href";
import { localeAlternates } from "@/lib/seo/site";
import { canShowMeatExperience, canShowMeatTableAr, canPreviewMeatTableAr } from "@/lib/experience3d/feature";
import { MEAT_FRIDGE_ASSET, MEAT_MENU_SECTION_ID } from "@/lib/experience3d/meat-catalog";
import { MenuHeader } from "@/components/menu/MenuHeader";
import MeatFridgeExperience from "@/components/meat/MeatFridgeExperience";

interface PageProps { params: { lang: string } }

function checkAccess(lang: string): asserts lang is Locale {
  if (!isValidLocale(lang) || !canShowMeatExperience()) notFound();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  checkAccess(params.lang);
  const { experience3d } = await getDictionary(params.lang);
  return {
    title: experience3d.meatTitle,
    description: experience3d.meatMetaDescription,
    alternates: localeAlternates(params.lang, "/carnes"),
    robots: canPreviewMeatTableAr() ? { index: false, follow: false } : undefined,
  };
}

export default async function MeatsPage({ params }: PageProps) {
  checkAccess(params.lang);
  const dictionary = await getDictionary(params.lang);
  return <main className="min-h-screen bg-charcoal-dark text-ash-50">
    <MenuHeader brandAsHeading />
    <div className="container-custom pt-6">
      <BrandButton href={localeHref(params.lang, `/menu#${MEAT_MENU_SECTION_ID}`)} size="compact">
        <span aria-hidden="true" className="mr-2">←</span>{dictionary.experience3d.backToMenu}
      </BrandButton>
    </div>
    <MeatFridgeExperience asset={MEAT_FRIDGE_ASSET} tableArEnabled={canShowMeatTableAr()} />
  </main>;
}
