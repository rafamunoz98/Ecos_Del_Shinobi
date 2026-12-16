import { BAGS, BAG_ORDER, BASE_SLOTS, SELL_RATE, SLOT_KINDS, STACK_MAX, bagSlots, itemValue, sellPrice, slotKindOf, type BagId, type SlotKind } from '../content/bags';
import { isGear } from '../content/companions';
import { getMod } from '../content/enchants';
import { getEquipment } from '../content/items';
import { SHOP_PRICES } from '../content/shop';
import { getTrinket, isCursedTrinket } from '../content/trinkets';
import { getWeapon } from '../content/weapons';
import type { Player } from './types';

/*
 * Reglas del inventario por huecos (Hito 9.1). Todo se calcula a partir de `Player.inventory` (id → unidades) y `Player.bags`
 * (nivel de cada bolsa comprada): no hay nada que guardar aparte, así las partidas antiguas siguen valiendo.
 */

type BagsOwner = Pick<Player, 'inventory' | 'bags'>;

/** Nivel de una bolsa (0 = sin comprar). */
export const bagLevel = (p: Pick<Player, 'bags'>, id: BagId): number => Math.min(BAGS[id].levels.length, p.bags?.[id] ?? 0);

/** Huecos de cada tipo reservados por las bolsas, y los comunes. */
export function capacityOf(p: Pick<Player, 'bags'>): { general: number; byKind: Record<SlotKind, number> } {
  const byKind: Record<SlotKind, number> = { pocion: 0, pergamino: 0, arrojadiza: 0, material: 0, otro: 0 };
  let general = BASE_SLOTS;
  for (const id of BAG_ORDER) {
    const def = BAGS[id];
    const slots = bagSlots(id, bagLevel(p, id));
    if (def.kind === 'general') general += slots;
    else byKind[def.kind] += slots;
  }
  return { general, byKind };
}

/** Huecos que ocupa una pila de `n` unidades de un objeto. */
export const slotsFor = (id: string, n: number): number => (n > 0 ? Math.ceil(n / STACK_MAX[slotKindOf(id)]) : 0);

export interface Load {
  /** Huecos ocupados por tipo. */
  used: Record<SlotKind, number>;
  /** Huecos de las bolsas especiales por tipo. */
  bagCap: Record<SlotKind, number>;
  /** Huecos comunes ocupados (lo que desborda de cada tipo) y en total. */
  generalUsed: number;
  generalCap: number;
  /** Huecos totales ocupados y disponibles (bolsas + comunes). */
  total: number;
  cap: number;
}

export function loadOf(p: BagsOwner): Load {
  const { general, byKind } = capacityOf(p);
  const used: Record<SlotKind, number> = { pocion: 0, pergamino: 0, arrojadiza: 0, material: 0, otro: 0 };
  for (const [id, n] of Object.entries(p.inventory)) if (n > 0) used[slotKindOf(id)] += slotsFor(id, n);
  let generalUsed = 0;
  let total = 0;
  let cap = general;
  for (const k of SLOT_KINDS) {
    generalUsed += Math.max(0, used[k] - byKind[k]);
    total += used[k];
    cap += byKind[k];
  }
  return { used, bagCap: byKind, generalUsed, generalCap: general, total, cap };
}

/** Cuántas de `n` unidades de un objeto caben ahora mismo (0 = ninguna). Un objeto con valor `inventory[id]` ya presente rellena su pila. */
export function roomFor(p: BagsOwner, id: string, n: number): number {
  if (n <= 0) return 0;
  const kind = slotKindOf(id);
  const stack = STACK_MAX[kind];
  const have = p.inventory[id] ?? 0;
  const load = loadOf(p);
  const partial = have > 0 ? slotsFor(id, have) * stack - have : 0;
  const freeBag = Math.max(0, load.bagCap[kind] - load.used[kind]);
  const freeGeneral = Math.max(0, load.generalCap - load.generalUsed);
  return Math.min(n, partial + stack * (freeBag + freeGeneral));
}

export const canHold = (p: BagsOwner, id: string, n = 1): boolean => roomFor(p, id, n) >= n;

/** Siguiente mejora de una bolsa (null si ya está al máximo). */
export function nextBagLevel(p: Pick<Player, 'bags'>, id: BagId): { level: number; slots: number; price: number } | null {
  const lvl = bagLevel(p, id);
  const next = BAGS[id].levels[lvl];
  return next ? { level: lvl + 1, slots: next.slots, price: next.price } : null;
}

/** Lo que paga el mercader por UNA unidad (0 = no lo compra). */
export const unitSellPrice = (id: string): number => sellPrice(itemValue(id));

/** Valor «de tienda» de una pieza de equipo (lo que costaría comprarla): base + bonificación, más un extra si está encantada; la maldita vale la mitad. */
export function gearValue(id: string): number {
  const w = getWeapon(id);
  const e = getEquipment(id);
  const t = getTrinket(id);
  const mod = getMod(id);
  let v = w ? SHOP_PRICES.weaponBase + w.bonus * SHOP_PRICES.perBonus : e ? SHOP_PRICES.armorBase + e.bonus * SHOP_PRICES.perBonus : t ? 30 : 0;
  if (mod?.kind === 'enchant') v += SHOP_PRICES.enchantExtra;
  if (mod?.kind === 'curse' || isCursedTrinket(id)) v = Math.floor(v / 2);
  return v;
}

/** Lo que paga el mercader por una pieza de equipo. */
export const gearSellPrice = (id: string): number => Math.max(1, Math.floor(gearValue(id) * SELL_RATE));

/** Lo que paga el mercader por UNA unidad de lo que sea (equipo incluido). */
export const sellValueOf = (id: string): number => (isGear(id) ? gearSellPrice(id) : unitSellPrice(id));
