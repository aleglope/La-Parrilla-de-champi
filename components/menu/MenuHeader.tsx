"use client";

import { useLanguage } from "@/lib/i18n/LanguageContext";
import { localeHref } from "@/lib/i18n/href";
import BrandButton from "@/components/ui/BrandButton";
import Link from "next/link";

export function MenuHeader({ brandAsHeading = false }: { brandAsHeading?: boolean }) {
  const { t, language, setLanguage } = useLanguage();
  const BrandTitle = brandAsHeading ? "h1" : "p";

  const toggleLanguage = () => {
    setLanguage(language === "es" ? "gl" : "es");
  };

  return (
    <header className="sticky top-0 z-50 bg-charcoal-dark/95 backdrop-blur-lg border-b border-flame-blue/20">
      <div className="container-custom py-4">
        <div className="flex items-center justify-between">
          <Link href={localeHref(language, "/")} className="group">
            <BrandTitle className="text-xl md:text-2xl font-display uppercase tracking-[0.45em] text-ash-50 drop-shadow-[0_5px_20px_rgba(0,0,0,0.55)] transition-colors group-hover:text-fire-red">
              LA PARRILLA DE CHAMPI
            </BrandTitle>
            <p className="text-xs text-ash-400 font-body uppercase tracking-[0.35em]">
              {t.nav.subtitle}
            </p>
          </Link>

          <div className="flex items-center space-x-3">
            {/* Language Switcher */}
            <BrandButton
              onClick={toggleLanguage}
              style={{ minWidth: "auto", padding: "0 1rem", height: "2.5em" }}
            >
              <span className="flex items-center space-x-1">
                <span
                  className={`text-xs font-bold transition-colors ${
                    language === "gl"
                      ? "text-flame-blue-bright"
                      : "text-ash-400"
                  }`}
                >
                  GL
                </span>
                <span className="text-ash-500">/</span>
                <span
                  className={`text-xs font-bold transition-colors ${
                    language === "es" ? "text-fire-red" : "text-ash-400"
                  }`}
                >
                  ES
                </span>
              </span>
            </BrandButton>

            <BrandButton href={localeHref(language, "/")} size="compact" className="hidden sm:block">
              <span aria-hidden="true" className="mr-2">←</span>
              {t.nav.home}
            </BrandButton>
          </div>
        </div>
      </div>
    </header>
  );
}
