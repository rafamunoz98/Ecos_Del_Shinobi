import type { EquipSlot } from '../core/types';
import { RANDOM_POTION, RANDOM_SCROLL } from './arcana';
import { RANDOM_INGREDIENT } from './ingredients';
import { RANDOM_TRINKET } from './trinkets';
import { baseGearId } from './enchants';
import { CAMPAIGN_ARMORS, CAMPAIGN_WEAPONS, tierFloorRange } from './gear_campaign';
import { QUEST_ARMORS } from './gear_quests';

/*
 * Ya no hay tónicos ni ungüentos: la vida y el kiro se recuperan con pociones (sin identificar al principio; ver arcana.ts),
 * con el paso del tiempo y descansando.
 */

// ---------- Equipo (vestimenta) ----------

export interface EquipmentDef {
  id: string;
  name: string;
  slot: EquipSlot;
  /** Vestimenta: suma a la defensa. */
  bonus: number;
  /** Vestimenta: clase (de menos a más aguante). Cuanto más pesada, más Fuerza exige. */
  armorClass?: ArmorClass;
  /** Vestimenta: Fuerza mínima para ponérsela. */
  req?: number;
  description: string;
  /** Colores del icono (claro, oscuro) y tramo de zona (1-9) de las vestimentas de la campaña. */
  look?: readonly [string, string];
  tier?: number;
}

export type ArmorClass = 'ligera' | 'media' | 'pesada';
export const ARMOR_CLASS_NAMES: Record<ArmorClass, string> = { ligera: 'Armadura ligera', media: 'Armadura media', pesada: 'Armadura pesada' };

export const EQUIPMENT: Record<string, EquipmentDef> = {
  chaleco_acolchado: { id: 'chaleco_acolchado', name: 'Chaleco acolchado', slot: 'armor', bonus: 1, armorClass: 'ligera', req: 3, description: 'Armadura ligera: +1 de defensa. Exige Fuerza 3.' },
  cota_de_laminas: { id: 'cota_de_laminas', name: 'Cota de láminas', slot: 'armor', bonus: 2, armorClass: 'media', req: 4, description: 'Armadura media: +2 de defensa. Exige Fuerza 4.' },
  coraza_de_pizarra: { id: 'coraza_de_pizarra', name: 'Coraza de pizarra', slot: 'armor', bonus: 4, armorClass: 'pesada', req: 5, description: 'Armadura pesada: +4 de defensa, la que más aguanta. Exige Fuerza 5.' },
};

Object.assign(EQUIPMENT, CAMPAIGN_ARMORS, QUEST_ARMORS);

/** Acepta ids con modificador («cota_de_laminas~roca»): devuelve la definición de la vestimenta base. */
export function getEquipment(id: string | null | undefined): EquipmentDef | undefined {
  const base = id ? baseGearId(id) : '';
  return base && Object.hasOwn(EQUIPMENT, base) ? EQUIPMENT[base] : undefined;
}

// ---------- Moneda, materiales y llaves ----------

/** Monedas y esquirlas: se acumulan en el jugador (no ocupan mochila) y pagan las mejoras de la forja. */
export const CURRENCY: Record<string, { id: string; name: string; description: string }> = {
  moneda: { id: 'moneda', name: 'Monedas', description: 'Moneda de bronce de los Custodios. Sirve para mejorar armas en una mesa de forja.' },
  esquirla: { id: 'esquirla', name: 'Esquirlas de campana', description: 'Fragmentos de bronce vivo. En la forja valen más que las monedas.' },
};

/** Llaves de un solo sector: se deshacen al cruzar la escalera (como en Pixel Dungeon). */
export const KEYS: Record<string, { id: string; name: string; description: string }> = {
  llave_hierro: { id: 'llave_hierro', name: 'Llave de hierro', description: 'Abre una cámara sellada de este sector.' },
  llave_laca: { id: 'llave_laca', name: 'Llave de laca', description: 'Abre un cofre lacado de este sector.' },
};

/** Manual sin abrir (en el suelo o un cofre): al recogerlo se convierte en el manual de una técnica que aún no conoces. */
export const MANUAL_ITEM = 'manual_tecnica';

/** Manual de fusión sin abrir: al recogerlo se convierte en el manual de la técnica de fusión de tus DOS afinidades (si la tienes). */
export const MANUAL_FUSION = 'manual_fusion';

export const isKey = (id: string): boolean => Object.hasOwn(KEYS, id);
export const isCurrency = (id: string): boolean => Object.hasOwn(CURRENCY, id);

// ---------- Botín ----------

export interface LootEntry {
  kind: 'item' | 'equipment' | 'weapon' | 'throwable' | 'coins' | 'shards';
  id: string;
  weight: number;
  /** Primer sector en el que puede aparecer (lo raro no es obligatorio para avanzar). */
  minFloor: number;
  /** Último sector en el que sale (el equipo de tramos bajos deja de salir en las zonas hondas). */
  maxFloor?: number;
  /** Unidades (arrojadizas, consumibles apilados) o cantidad base (monedas y esquirlas; las monedas crecen con el sector). */
  amount?: number;
}

/**
 * Objetos sueltos por el suelo de los sectores: consumibles, arrojadizas, monedas y esquirlas.
 * Lo potente (armas, vestimenta) vive en cofres y cámaras selladas.
 */
export const GROUND_LOOT: readonly LootEntry[] = [
  { kind: 'coins', id: 'moneda', weight: 6, minFloor: 1, amount: 2 },
  { kind: 'shards', id: 'esquirla', weight: 2, minFloor: 1, amount: 1 },
  { kind: 'item', id: RANDOM_POTION, weight: 3, minFloor: 1 },
  { kind: 'item', id: RANDOM_SCROLL, weight: 2, minFloor: 1 },
  { kind: 'item', id: RANDOM_INGREDIENT, weight: 3, minFloor: 1, amount: 2 },
  { kind: 'throwable', id: 'shuriken', weight: 2, minFloor: 1, amount: 2 },
  { kind: 'throwable', id: 'senbon', weight: 1, minFloor: 1, amount: 2 },
  { kind: 'throwable', id: 'kunai_arrojadizo', weight: 1, minFloor: 2, amount: 1 },
];

/** Cofre de madera: equipo y reservas generosas. */
export let CHEST_LOOT: readonly LootEntry[] = [
  // Las armas cuerpo a cuerpo son raras (cuentan menos de una de cada ocho): lo normal son vestimentas, joyas y reservas.
  { kind: 'weapon', id: 'kunai_de_hierro', weight: 1, minFloor: 1, maxFloor: 13 },
  { kind: 'weapon', id: 'latigo_de_cadena', weight: 1, minFloor: 1, maxFloor: 20 },
  { kind: 'weapon', id: 'hoja_afilada', weight: 1, minFloor: 2, maxFloor: 20 },
  { kind: 'weapon', id: 'lanza_de_bambu', weight: 1, minFloor: 2, maxFloor: 20 },
  { kind: 'weapon', id: 'hoja_de_ceniza', weight: 1, minFloor: 3, maxFloor: 27 },
  { kind: 'equipment', id: 'chaleco_acolchado', weight: 3, minFloor: 1, maxFloor: 13 },
  { kind: 'equipment', id: 'cota_de_laminas', weight: 6, minFloor: 2, maxFloor: 20 },
  { kind: 'equipment', id: 'coraza_de_pizarra', weight: 3, minFloor: 3, maxFloor: 27 },
  { kind: 'item', id: RANDOM_TRINKET, weight: 6, minFloor: 1 },
  { kind: 'item', id: RANDOM_POTION, weight: 4, minFloor: 1 },
  { kind: 'item', id: RANDOM_SCROLL, weight: 3, minFloor: 1 },
  { kind: 'item', id: RANDOM_INGREDIENT, weight: 3, minFloor: 1, amount: 3 },
  { kind: 'coins', id: 'moneda', weight: 4, minFloor: 1, amount: 4 },
  { kind: 'shards', id: 'esquirla', weight: 3, minFloor: 1, amount: 2 },
  { kind: 'throwable', id: 'shuriken', weight: 3, minFloor: 1, amount: 3 },
  { kind: 'throwable', id: 'senbon', weight: 3, minFloor: 1, amount: 3 },
  { kind: 'throwable', id: 'kunai_arrojadizo', weight: 3, minFloor: 2, amount: 2 },
];

/** Cofre lacado (exige llave de laca): siempre equipo bueno. */
export let LACQUER_LOOT: readonly LootEntry[] = [
  { kind: 'weapon', id: 'hoja_afilada', weight: 1, minFloor: 1, maxFloor: 20 },
  { kind: 'weapon', id: 'lanza_de_bambu', weight: 1, minFloor: 1, maxFloor: 20 },
  { kind: 'weapon', id: 'hoja_de_ceniza', weight: 1, minFloor: 2, maxFloor: 27 },
  { kind: 'equipment', id: 'cota_de_laminas', weight: 3, minFloor: 1, maxFloor: 20 },
  { kind: 'equipment', id: 'coraza_de_pizarra', weight: 3, minFloor: 2, maxFloor: 27 },
  { kind: 'item', id: RANDOM_TRINKET, weight: 4, minFloor: 1 },
];

/**
 * Equipo de la campaña (Hito 8.3): cada arma y vestimenta sale desde su tramo y deja de salir cuando hay dos tramos mejores.
 * Lo que solo se fabrica con una esencia de Eco (ver crafting.ts) no cae en cofres.
 */
export const CRAFT_ONLY: ReadonlySet<string> = new Set(['maza_del_musgo', 'ala_de_alua', 'cuerno_de_cenicorno', 'colmillo_de_tronante', 'espina_de_marejal', 'rayo_de_lumbrel', 'badajo_de_sordal', 'manto_de_alua', 'caparazon_de_mohoron', 'piel_de_sordal', 'badajo_hendido']);

function campaignEntries(chestWeight: { weapon: number; armor: number }): LootEntry[] {
  const out: LootEntry[] = [];
  for (const wp of Object.values(CAMPAIGN_WEAPONS)) {
    if (CRAFT_ONLY.has(wp.id) || !wp.tier) continue;
    const r = tierFloorRange(wp.tier);
    out.push({ kind: 'weapon', id: wp.id, weight: chestWeight.weapon, minFloor: r.min, maxFloor: r.max });
  }
  for (const ar of Object.values(CAMPAIGN_ARMORS)) {
    if (CRAFT_ONLY.has(ar.id) || !ar.tier) continue;
    const r = tierFloorRange(ar.tier);
    out.push({ kind: 'equipment', id: ar.id, weight: chestWeight.armor, minFloor: r.min, maxFloor: r.max });
  }
  return out;
}

// Las armas siguen siendo raras: pesan poco aunque haya muchas (se prefiere que el equipo sea sobre todo vestimenta y joyas).
CHEST_LOOT = [...CHEST_LOOT, ...campaignEntries({ weapon: 0.2, armor: 1 })];
LACQUER_LOOT = [...LACQUER_LOOT, ...campaignEntries({ weapon: 0.2, armor: 1 })];

/** Cámara sellada (exige llave de hierro): una pieza de equipo y varias reservas. */
export const VAULT_GEAR: readonly LootEntry[] = LACQUER_LOOT;
export const VAULT_EXTRAS: readonly LootEntry[] = [
  { kind: 'throwable', id: 'kunai_arrojadizo', weight: 1, minFloor: 1, amount: 3 },
  { kind: 'throwable', id: 'senbon', weight: 1, minFloor: 1, amount: 3 },
  { kind: 'shards', id: 'esquirla', weight: 3, minFloor: 1, amount: 2 },
  { kind: 'coins', id: 'moneda', weight: 3, minFloor: 1, amount: 6 },
  { kind: 'item', id: 'manual_tecnica', weight: 1, minFloor: 2 },
  { kind: 'item', id: RANDOM_SCROLL, weight: 2, minFloor: 1 },
  { kind: 'item', id: RANDOM_POTION, weight: 1, minFloor: 1 },
];

export const ALL_LOOT_TABLES: readonly (readonly LootEntry[])[] = [GROUND_LOOT, CHEST_LOOT, LACQUER_LOOT, VAULT_EXTRAS];

export function lootTableFor(floor: number, table: readonly LootEntry[] = CHEST_LOOT): LootEntry[] {
  return table.filter((e) => e.minFloor <= floor && (e.maxFloor ?? Number.POSITIVE_INFINITY) >= floor);
}

/** Monedas de una entrada: la cantidad base crece con el sector. */
export const coinAmount = (base: number, floor: number): number => base + (floor - 1);
