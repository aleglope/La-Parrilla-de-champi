import type { LocalizedText, MeatCutId } from "./types";

export interface MeatScanShelf {
  x: number;
  y: number;
  z: number;
  width: number;
  yaw: number;
}

export interface MeatTableArAsset {
  src: `/models/meat-ar/${string}.glb`;
  iosSrc: `/models/meat-ar/${string}.usdz`;
}

export interface MeatScanAsset {
  id: MeatCutId;
  name: LocalizedText;
  src: string;
  shelf: MeatScanShelf;
  tableAr?: MeatTableArAsset;
  story: LocalizedText;
  sourceUrl: string;
  breedPhoto?: {
    src: string;
    width: number;
    height: number;
    alt: LocalizedText;
  };
}

/** Local restaurant scans. Add future pieces here without changing the viewer. */
export const MEAT_SCANS: readonly MeatScanAsset[] = [
  {
    id: "rubia-gallega",
    name: { es: "Rubia gallega", gl: "Rubia galega" },
    src: "/models/fridge/vaca-rubia-gallega.glb",
    shelf: { x: -0.31, y: 0.965, z: 0.025, width: 0.385, yaw: Math.PI },
    tableAr: {
      src: "/models/meat-ar/rubia-gallega.glb",
      iosSrc: "/models/meat-ar/rubia-gallega.usdz",
    },
    story: {
      es: "La Rubia Gallega lleva en su nombre el color de su capa y su tierra de origen. Criada en Galicia desde hace generaciones, destaca por su aptitud cárnica. ACRUGA mantiene su libro genealógico y su programa de cría para preservar y mejorar la raza.",
      gl: "A Rubia Galega leva no nome a cor da súa capa e a súa terra de orixe. Criada en Galicia dende hai xeracións, destaca pola súa aptitude cárnica. ACRUGA mantén o seu libro xenealóxico e o seu programa de cría para preservar e mellorar a raza.",
    },
    sourceUrl: "https://www.mapa.gob.es/es/ganaderia/temas/zootecnia/razas-ganaderas/razas/catalogo-razas/bovino/rubia-gallega",
    breedPhoto: {
      src: "/images/3d/rubia-gallega-mapa.jpg",
      width: 1024,
      height: 667,
      alt: {
        es: "Vaca Rubia Gallega de capa dorada en un prado",
        gl: "Vaca Rubia Galega de capa dourada nun prado",
      },
    },
  },
  {
    id: "cachena",
    name: { es: "Cachena", gl: "Cachena" },
    src: "/models/fridge/cachena.glb",
    shelf: { x: -0.32, y: 0.555, z: 0.01, width: 0.26, yaw: Math.PI },
    tableAr: {
      src: "/models/meat-ar/cachena.glb",
      iosSrc: "/models/meat-ar/cachena.usdz",
    },
    story: {
      es: "La Cachena es una raza autóctona de talla pequeña y gran rusticidad, ligada a las montañas de Baixa Limia–Xurés y al vecino Peneda-Gerês. Sus cuernos característicos y su vida tradicional de pastoreo forman parte del paisaje ganadero de esta frontera.",
      gl: "A Cachena é unha raza autóctona de talla pequena e gran rusticidade, ligada ás montañas da Baixa Limia–Xurés e ao veciño Peneda-Gerês. Os seus cornos característicos e a súa vida tradicional de pastoreo forman parte da paisaxe gandeira desta fronteira.",
    },
    sourceUrl: "https://www.mapa.gob.es/es/ganaderia/temas/zootecnia/razas-ganaderas/razas/catalogo-razas/bovino/cachena",
    breedPhoto: {
      src: "/images/3d/cachena-mapa.jpg",
      width: 1024,
      height: 667,
      alt: {
        es: "Vaca Cachena de cuernos largos y curvados en un prado",
        gl: "Vaca Cachena de cornos longos e curvados nun prado",
      },
    },
  },
];

/** Find the detailed scan for a known meat cut, if one is available. */
export function getMeatScan(id: unknown): MeatScanAsset | undefined {
  return MEAT_SCANS.find((scan) => scan.id === id);
}


const MEAT_SCAN_HASH_PREFIX = "#ficha-";

export function meatScanHash(id: MeatCutId): string {
  return `${MEAT_SCAN_HASH_PREFIX}${id}`;
}

export function getMeatScanFromHash(hash: string): MeatScanAsset | undefined {
  return hash.startsWith(MEAT_SCAN_HASH_PREFIX)
    ? getMeatScan(hash.slice(MEAT_SCAN_HASH_PREFIX.length))
    : undefined;
}
