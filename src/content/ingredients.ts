import type { Affinity } from '../core/types';
import type { MaterialDef } from './crafting';

/*
 * Ingredientes de alquimia (Hito 9.3): lo sencillo con lo que el boticario de la aldea prepara pociones y pergaminos.
 * Son materiales sin tramo (id «ing:…»): viven en los huecos de materiales de la mochila y no sirven en la forja.
 *   · contenedores y papel (frasco, papiro, tinta): se compran en la botica por unas monedas
 *   · hierbas y hongos: los suelta el botín del suelo y los enemigos
 *   · motas elementales: las sueltan sobre todo los enemigos de cada afinidad (las de rayo, chispeantes; las de fuego, humeantes...)
 */

export const ING_PREFIX = 'ing:';
export const isIngredient = (id: string): boolean => id.startsWith(ING_PREFIX);

export interface IngredientDef extends MaterialDef {
  /** Se vende en la botica (precio por unidad). */
  shopPrice?: number;
  /** Peso en las tiradas de «ingrediente al azar» (0 = nunca cae del suelo ni de los enemigos). */
  weight: number;
  /** Afinidad de la mota (suelta por enemigos de esa afinidad). */
  affinity?: Affinity;
}

const ing = (slug: string, name: string, look: readonly [string, string], value: number, weight: number, description: string, extra: Partial<IngredientDef> = {}): IngredientDef => ({
  id: ING_PREFIX + slug,
  name,
  description,
  tier: 0,
  core: false,
  look,
  value,
  weight,
  ...extra,
});

export const INGREDIENT_LIST: readonly IngredientDef[] = [
  // Contenedores y papel: baratos y siempre disponibles en la botica.
  ing('frasco', 'Frasco vacío', ['#dff4ff', '#5a8aa8'], 2, 0, 'Un frasquito de vidrio con tapón de corcho. Cada poción necesita uno.', { shopPrice: 2 }),
  ing('papiro', 'Papiro', ['#f4e8c0', '#8a6a3a'], 2, 0, 'Hoja de papiro bien curada. Cada pergamino necesita una.', { shopPrice: 2 }),
  ing('tinta', 'Tinta de sello', ['#7a6aa0', '#1a1430'], 3, 0, 'Tinta negra con la que se dibujan los sellos. Cada pergamino lleva su dosis.', { shopPrice: 3 }),
  // Hierbas y hongos.
  ing('hierba_vital', 'Hierba vital', ['#b8f08a', '#2a6a2a'], 3, 6, 'Hierba de hoja carnosa que cierra heridas. La base de las pociones curativas.'),
  ing('raiz_amarga', 'Raíz amarga', ['#d4aa74', '#5a3a1a'], 3, 3, 'Una raíz tan amarga que envenena. Base de la Poción de Hiel.'),
  ing('hongo_de_niebla', 'Hongo de niebla', ['#e0e0f0', '#5a5a78'], 3, 3, 'Suelta una bruma gris al apretarlo. Para sombras, nieblas y visiones.'),
  // Motas: polvo condensado de la energía de cada afinidad.
  ing('mota_de_kiro', 'Mota de kiro', ['#9ad0ff', '#2a4a9a'], 4, 3, 'Un grano de kiro cuajado. Lo gastan las pociones de energía y los pergaminos de ilusión.'),
  ing('mota_de_brasa', 'Mota de brasa', ['#ffb36a', '#a8321a'], 4, 2, 'Polvo de ascua que humea sin llama. Sale de los enemigos de fuego.', { affinity: 'ascua' }),
  ing('mota_de_marea', 'Mota de marea', ['#6ad0c8', '#0f3a44'], 4, 2, 'Una gota que no se evapora. Sale de los enemigos de agua.', { affinity: 'marea' }),
  ing('mota_de_brisa', 'Mota de brisa', ['#bfffe8', '#4a7a6a'], 4, 2, 'Un hilo de viento enrollado. Sale de los enemigos de viento.', { affinity: 'vendaval' }),
  ing('mota_de_roca', 'Mota de roca', ['#d8c8a0', '#6a5a3a'], 4, 2, 'Arenilla prensada, pesada como el plomo. Sale de los enemigos de piedra.', { affinity: 'piedra' }),
  ing('mota_de_chispa', 'Mota de chispa', ['#fff2a0', '#4a508a'], 4, 2, 'Pica en los dedos. Sale de los enemigos de rayo.', { affinity: 'rayo' }),
];

export const INGREDIENTS: Record<string, IngredientDef> = Object.fromEntries(INGREDIENT_LIST.map((i) => [i.id, i]));

export const getIngredient = (id: string): IngredientDef | undefined => (Object.hasOwn(INGREDIENTS, id) ? INGREDIENTS[id] : undefined);

/** Ids de botín «al azar» que se resuelven al recoger. */
export const RANDOM_INGREDIENT = 'ingrediente_azar';

/** Elige un ingrediente de la naturaleza (nunca frascos, papiro ni tinta) según su peso. `u` ∈ [0,1). */
export function rollIngredient(u: number, affinity?: Affinity): string {
  // Los enemigos con afinidad dejan sobre todo su mota (siete de cada diez).
  if (affinity) {
    const mote = INGREDIENT_LIST.find((i) => i.affinity === affinity);
    if (mote && u < 0.7) return mote.id;
    u = (u - 0.7) / 0.3;
  }
  const pool = INGREDIENT_LIST.filter((i) => i.weight > 0);
  const total = pool.reduce((n, i) => n + i.weight, 0);
  let r = Math.min(Math.max(u, 0), 0.999999) * total;
  for (const i of pool) {
    r -= i.weight;
    if (r < 0) return i.id;
  }
  return pool[0].id;
}
