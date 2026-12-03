"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useInView } from "react-intersection-observer";
import { StoryBlock } from "./StoryBlock";
import { useLanguage } from "@/lib/i18n/LanguageContext";

interface StorySectionProps {
  readonly premiumContent?: ReactNode;
}

/**
 * Sección de historia con Scrollytelling
 * Narrativa visual que se revela al hacer scroll
 */
export function StorySection({ premiumContent }: StorySectionProps) {
  const { t } = useLanguage();
  const [titleRef, titleInView] = useInView({
    triggerOnce: true,
    threshold: 0.3,
  });

  const storyBlocks = [
    {
      title: t.story.block1Title,
      content: t.story.p1,
      iconImage: "/images/llama-de-historia.webp",
      imageAlt:
        "Llama de fuego real en parrilla de carbón - La Parrilla de Champi",
      gradient: "from-fire-red/20 to-transparent",
    },
    {
      title: t.story.block2Title,
      content: t.story.p2,
      iconImage: "/images/ola-del-mar.svg",
      imageAlt: "Ingredientes frescos del mar de Galicia y Noia",
      gradient: "from-flame-blue/20 to-transparent",
    },
    {
      title: t.story.block3Title,
      content: t.story.p3,
      iconImage: "/images/parrilla.svg",
      imageAlt: "Parrilla con carbón de encina de alta calidad",
      imageClassName: "rounded-full border-2 border-white/10",
      gradient: "from-charcoal-dark/60 to-charcoal/30",
    },
    {
      title: t.story.block4Title,
      content: t.story.p4,
      iconImage: "/images/parrilla-carne.svg",
      imageAlt: "Mejores cortes de ternera gallega a la brasa",
      imageClassName: "rounded-full border-2 border-white/10",
      gradient: "from-fire-red/30 to-fire-red-dark/10",
      extraContent: premiumContent,
    },
  ];

  return (
    <div className="container-custom relative">
      {/* Título de la sección */}
      <motion.div
        ref={titleRef}
        initial={{ opacity: 0, y: 50 }}
        animate={titleInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8 }}
        className="text-center mb-20"
      >
        <h2 className="text-5xl md:text-7xl font-display mb-6">
          <span className="gradient-text">{t.story.title}</span>
        </h2>
        <p className="text-xl text-ash-300 font-body max-w-2xl mx-auto">
          {t.story.subtitle}
        </p>
      </motion.div>

      {/* Bloques de historia */}
      <div className="space-y-32">
        {storyBlocks.map((block, index) => (
          <StoryBlock
            key={block.title}
            title={block.title}
            content={block.content}
            iconImage={block.iconImage}
            imageAlt={block.imageAlt}
            imageClassName={block.imageClassName}
            gradient={block.gradient}
            index={index}
          >
            {block.extraContent}
          </StoryBlock>
        ))}
      </div>

      {/* Frase final */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        className="text-center mt-32 mb-20"
      >
        <div className="glass-card inline-block px-12 py-8">
          <p className="text-3xl md:text-4xl font-display text-ember mb-4">
            &ldquo;{t.story.closingQuote}&rdquo;
          </p>
          <p className="text-ash-400 font-body text-lg">
            {t.story.closingAttribution}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
