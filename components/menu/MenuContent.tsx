"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DishCard } from "./DishCard";
import { CategoryTabs } from "./CategoryTabs";
import { NeonWall } from "@/components/rotulos/NeonWall";
import BrandButton from "@/components/ui/BrandButton";
import { BUSINESS } from "@/lib/config/business";
import type { Category, Dish } from "@/lib/types";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { localeHref } from "@/lib/i18n/href";
import { MEAT_MENU_SECTION_ID } from "@/lib/experience3d/meat-catalog";

interface MenuContentProps {
  readonly categories: Category[];
  readonly dishes: Dish[];
  readonly meatCategoryId?: string;
}

/**
 * Contenido principal del menú con filtrado por categorías
 * Optimizado para carga rápida y UX fluida
 */
export function MenuContent({ categories, dishes, meatCategoryId }: MenuContentProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const { t, language } = useLanguage();

  // 1. Identify active categories (selected root + its children)
  const activeCategoryIds = new Set<string>();

  if (selectedCategory) {
    activeCategoryIds.add(selectedCategory);
    // Add children of selected category
    categories
      .filter((c) => c.parent_id === selectedCategory)
      .forEach((c) => activeCategoryIds.add(c.id));
  }

  // 2. Filter dish list based on active categories
  const filteredDishes = selectedCategory
    ? dishes.filter(
        (dish) => activeCategoryIds.has(dish.category_id) && dish.is_available
      )
    : dishes.filter((dish) => dish.is_available);

  // 3. Group dishes for display
  // If a category is selected, we might want to show its children as subsections
  // If "All" is selected, we show all Roots (and maybe flatness or hierarchy? Let's stick to Roots for "All")

  // Strategy:
  // - If "All" (null): Show all Root categories. For each Root, if it has dishes, show them. If it has children with dishes, maybe show those too flattened or substructured?
  //   Let's simplify: If "All", show Roots. If a Root has children, we need to decide how to show them.
  //   Better approach for "All": Show everything grouped by their *Display Category*.
  //   If I am a child category (e.g. Rioja), my dishes should probably appear under "Rioja".

  // Let's iterate through ALL categories that have dishes in the filtered set.
  const categoriesToShow = categories.filter((c) => {
    // Show if it has dishes in the filtered list
    const hasDishes = filteredDishes.some((d) => d.category_id === c.id);
    if (hasDishes) return true;
    return false;
  });

  const dishesByCategory = categoriesToShow.map((category) => ({
    ...category,
    dishes: filteredDishes.filter((dish) => dish.category_id === category.id),
  }));

  /**
   * Ids de los primeros platos de la carta ENTERA, en el orden en que se pintan.
   *
   * Antes la prioridad se decidía con el índice dentro de cada categoría, que
   * se reinicia en cada una: `index < 6` marcaba las 6 primeras de CADA
   * categoría y, con 16 categorías, salían 34 imágenes con `loading="eager"`
   * (2,6 MB) descargándose a la vez. Encima esas fotos viven en la cara trasera
   * de la tarjeta (`rotateY(180deg)` + `backface-visibility: hidden`), así que
   * nadie las ve hasta que toca la tarjeta.
   */
  const PLATOS_PRIORITARIOS = 6;
  const idsPrioritarios = new Set(
    [...dishesByCategory]
      .sort((a, b) => a.order_index - b.order_index)
      .flatMap((c) => [...c.dishes].sort((a, b) => a.order_index - b.order_index))
      .slice(0, PLATOS_PRIORITARIOS)
      .map((d) => d.id)
  );

  return (
    <div className="container-custom py-8">
      {/* Mensaje de bienvenida */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="mx-auto mb-3 max-w-3xl text-balance font-display text-4xl uppercase tracking-[0.12em] text-ash-50 drop-shadow-[0_5px_30px_rgba(192,31,25,0.35)] sm:tracking-[0.2em] md:text-5xl">
          {t.menu.heading}
        </h1>
        <p className="text-ash-300 font-heading text-sm md:text-base uppercase tracking-[0.55em]">
          <span className="text-ember">{t.menu.subtitle}</span>
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <BrandButton href={`tel:${BUSINESS.phone.tel}`} withGlow={false}>
            {t.cta.button}
          </BrandButton>
          <a
            href={BUSINESS.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-full px-3 font-heading font-semibold text-ash-100 underline decoration-flame-blue/60 underline-offset-4 hover:text-flame-blue-bright focus-visible:outline focus-visible:outline-2 focus-visible:outline-flame-blue-bright"
          >
            {t.footer.viewOnMaps}
          </a>
        </div>

        {/*
          Los chuletones se venden al peso. Sin decirlo, un precio de 99 € se
          lee como el de una ración — y en cuanto una IA lo cite tal cual, el
          cliente llega con una expectativa equivocada.
        */}
        <p className="mx-auto mt-5 max-w-xl rounded-lg border border-flame-blue/25 bg-charcoal-light/40 px-4 py-3 font-body text-sm text-ash-300">
          {t.menu.pricePerKiloNote}
        </p>
      </motion.div>

      {/* Los dos rótulos de neón del local, flotando sobre las categorías */}
      <NeonWall className="mt-10 mb-2 md:mt-14" />

      {/* Tabs de categorías */}
      <CategoryTabs
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Lista de platos */}
      <div className="mt-8">
        {[...dishesByCategory]
          .sort((a, b) => {
            // Custom sort: Roots first? Or just order_index?
            // Simplest: just order_index. If we want parents before children, we might need logic.
            // But usually children order_index is distinct.
            return a.order_index - b.order_index;
          })
          .map((category) => {
            if (category.dishes.length === 0) return null;
            const hasMeatFridgeLink = category.id === meatCategoryId;

            return (
              <motion.section
                key={category.id}
                id={hasMeatFridgeLink ? MEAT_MENU_SECTION_ID : undefined}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className={hasMeatFridgeLink ? "mb-12 scroll-mt-64 md:scroll-mt-56" : "mb-12"}
              >
                <h2 className={category.id === selectedCategory
                  ? "sr-only"
                  : "text-2xl font-heading font-bold text-ash-100 mb-6 border-b border-flame-blue/30 pb-3"}
                >
                  {language === "gl" && category.name_gl
                    ? category.name_gl
                    : category.name}
                </h2>

                {hasMeatFridgeLink && (
                  <BrandButton href={localeHref(language, "/carnes")} className="mb-4" withGlow={false}>
                    {t.experience3d.meatLink}
                  </BrandButton>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  <AnimatePresence mode="popLayout">
                    {[...category.dishes]
                      .sort((a, b) => a.order_index - b.order_index)
                      .map((dish, index) => (
                        <DishCard
                          key={dish.id}
                          dish={dish}
                          index={index}
                          priority={idsPrioritarios.has(dish.id)}
                        />
                      ))}
                  </AnimatePresence>
                </div>
              </motion.section>
            );
          })}

        {/* Mensaje si no hay platos */}
        {filteredDishes.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="text-6xl mb-4">🍽️</div>
            <p className="text-xl text-ash-400 font-body">{t.menu.empty}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
