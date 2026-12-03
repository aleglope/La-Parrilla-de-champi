import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { translations } from "@/lib/i18n/translations";
import { MEAT_MENU_SECTION_ID } from "@/lib/experience3d/meat-catalog";
import type { Dish, Category } from "@/lib/types";

const { flip } = vi.hoisted(() => ({ flip: vi.fn() }));
vi.mock("@/lib/i18n/LanguageContext", () => ({ useLanguage: () => ({ language: "es", t: translations.es }) }));
vi.mock("@/components/menu/DishCard", () => ({ DishCard: ({ dish }: { dish: Dish }) => <button data-photo={dish.id} onClick={flip}>{dish.name}</button> }));
vi.mock("@/components/menu/CategoryTabs", () => ({
  CategoryTabs: ({ categories, onSelectCategory }: { categories: Category[]; onSelectCategory: (id: string) => void }) => (
    <nav>{categories.map(({ id, name }) => <button key={id} onClick={() => onSelectCategory(id)}>{name}</button>)}</nav>
  ),
}));
vi.mock("@/components/rotulos/NeonWall", () => ({ NeonWall: () => null }));
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href} {...props}>{children}</a> }));
vi.mock("framer-motion", async () => {
  const react = await import("react");
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    motion: new Proxy({}, { get: (_, tag: string) => react.forwardRef((props: Record<string, unknown>, ref) => {
      const { initial, animate, exit, transition, layout, ...rest } = props;
      void initial; void animate; void exit; void transition; void layout;
      return react.createElement(tag, { ...rest, ref });
    }) }),
  };
});
import { MenuContent } from "@/components/menu/MenuContent";

let container: HTMLDivElement;
let root: Root;
const category: Category = { id: "grill", name: "Parrilla", order_index: 1, created_at: "" };
const dish = (id: string, name: string, is_available = true): Dish => ({ id, name, is_available, category_id: category.id, description: "", price: 20, image_url: null, order_index: 1, created_at: "", updated_at: "" });
beforeEach(() => {
  vi.clearAllMocks();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); });

describe("menu and meat showcase integration", () => {
  it("keeps dish photos available without exposing the archived plate models", () => {
    const cerdo = dish("churrasco", "Churrasco cerdo");
    const parrillada = dish("parrillada", "Parrillada Champi");
    act(() => root.render(<MenuContent categories={[category]} dishes={[cerdo, parrillada]} meatCategoryId={category.id} />));
    expect(container.querySelectorAll("button[data-photo]")).toHaveLength(2);
    expect(container.querySelector("button[aria-haspopup=dialog]")).toBeNull();
    expect(container.querySelector("dialog")).toBeNull();
    act(() => container.querySelector<HTMLButtonElement>("button[data-photo]")!.click());
    expect(flip).toHaveBeenCalledOnce();
  });

  it("offers the meat link only alongside the meat dishes, including when filtered", () => {
    const starters: Category = { id: "starters", name: "Entrantes", order_index: 0, created_at: "" };
    const categories = [starters, category];
    const dishes = [{ ...dish("salad", "Ensalada"), category_id: starters.id }, dish("chop", "Chuletón")];
    const findMeatLink = () => container.querySelector("a[href='/es/carnes']");

    act(() => root.render(<MenuContent categories={categories} dishes={dishes} />));
    expect(container.querySelector("button[aria-haspopup]")).toBeNull();
    expect(findMeatLink()).toBeNull();

    act(() => root.render(<MenuContent categories={categories} dishes={dishes} meatCategoryId={category.id} />));
    const link = findMeatLink();
    expect(link?.classList.contains("brand-btn")).toBe(true);
    expect(link?.closest("section")?.id).toBe(MEAT_MENU_SECTION_ID);
    expect(link?.closest("section")?.querySelector("h2")?.textContent).toBe(category.name);
    const chop = link?.closest("section")?.querySelector("button[data-photo='chop']");
    expect(link && chop && Boolean(link.compareDocumentPosition(chop) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);

    act(() => container.querySelectorAll<HTMLButtonElement>("nav button")[0].click());
    expect(findMeatLink()).toBeNull();
    act(() => container.querySelectorAll<HTMLButtonElement>("nav button")[1].click());
    expect(findMeatLink()).not.toBeNull();
  });
});
