import { isArcana, isPotion, isScroll, getArcana } from './arcana';
import { getMaterial, isMaterial } from './crafting';
import { getThrowable } from './weapons';

/*
 * Inventario por huecos (Hito 9.1). Cada objeto de la mochila (pociones, pergaminos, arrojadizas, materiales, manuales...) ocupa
 * huecos: una pila de hasta `STACK_MAX` unidades por hueco. La mochila tiene `BASE_SLOTS` huecos comunes y, además, las bolsas
 * especiales que compres en la aldea añaden huecos que SOLO aceptan un tipo de objeto (bandolera de pociones, portapergaminos, cinto de
 * arrojadizas, bolsa de materiales). Lo que sobra de un tipo desborda a los huecos comunes. Lo que no cabe se queda en el suelo.
 * Las monedas, las esquirlas, las llaves y el equipo (armas, vestimentas, joyas) no ocupan hueco.
 */

export type SlotKind = 'pocion' | 'pergamino' | 'arrojadiza' | 'material' | 'otro';
export const SLOT_KINDS: readonly SlotKind[] = ['pocion', 'pergamino', 'arrojadiza', 'material', 'otro'];

export const SLOT_KIND_NAMES: Record<SlotKind, string> = {
  pocion: 'Pociones',
  pergamino: 'Pergaminos',
  arrojadiza: 'Arrojadizas',
  material: 'Materiales',
  otro: 'Varios',
};

/** Unidades que caben en un hueco. */
export const STACK_MAX: Record<SlotKind, number> = { pocion: 4, pergamino: 4, arrojadiza: 12, material: 10, otro: 4 };

/** Los ingredientes de alquimia (hierbas, motas, frascos...) son poca cosa y se apilan el doble que un material. */
export const INGREDIENT_STACK = 20;

/** Cuántas unidades caben en un hueco de este objeto. */
export const stackOf = (id: string): number => (id.startsWith('ing:') ? INGREDIENT_STACK : STACK_MAX[slotKindOf(id)]);

/** Huecos comunes de la mochila con la que empiezas. */
export const BASE_SLOTS = 12;

/** Prefijos de ids que cuentan como material (ingredientes de alquimia y cristales de encantamiento incluidos). */
const MATERIAL_PREFIXES = ['mat:', 'ing:', 'cri:'] as const;
export const isMaterialLike = (id: string): boolean => MATERIAL_PREFIXES.some((p) => id.startsWith(p));

/** En qué tipo de hueco va un objeto de la mochila. */
export function slotKindOf(id: string): SlotKind {
  if (isPotion(id)) return 'pocion';
  if (isScroll(id)) return 'pergamino';
  if (getThrowable(id)) return 'arrojadiza';
  if (isMaterial(id) || isMaterialLike(id)) return 'material';
  return 'otro';
}

// ---------- Bolsas que se compran ----------

export type BagId = 'mochila' | 'bandolera' | 'portapergaminos' | 'cinto' | 'bolsa_materiales';

export interface BagLevel {
  /** Huecos que añade este nivel. */
  slots: number;
  price: number;
}

export interface BagDef {
  id: BagId;
  name: string;
  /** 'general' = huecos comunes; si no, solo acepta ese tipo de objeto. */
  kind: SlotKind | 'general';
  description: string;
  levels: readonly BagLevel[];
}

export const BAGS: Record<BagId, BagDef> = {
  mochila: {
    id: 'mochila',
    name: 'Mochila reforzada',
    kind: 'general',
    description: 'Más huecos comunes: valen para cualquier objeto.',
    levels: [
      { slots: 4, price: 50 },
      { slots: 4, price: 120 },
      { slots: 4, price: 260 },
    ],
  },
  bandolera: {
    id: 'bandolera',
    name: 'Bandolera de pociones',
    kind: 'pocion',
    description: 'Huecos solo para pociones: frascos acolchados con tapones de corcho.',
    levels: [
      { slots: 3, price: 40 },
      { slots: 3, price: 100 },
      { slots: 4, price: 220 },
    ],
  },
  portapergaminos: {
    id: 'portapergaminos',
    name: 'Portapergaminos',
    kind: 'pergamino',
    description: 'Tubos de bambú para pergaminos: huecos solo para ellos.',
    levels: [
      { slots: 3, price: 40 },
      { slots: 3, price: 100 },
      { slots: 4, price: 220 },
    ],
  },
  cinto: {
    id: 'cinto',
    name: 'Cinto de arrojadizas',
    kind: 'arrojadiza',
    description: 'Fundas para shuriken, kunai y senbon: huecos solo para armas arrojadizas (12 por hueco).',
    levels: [
      { slots: 1, price: 30 },
      { slots: 2, price: 80 },
      { slots: 2, price: 180 },
    ],
  },
  bolsa_materiales: {
    id: 'bolsa_materiales',
    name: 'Bolsa de materiales',
    kind: 'material',
    description: 'Una bolsa de cuero con compartimentos para materiales, ingredientes y cristales.',
    levels: [
      { slots: 4, price: 45 },
      { slots: 4, price: 110 },
      { slots: 6, price: 240 },
    ],
  },
};

export const BAG_ORDER: readonly BagId[] = ['mochila', 'bandolera', 'portapergaminos', 'cinto', 'bolsa_materiales'];

export const getBag = (id: string): BagDef | undefined => (Object.hasOwn(BAGS, id) ? BAGS[id as BagId] : undefined);

/** Huecos que dan `level` mejoras de una bolsa. */
export function bagSlots(id: BagId, level: number): number {
  return BAGS[id].levels.slice(0, Math.max(0, level)).reduce((a, l) => a + l.slots, 0);
}

// ---------- Venta ----------

/** Cuánto paga el mercader respecto a lo que cuesta comprarlo. */
export const SELL_RATE = 0.4;

/** Precio de lo que se vende a granel (arrojadizas, materiales, manuales...). Las pociones y los pergaminos salen de su definición. */
export const THROWABLE_VALUE: Record<string, number> = { shuriken: 3, kunai_arrojadizo: 5, senbon: 4 };
export const MANUAL_VALUE = 40;

/** Valor «de tienda» de una unidad de un objeto de la mochila (lo que costaría comprarlo). 0 = no se puede vender. */
export function itemValue(id: string): number {
  if (isArcana(id)) return getArcana(id)?.price ?? 0;
  if (Object.hasOwn(THROWABLE_VALUE, id)) return THROWABLE_VALUE[id];
  const m = getMaterial(id);
  if (m) return m.value ?? (m.core ? 18 + m.tier * 8 : 3 + m.tier * 2);
  if (id.startsWith('manual:')) return MANUAL_VALUE;
  return Object.hasOwn(EXTRA_VALUES, id) ? EXTRA_VALUES[id] : isMaterialLike(id) ? 6 : 0;
}

/** Valores de objetos añadidos por otros módulos (ingredientes, cristales...): se rellena al cargarlos. */
export const EXTRA_VALUES: Record<string, number> = {};

/** Lo que paga el mercader por una unidad (mínimo 1 moneda si el objeto tiene valor). */
export const sellPrice = (value: number): number => (value > 0 ? Math.max(1, Math.floor(value * SELL_RATE)) : 0);
