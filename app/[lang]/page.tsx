import { HeroBentoBox } from "@/components/hero/HeroBentoBox";
import { ParticleBackground } from "@/components/particles/ParticleBackground";
import { StorySection } from "@/components/story/StorySection";
import MeatFridgePreview from "@/components/meat/MeatFridgePreview";
import { canShowMeatExperience } from "@/lib/experience3d/feature";
import { CTASection } from "@/components/sections/CTASection";
import { FaqSection } from "@/components/sections/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { generateFaqSchema } from "@/lib/seo/schemas";
import { translations } from "@/lib/i18n/translations";
import { faqTextoPlano } from "@/lib/i18n/faq-render";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { Navigation } from "@/components/navigation/Navigation";
import { Footer } from "@/components/layout/Footer";
import { SocialMediaCard } from "@/components/social/SocialMediaCard";
import { isFeriaActiva } from "@/lib/event/feria-medieval";
import { MedievalHeroBanner } from "@/components/feria/MedievalHeroBanner";
import { CornerOrnament } from "@/components/feria/MedievalOrnaments";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isValidLocale, type Locale } from "@/i18n-config";
import { localeAlternates } from "@/lib/seo/site";

// ISR: sin revalidate la home quedaría 100% estática y el date-gate de la
// feria se congelaría en el valor del momento del build.
export const revalidate = 60;

export function generateMetadata({
  params,
}: Readonly<{ params: { lang: Locale } }>): Metadata {
  return { alternates: localeAlternates(params.lang) };
}

export default function HomePage({
  params,
}: Readonly<{ params: { lang: Locale } }>) {
  // El segmento [lang] acepta cualquier cadena y el middleware no filtra las
  // rutas con punto, así que "/llms.txt" o "/foo.txt" entraban aquí como
  // idioma y devolvían la home entera con un 200. El guard va en la página y
  // no en el layout para que el 404 se sirva como documento completo.
  if (!isValidLocale(params.lang)) notFound();

  const feriaActiva = isFeriaActiva();

  return (
    <main className="relative min-h-screen">
      {/* Sistema de partículas de fondo (tinte ámbar durante la feria) */}
      {feriaActiva ? (
        <ParticleBackground colors={["#E3C355", "#8A6520", "#D9542E"]} />
      ) : (
        <ParticleBackground />
      )}

      {/* Navegación */}
      <Navigation />

      {/* Capa medieval aditiva durante la feria */}
      {feriaActiva && (
        <>
          <div
            className="pointer-events-none fixed inset-0 z-10"
            aria-hidden="true"
          >
            <CornerOrnament className="absolute left-2 top-20 h-10 w-10 sm:h-12 sm:w-12" />
            <CornerOrnament className="absolute right-2 top-20 h-10 w-10 rotate-90 sm:h-12 sm:w-12" />
            <CornerOrnament className="absolute bottom-2 left-2 h-10 w-10 -rotate-90 sm:h-12 sm:w-12" />
            <CornerOrnament className="absolute bottom-2 right-2 h-10 w-10 rotate-180 sm:h-12 sm:w-12" />
          </div>
          <MedievalHeroBanner lang={params.lang} />
        </>
      )}

      {/* Hero Section con Bento Box */}
      <section id="hero" className="relative z-10">
        <HeroBentoBox />
      </section>

      {/* Story Section con Scrollytelling */}
      <section id="story" className="relative z-10 py-20 md:py-32">
        <StorySection premiumContent={canShowMeatExperience() ? <MeatFridgePreview lang={params.lang} /> : undefined} />
      </section>

      {/* Prueba social: reseñas de Google */}
      <section id="reviews" className="relative z-10 py-16 md:py-24">
        <ReviewsSection />
      </section>

      {/* Preguntas frecuentes: pasajes citables para buscadores generativos */}
      <section id="faq" className="relative z-10 py-16 md:py-20">
        {/* Los marcadores se resuelven ANTES de emitir el schema: el `text`
            del FAQPage tiene que decir exactamente lo mismo que se lee en la
            página. Si aquí saliera "{telefono}" en crudo, el marcado estaría
            describiendo algo que no existe. */}
        <JsonLd
          data={generateFaqSchema(
            translations[params.lang].faq.items.map((item) => ({
              q: item.q,
              a: faqTextoPlano(item.a, params.lang),
            }))
          )}
          id="schema-faq"
        />
        <FaqSection />
      </section>

      {/* Call to Action */}
      <section id="cta" className="relative z-10 py-16">
        <CTASection />
      </section>

      {/* Social Media Section */}
      <section id="social" className="relative z-10 py-8 md:py-12">
        <div className="container-custom">
          <SocialMediaCard />
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </main>
  );
}
