import type { Player, WorldState } from '../core/types';
import { getArcana, getPotion, getScroll } from './arcana';
import { getMaterial } from './crafting';
import { INGREDIENT_LIST } from './ingredients';
import { getQuest } from './quests';
import { getZone } from './world';

/*
 * Alquimia (Hito 9.3). Ginjirō, el boticario de Hotaru, prepara pociones y pergaminos con ingredientes sencillos (ver ingredients.ts):
 * hierbas, hongos y motas elementales, más frascos, papiro y tinta que se compran en su botica.
 *
 * Nadie nace sabiendo: cada receta se APRENDE una vez por expedición, y Ginjirō pide algo a cambio según lo que valga:
 *   · dinero                                   → coins
 *   · ingredientes que se le entregan          → deliver (se gastan; son «el encargo» que te pone)
 *   · un encargo del tablón ya cobrado         → quest
 *   · una zona del mundo ya despejada          → zone
 * Aprender una receta también te enseña a reconocer el efecto (la poción o el pergamino se ve con su nombre verdadero).
 * Preparar cuesta los ingredientes y unas pocas monedas.
 */

export const ALCHEMIST_KIND = 'boticario_aldea';
export const ALCHEMIST_NAME = 'Ginjirō, el Boticario';

/** Cuántas unidades se pueden preparar o comprar de una vez. */
export const BATCH_MAX = 5;

export interface LearnReq {
  coins?: number;
  deliver?: Record<string, number>;
  quest?: string;
  zone?: string;
}

export interface AlchemyRecipe {
  id: string;
  kind: 'potion' | 'scroll';
  /** Id de mochila del resultado («pocion:sanacion»). */
  result: string;
  needs: Record<string, number>;
  /** Monedas por unidad preparada. */
  coins: number;
  learn: LearnReq;
  /** Lo que dice Ginjirō al enseñarla. */
  line: string;
}

const F = 'ing:frasco';
const P = 'ing:papiro';
const T = 'ing:tinta';
const VITAL = 'ing:hierba_vital';
const AMARGA = 'ing:raiz_amarga';
const NIEBLA = 'ing:hongo_de_niebla';
const KIRO = 'ing:mota_de_kiro';
const BRASA = 'ing:mota_de_brasa';
const MAREA = 'ing:mota_de_marea';
const BRISA = 'ing:mota_de_brisa';
const ROCA = 'ing:mota_de_roca';
const CHISPA = 'ing:mota_de_chispa';

const potion = (slug: string, needs: Record<string, number>, coins: number, learn: LearnReq, line: string): AlchemyRecipe => ({ id: `p_${slug}`, kind: 'potion', result: `pocion:${slug}`, needs, coins, learn, line });
const scroll = (slug: string, needs: Record<string, number>, coins: number, learn: LearnReq, line: string): AlchemyRecipe => ({ id: `s_${slug}`, kind: 'scroll', result: `pergamino:${slug}`, needs, coins, learn, line });

export const ALCHEMY_RECIPES: readonly AlchemyRecipe[] = [
  // ----- Para empezar -----
  potion('sanacion', { [VITAL]: 2, [F]: 1 }, 3, { deliver: { [VITAL]: 3 } }, '«Tráeme tres hierbas vitales frescas y te enseño la más vieja de las pociones. Lo demás, con paciencia.»'),
  potion('veneno', { [AMARGA]: 1, [F]: 1 }, 1, { coins: 20 }, '«La hiel es un mal brebaje para beber y un buen regalo para quien te persigue. Veinte monedas por el secreto.»'),
  potion('niebla_oscura', { [NIEBLA]: 1, [F]: 1 }, 1, { deliver: { [NIEBLA]: 3 } }, '«Tres hongos de niebla y verás cómo se hace una cortina negra en un frasco.»'),
  scroll('cartografia', { [P]: 1, [T]: 1, [BRISA]: 1 }, 4, { coins: 35 }, '«Un mapa que dibuja el viento. Treinta y cinco monedas y no te perderás más.»'),
  potion('kiro_mayor', { [KIRO]: 2, [F]: 1 }, 4, { coins: 20, deliver: { [KIRO]: 3 } }, '«Kiro cuajado en un frasco: tres motas de muestra, para que vea que sabes recogerlas, y veinte monedas.»'),
  potion('ignea', { [BRASA]: 1, [F]: 1 }, 1, { deliver: { [BRASA]: 3 } }, '«Tres motas de brasa y te enseño a encender un frasco. Cuidado con los dedos.»'),
  potion('estridente', { [CHISPA]: 1, [F]: 1 }, 1, { coins: 20 }, '«Una poción para lanzar lejos y que todos corran a mirar. No preguntes para qué sirve; ya lo descubrirás.»'),
  // ----- Con tiempo -----
  potion('regeneracion', { [VITAL]: 2, [MAREA]: 1, [F]: 1 }, 4, { quest: 'q_savia_herbolaria' }, '«Takemi me ha contado lo de la savia: quien le sirve bien a ella me sirve bien a mí. Te enseño la Poción de Savia.»'),
  potion('piel_roca', { [ROCA]: 2, [VITAL]: 1, [F]: 1 }, 4, { coins: 40, deliver: { [ROCA]: 3 } }, '«Una piel que endurece como la roca. Tres motas de roca y cuarenta monedas.»'),
  potion('sombra', { [NIEBLA]: 2, [BRISA]: 1, [F]: 1 }, 4, { coins: 40, deliver: { [NIEBLA]: 4 } }, '«El que pasa inadvertido vive más. Cuatro hongos de niebla y cuarenta monedas.»'),
  potion('levitacion', { [BRISA]: 2, [NIEBLA]: 1, [F]: 1 }, 5, { coins: 70, deliver: { [BRISA]: 3 } }, '«Para cruzar lo que no debe cruzarse. Tres motas de brisa y setenta monedas.»'),
  scroll('sustitucion', { [P]: 1, [T]: 1, [BRISA]: 2 }, 5, { coins: 50, deliver: { [BRISA]: 2 } }, '«Un tronco donde debía haber un hombre. El arte de desaparecer, por cincuenta monedas y dos motas de brisa.»'),
  scroll('clones', { [P]: 1, [T]: 1, [KIRO]: 2 }, 5, { coins: 60, deliver: { [KIRO]: 3 } }, '«Dos sombras que luchan por ti. Tres motas de kiro y sesenta monedas.»'),
  scroll('explosivo', { [P]: 1, [T]: 1, [BRASA]: 2 }, 5, { quest: 'q_carbon_para_gonbei' }, '«Gonbei dice que le has traído carbón del bueno. Con ese carbón se hacen sellos que revientan: te enseño uno.»'),
  scroll('inmovil', { [P]: 1, [T]: 1, [ROCA]: 2 }, 5, { quest: 'q_el_yunque' }, '«Quien se atreve con el Yunque sabe de pesos. Te enseño a atar sombras a la roca.»'),
  scroll('genjutsu', { [P]: 1, [T]: 1, [KIRO]: 1, [NIEBLA]: 1 }, 5, { coins: 90, zone: 'raices' }, '«Las ilusiones se escriben mejor con las raíces de testigo. Despeja las Raíces Hundidas y por noventa monedas te las enseño.»'),
  // ----- Para quien ya ha visto mundo -----
  scroll('invocacion_sapo', { [P]: 1, [T]: 1, [ROCA]: 1, [MAREA]: 1, [VITAL]: 1 }, 6, { coins: 80, zone: 'ceniza' }, '«Un sapo de piedra no se llama con palabras sino con sellos. Despeja el Santuario de Ceniza y te enseño el sello.»'),
  scroll('invocacion_cuervos', { [P]: 1, [T]: 1, [BRISA]: 2, [CHISPA]: 1 }, 6, { coins: 80, deliver: { [BRISA]: 4 } }, '«Cuervos veloces: cuatro motas de brisa de muestra y ochenta monedas.»'),
  scroll('purificacion', { [P]: 1, [T]: 2, [MAREA]: 2, [VITAL]: 1 }, 6, { quest: 'q_voz_de_ceniza' }, '«Los peregrinos hablan bien de ti. El Sello de Purificación se lo debo a ellos: te lo enseño.»'),
  potion('ojo_blanco', { [KIRO]: 1, [NIEBLA]: 2, [CHISPA]: 1, [F]: 1 }, 6, { quest: 'q_lentes_rotas' }, '«La astróloga me dijo que recompusiste lentes del Observatorio. Mira con ellas: te enseño el Ojo Blanco.»'),
  scroll('revelacion', { [P]: 2, [T]: 1, [KIRO]: 2 }, 6, { coins: 120, zone: 'marea' }, '«Ver lo que un objeto esconde. Despeja el Santuario de la Marea Negra y por ciento veinte monedas es tuyo.»'),
];

export const getAlchemyRecipe = (id: string): AlchemyRecipe | undefined => ALCHEMY_RECIPES.find((r) => r.id === id);

/** Nombre verdadero del resultado (las recetas enseñan a reconocerlo). */
export const resultName = (r: AlchemyRecipe): string => getArcana(r.result)?.name ?? r.result;

/** Descripción del resultado. */
export const resultDescription = (r: AlchemyRecipe): string => (getPotion(r.result) ?? getScroll(r.result))?.description ?? '';

// ---------- Botica (compra de lo básico) ----------

export interface ShopItem {
  itemId: string;
  price: number;
}

/** Frascos, papiro y tinta: lo que se compra, no se encuentra. */
export const ALCHEMY_SHOP: readonly ShopItem[] = INGREDIENT_LIST.filter((i) => i.shopPrice).map((i) => ({ itemId: i.id, price: i.shopPrice as number }));

export const getShopItem = (itemId: string): ShopItem | undefined => ALCHEMY_SHOP.find((s) => s.itemId === itemId);

// ---------- Aprender ----------

export const recipesKnown = (w: Pick<WorldState, 'recipes'> | undefined | null): string[] => w?.recipes ?? [];
export const knowsRecipe = (w: Pick<WorldState, 'recipes'> | undefined | null, id: string): boolean => recipesKnown(w).includes(id);

export interface LearnLine {
  label: string;
  met: boolean;
}

/** Qué pide Ginjirō por enseñar la receta y cuánto llevas cumplido (para mostrarlo y para validar). */
export function learnLines(r: AlchemyRecipe, p: Pick<Player, 'inventory' | 'coins'>, w: Pick<WorldState, 'quests' | 'cleared'> | undefined | null): LearnLine[] {
  const out: LearnLine[] = [];
  const l = r.learn;
  if (l.quest) {
    const done = w?.quests?.[l.quest]?.status === 'done';
    out.push({ label: `Encargo cobrado: «${getQuest(l.quest)?.title ?? l.quest}»`, met: done });
  }
  if (l.zone) out.push({ label: `Zona despejada: ${getZone(l.zone)?.name ?? l.zone}`, met: !!w?.cleared?.includes(l.zone) });
  for (const [id, n] of Object.entries(l.deliver ?? {})) {
    const have = p.inventory[id] ?? 0;
    out.push({ label: `Entregar ${n} × ${getMaterial(id)?.name ?? id} (${Math.min(have, n)}/${n})`, met: have >= n });
  }
  if (l.coins) out.push({ label: `${l.coins} monedas`, met: p.coins >= l.coins });
  return out;
}

export const canLearn = (r: AlchemyRecipe, p: Pick<Player, 'inventory' | 'coins'>, w: Pick<WorldState, 'quests' | 'cleared'> | undefined | null): boolean => learnLines(r, p, w).every((l) => l.met);

/** ¿Alcanzan los ingredientes y las monedas para preparar `n` unidades? */
export function maxBatch(r: AlchemyRecipe, p: Pick<Player, 'inventory' | 'coins'>): number {
  let n = BATCH_MAX;
  for (const [id, k] of Object.entries(r.needs)) n = Math.min(n, Math.floor((p.inventory[id] ?? 0) / k));
  if (r.coins > 0) n = Math.min(n, Math.floor(p.coins / r.coins));
  return Math.max(0, n);
}

/** Comprobación de coherencia para las pruebas. */
export function alchemyIsConsistent(): string[] {
  const bad: string[] = [];
  const seen = new Set<string>();
  for (const r of ALCHEMY_RECIPES) {
    if (seen.has(r.id)) bad.push(`receta repetida ${r.id}`);
    seen.add(r.id);
    if (!getArcana(r.result)) bad.push(`${r.id}: el resultado ${r.result} no existe`);
    for (const id of [...Object.keys(r.needs), ...Object.keys(r.learn.deliver ?? {})]) if (!getMaterial(id)) bad.push(`${r.id}: ingrediente ${id} desconocido`);
    if (r.learn.quest && !getQuest(r.learn.quest)) bad.push(`${r.id}: encargo ${r.learn.quest} desconocido`);
    if (r.learn.zone && !getZone(r.learn.zone)) bad.push(`${r.id}: zona ${r.learn.zone} desconocida`);
    if (!r.learn.quest && !r.learn.zone && !r.learn.coins && !r.learn.deliver) bad.push(`${r.id}: no pide nada`);
  }
  return bad;
}
