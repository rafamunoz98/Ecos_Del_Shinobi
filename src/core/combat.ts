import { BALANCE } from '../content/balance';
import { getMod } from '../content/enchants';
import { getEquipment } from '../content/items';
import { forgeBonus, getWeapon } from '../content/weapons';

export { forgeBonus, forgeStep } from '../content/weapons';
import { wornEffects } from '../content/trinkets';
import type { Player } from './types';

/** Fórmula inicial del documento de reglas: daño = max(1, poder + bonificación - defensa). */
export function calcDamage(power: number, bonus: number, defense: number): number {
  return Math.max(1, power + bonus - defense);
}

/** Nivel de mejora de forja de un arma (0 si nunca se mejoró). */
export function weaponLevel(p: Player, weaponId: string | null | undefined): number {
  return weaponId ? (p.weaponLevels[weaponId] ?? 0) : 0;
}

/** Un potenciador porcentual: `pct` de `base`, con un mínimo (los primeros niveles no se quedan sin efecto). */
export function pctBonus(base: number, rule: { pct: number; min: number }): number {
  return Math.max(rule.min, Math.round(Math.max(0, base) * rule.pct));
}

/** Poder base + bonificación del arma equipada + mejoras de forja; sobre eso, los estados potenciadores (en porcentaje). */
export function effectivePower(p: Player): number {
  const w = getWeapon(p.equipment.weapon);
  const mod = getMod(p.equipment.weapon)?.power ?? 0;
  const base = p.power + (w?.bonus ?? 0) + forgeBonus(p.equipment.weapon, weaponLevel(p, p.equipment.weapon)) + mod + (wornEffects(p.equipment).power ?? 0);
  const boosted = (p.statuses.some((s) => s.id === 'potenciado') ? pctBonus(base, BALANCE.potentiated) : 0) + (p.statuses.some((s) => s.id === 'despertar') ? pctBonus(base, BALANCE.awakenPower) : 0);
  return Math.max(1, base + boosted);
}

/** Defensa base + vestimenta; sobre eso, «protegido» y «despertar» (en porcentaje). */
export function effectiveDefense(p: Player): number {
  const mod = getMod(p.equipment.armor)?.defense ?? 0;
  const base = p.defense + (getEquipment(p.equipment.armor)?.bonus ?? 0) + mod + (wornEffects(p.equipment).defense ?? 0);
  const boosted = (p.statuses.some((s) => s.id === 'protegido') ? pctBonus(base, BALANCE.protectedDef) : 0) + (p.statuses.some((s) => s.id === 'despertar') ? pctBonus(base, BALANCE.awakenDefense) : 0);
  return Math.max(0, base + boosted);
}

/** Experiencia necesaria para pasar del nivel dado al siguiente. */
export function xpToNext(level: number): number {
  return BALANCE.xp.base + BALANCE.xp.step * level;
}

/** Fuerza total del jugador: la base más lo que den las joyas que lleva puestas. */
export function strengthOf(p: Player): number {
  return Math.max(0, p.strength + (wornEffects(p.equipment).strength ?? 0));
}

/** Fuerza que exige un arma: la base menos un punto por nivel de forja (nunca menos de 1). Los puños no exigen nada. */
export function weaponReq(p: Player, weaponId: string): number {
  const w = getWeapon(weaponId);
  if (!w) return 0;
  return Math.max(1, w.req - weaponLevel(p, weaponId));
}

/** Fuerza que exige una vestimenta (0 si no exige nada). */
export function armorReq(armorId: string): number {
  return getEquipment(armorId)?.req ?? 0;
}

/** ¿Tiene fuerza para vestirla? */
export function canWear(p: Player, armorId: string): boolean {
  return strengthOf(p) >= armorReq(armorId);
}

/** ¿Tiene fuerza para empuñarla? */
export function canWield(p: Player, weaponId: string): boolean {
  return strengthOf(p) >= weaponReq(p, weaponId);
}
