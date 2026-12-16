import type { Affinity, CompanionEngage, CompanionOrders, CompanionRecord, CompanionStyle, EquipSlot, Player, VillageChest } from '../core/types';
import { AFFINITIES } from './affinities';
import { BALANCE } from './balance';
import { CHARACTERS } from './characters';
import { getMod } from './enchants';
import { mateBonusFor } from './ecos';
import { getEquipment } from './items';
import { getPotion, isPotion } from './arcana';
import { getTechnique } from './techniques';
import { getTrinket, wornEffects } from './trinkets';
import { forgeBonus, getThrowable, getWeapon } from './weapons';

/*
 * Compañeros (Hito 7.3). Cualquier personaje desbloqueado, menos el tuyo, puede acompañarte: se elige en la posada de la aldea,
 * va siempre pegado a ti, pelea con su kit, lleva su propio equipo (arma, vestimenta, anillo y colgante), unas pociones y un
 * carcaj de arrojadizas, y obedece dos órdenes: CUÁNDO ataca (`engage`) y CON QUÉ (`style`).
 */

export const ENGAGE_LABELS: Record<CompanionEngage, { name: string; description: string }> = {
  auto: { name: 'Normal', description: 'Ataca a los enemigos que haya cerca.' },
  passive: { name: 'No atacar', description: 'No ataca a nadie (sí te cura, te protege y bebe sus pociones).' },
  assist: { name: 'Solo si atacas', description: 'Ataca únicamente en las rondas en que tú atacas: pega al enemigo más cercano a tu objetivo.' },
};

export const STYLE_LABELS: Record<CompanionStyle, { name: string; description: string }> = {
  tecnicas: { name: 'Técnicas', description: 'Prioriza las técnicas mientras tenga kiro; sin kiro, pelea con el arma.' },
  fisico: { name: 'Físico', description: 'Solo arma cuerpo a cuerpo y arrojadizas: guarda su kiro para curar y proteger.' },
  mixto: { name: 'Mixto', description: 'Usa técnicas contra grupos o enemigos duros y el arma contra el resto.' },
};

export const ENGAGES: readonly CompanionEngage[] = ['auto', 'passive', 'assist'];
export const STYLES: readonly CompanionStyle[] = ['tecnicas', 'fisico', 'mixto'];

export const defaultOrders = (): CompanionOrders => ({ engage: 'auto', style: 'mixto' });

export const emptyChest = (): VillageChest => ({ weapons: [], armors: [], trinkets: [], items: {} });

/** Personajes que pueden acompañarte: los desbloqueados menos el que juegas. */
export function companionCandidates(unlocked: readonly Affinity[], hero: Affinity): Affinity[] {
  return AFFINITIES.filter((a) => a !== hero && unlocked.includes(a));
}

/** Ficha nueva de un compañero: vida y kiro llenos, sin equipo y con las órdenes indicadas (por defecto, las normales). */
export function newCompanion(affinity: Affinity, level: number, orders: CompanionOrders = defaultOrders()): CompanionRecord {
  const rec: CompanionRecord = { affinity, hp: 1, kiro: 0, downed: false, orders: { ...orders }, equipment: { weapon: null, armor: null, ring: null, pendant: null }, bag: {}, quiver: {} };
  const st = companionStatsOf(level, rec, null);
  rec.hp = st.maxHp;
  rec.kiro = st.maxKiro;
  return rec;
}

export interface CompanionStats {
  maxHp: number;
  maxKiro: number;
  /** Poder base (se suma el del arma solo en los golpes cuerpo a cuerpo). */
  power: number;
  defense: number;
  /** Poder del arma equipada (con mejoras de forja y encantamiento). */
  weaponPower: number;
}

/**
 * Estadísticas del compañero a tu nivel con lo que lleva puesto. Los requisitos de Fuerza no cuentan para él: se pone
 * lo que le des. `owner` aporta los niveles de forja de las armas (siguen unidos al objeto, lo lleve quien lo lleve).
 */
export function companionStatsOf(level: number, rec: CompanionRecord, owner: Pick<Player, 'weaponLevels' | 'ecos'> | null): CompanionStats {
  const c = BALANCE.companion;
  const eco = mateBonusFor(owner?.ecos, rec.affinity);
  const worn = wornEffects(rec.equipment);
  const weapon = getWeapon(rec.equipment.weapon);
  const forge = owner && rec.equipment.weapon ? forgeBonus(rec.equipment.weapon, owner.weaponLevels[rec.equipment.weapon] ?? 0) : 0;
  return {
    maxHp: Math.max(1, c.baseHp + c.hpPerLevel * level + (worn.maxHp ?? 0) + eco.maxHp),
    maxKiro: Math.max(0, c.baseKiro + c.kiroPerLevel * level + (worn.maxKiro ?? 0) + eco.maxKiro),
    power: Math.max(1, c.basePower + Math.floor((level - 1) / 2) + (worn.power ?? 0) + eco.power),
    defense: Math.max(0, (getEquipment(rec.equipment.armor)?.bonus ?? 0) + (getMod(rec.equipment.armor)?.defense ?? 0) + (worn.defense ?? 0) + eco.defense),
    weaponPower: weapon ? weapon.bonus + forge + (getMod(rec.equipment.weapon)?.power ?? 0) : 0,
  };
}

/** Técnicas del kit del compañero que ya domina a ese nivel (el nivel del jugador) y que sabe usar él solo. */
export function companionTechniques(affinity: Affinity, level: number): string[] {
  return CHARACTERS[affinity].kit
    .filter((k) => k.level <= level)
    .map((k) => k.techniqueId)
    .filter(supportedByCompanion);
}

/**
 * Lo que sabe hacer un compañero con una técnica: daño (en zona, línea o a su alrededor), curar, protegerse y proteger, e invocar.
 * Los saltos, los muros y los señuelos exigen mover al lanzador o al mapa a voluntad: él no los usa.
 */
export function supportedByCompanion(techniqueId: string): boolean {
  const def = getTechnique(techniqueId);
  if (!def) return false;
  const k = def.target.kind;
  if (k === 'blink' || k === 'barrier') return false;
  if (def.leaveDecoy) return false;
  return Boolean(def.damage || def.heal || def.selfStatus || def.summon);
}

/** Dónde va un objeto cuando se lo das al compañero (null = no puede llevarlo). */
export type MateSlot = EquipSlot | 'quiver' | 'bag';

export function mateSlotOf(itemId: string): MateSlot | null {
  if (getWeapon(itemId)) return 'weapon';
  if (getEquipment(itemId)) return 'armor';
  const t = getTrinket(itemId);
  if (t) return t.slot;
  if (getThrowable(itemId)) return 'quiver';
  if (isPotion(itemId)) {
    const fx = getPotion(itemId)?.effect;
    return fx && (fx.kind === 'heal' || fx.kind === 'kiro') ? 'bag' : null;
  }
  return null;
}

/** ¿Es equipo (una pieza única, no un montón de objetos)? */
export const isGear = (itemId: string): boolean => {
  const s = mateSlotOf(itemId);
  return s !== null && s !== 'quiver' && s !== 'bag';
};

/** Todo lo que lleva el compañero, para devolverlo (al baúl o a ti): equipo, pociones y arrojadizas. */
export function mateLoad(rec: CompanionRecord): { gear: string[]; stacks: [string, number][] } {
  const gear = Object.values(rec.equipment).filter((id): id is string => !!id);
  const stacks = [...Object.entries(rec.bag), ...Object.entries(rec.quiver)].filter(([, n]) => n > 0);
  return { gear, stacks };
}

/** Texto corto de lo que hace el compañero ahora (para el panel y el HUD). */
export function ordersSummary(o: CompanionOrders): string {
  return `${ENGAGE_LABELS[o.engage].name} · ${STYLE_LABELS[o.style].name}`;
}
