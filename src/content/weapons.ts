import { BALANCE } from './balance';
import { baseGearId, type ModDef } from './enchants';
import { CAMPAIGN_WEAPONS } from './gear_campaign';
import { LEGEND_WEAPONS } from './gear_legends';
import { QUEST_WEAPONS } from './gear_quests';

/*
 * Armas. Dos familias:
 *  - Cuerpo a cuerpo (WEAPONS): una equipada cada vez, no se gastan. El tipo decide a qué casillas llega.
 *      blade  golpea a un enemigo adyacente (se ataca al caminar hacia él).
 *      whip   alcanza hasta `reach` casillas en línea recta y golpea al primer enemigo que encuentra.
 *      spear  ataca `reach` casillas en línea y atraviesa: golpea a todos los que haya.
 *  - Arrojadizas (THROWABLES): se llevan en el inventario por unidades y se lanzan a una casilla visible.
 *    Al acertar se clavan en el enemigo y caen al suelo cuando muere (salvo que se rompan); si fallan, caen donde llegan.
 */
export type WeaponKind = 'blade' | 'whip' | 'spear' | 'axe' | 'hammer' | 'twin' | 'bow';

/** Armas que golpean a un enemigo adyacente (se ataca al caminar hacia él): la hoja y las tres que añaden un efecto. */
export const MELEE_KINDS: readonly WeaponKind[] = ['blade', 'axe', 'hammer', 'twin'];
/** Armas de línea que golpean solo al primer enemigo que encuentran. */
export const FIRST_HIT_KINDS: readonly WeaponKind[] = ['whip', 'bow'];
export const isMeleeKind = (k: WeaponKind): boolean => MELEE_KINDS.includes(k);

export interface WeaponDef {
  id: string;
  name: string;
  kind: WeaponKind;
  /** Suma al poder de ataque. */
  bonus: number;
  /** Alcance en casillas (1 = adyacente). */
  reach: number;
  /** Fuerza mínima para empuñarla; cada nivel de forja la reduce en 1 (mínimo 1). */
  req: number;
  description: string;
  /** Colores del icono (claro, oscuro) para las armas de la campaña. */
  look?: readonly [string, string];
  /** Nivel de zona al que pertenece (1-9): lo usan el botín y la tienda. */
  tier?: number;
}

/** Sin arma equipada peleas a puños: ataque adyacente sin bonificación, y no exige fuerza. */
export const FISTS_ID = 'punos';
export const FISTS: WeaponDef = { id: FISTS_ID, name: 'Puños', kind: 'blade', bonus: 0, reach: 1, req: 0, description: 'Sin arma: golpeas a un enemigo adyacente con los puños.' };

export const WEAPONS: Record<string, WeaponDef> = {
  kunai_de_hierro: { id: 'kunai_de_hierro', name: 'Kunai de hierro', kind: 'blade', bonus: 1, reach: 1, req: 3, description: 'Hoja corta y equilibrada. +1 de poder.' },
  latigo_de_cadena: { id: 'latigo_de_cadena', name: 'Látigo de cadena', kind: 'whip', bonus: 0, reach: 2, req: 3, description: 'Alcanza hasta 2 casillas en línea recta y golpea al primer enemigo que encuentra.' },
  lanza_de_bambu: { id: 'lanza_de_bambu', name: 'Lanza de bambú', kind: 'spear', bonus: 1, reach: 2, req: 4, description: 'Ataca 2 casillas en línea y atraviesa: golpea a todos los que haya. +1 de poder.' },
  hoja_afilada: { id: 'hoja_afilada', name: 'Hoja afilada', kind: 'blade', bonus: 2, reach: 1, req: 4, description: 'Una espada corta bien cuidada. +2 de poder.' },
  hoja_de_ceniza: { id: 'hoja_de_ceniza', name: 'Hoja de ceniza', kind: 'blade', bonus: 3, reach: 1, req: 5, description: 'Acero ennegrecido por el fuego del santuario. +3 de poder.' },
};

Object.assign(WEAPONS, CAMPAIGN_WEAPONS, QUEST_WEAPONS, LEGEND_WEAPONS);

/** Acepta ids con modificador («hoja_afilada~llama»): devuelve la definición del arma base. */
export function getWeapon(id: string | null | undefined): WeaponDef | undefined {
  const base = id ? baseGearId(id) : '';
  return base && Object.hasOwn(WEAPONS, base) ? WEAPONS[base] : undefined;
}

/** Arma o puños (id 'punos'). */
export function weaponOrFists(id: string | null | undefined): WeaponDef {
  return getWeapon(id) ?? FISTS;
}

/** Nombre con el nivel de mejora de la forja: «Hoja afilada +2». */
export function weaponLabel(id: string, level = 0): string {
  const name = getWeapon(id)?.name ?? id;
  return level > 0 ? `${name} +${level}` : name;
}

export interface ThrowableDef {
  id: string;
  name: string;
  damage: number;
  /** No resta la defensa del objetivo. */
  ignoreDefense?: boolean;
  /** Alcance máximo (distancia Manhattan). */
  range: number;
  /** Probabilidad de que se rompa o pierda al lanzarla (1 = siempre se gasta). */
  breakChance: number;
  description: string;
  /** Efecto del impacto (estados, descarga que salta, empujón); lo potencian tu afinidad y tu nivel. */
  fx?: Pick<ModDef, 'affinity' | 'onHitStatus' | 'onHitStatus2' | 'chain' | 'push'>;
  /** Marca de salto: al lanzarla, apareces junto a ella (o junto al enemigo al que acierta). */
  warp?: boolean;
  /** Arrojadiza común de la que sale al imbuirla con un cristal (ver content/enchanting). */
  from?: string;
}

export const THROWABLES: Record<string, ThrowableDef> = {
  shuriken: { id: 'shuriken', name: 'Shuriken', damage: 3, range: 8, breakChance: 0.4, description: 'Estrella de acero. Se lanza hasta 8 casillas y se clava en el enemigo; se rompe el 40 % de las veces. Si no, cae al suelo cuando muere.' },
  kunai_arrojadizo: { id: 'kunai_arrojadizo', name: 'Kunai arrojadizo', damage: 4, range: 7, breakChance: 0.3, description: 'Más pesado: 4 de daño hasta 7 casillas. Se rompe el 30 % de las veces; el resto se recupera al abatir al enemigo.' },
  senbon: { id: 'senbon', name: 'Senbon', damage: 4, ignoreDefense: true, range: 9, breakChance: 0.55, description: 'Aguja finísima que ignora la defensa: 4 de daño hasta 9 casillas. Se clava en el enemigo; se pierde más de la mitad de las veces (55 %).' },
  // ----- Imbuidas con un cristal en el taller de la aldea (Hito 9.2) -----
  shuriken_de_brasa: { id: 'shuriken_de_brasa', name: 'Shuriken de brasa', damage: 4, range: 8, breakChance: 0.4, from: 'shuriken', fx: { affinity: 'ascua', onHitStatus: { status: 'quemadura', turns: 3, chance: 0.9 } }, description: 'Shuriken al rojo: 4 de daño hasta 8 casillas y prende al enemigo (quemadura). Se rompe el 40 % de las veces.' },
  shuriken_de_trueno: { id: 'shuriken_de_trueno', name: 'Shuriken de trueno', damage: 4, range: 8, breakChance: 0.4, from: 'shuriken', fx: { affinity: 'rayo', onHitStatus: { status: 'aturdido', turns: 1, chance: 0.5 }, chain: 0.5 }, description: 'Shuriken cargado: 4 de daño hasta 8 casillas, a veces aturde y la descarga salta a otro enemigo cercano. Se rompe el 40 % de las veces.' },
  senbon_de_escarcha: { id: 'senbon_de_escarcha', name: 'Senbon de escarcha', damage: 4, ignoreDefense: true, range: 9, breakChance: 0.55, from: 'senbon', fx: { affinity: 'marea', onHitStatus: { status: 'ralentizado', turns: 3, chance: 0.9 }, onHitStatus2: { status: 'aturdido', turns: 2, chance: 0.3 } }, description: 'Aguja helada que ignora la defensa: ralentiza al enemigo y a veces lo congela en el sitio. Se pierde más de la mitad de las veces.' },
  kunai_de_viento: { id: 'kunai_de_viento', name: 'Kunai de viento', damage: 5, range: 7, breakChance: 0.3, from: 'kunai_arrojadizo', fx: { affinity: 'vendaval', push: { cells: 2, chance: 1 } }, description: 'Kunai con un remolino atado a la empuñadura: 5 de daño hasta 7 casillas y empuja al enemigo dos casillas. Se rompe el 30 % de las veces.' },
  kunai_de_marca: { id: 'kunai_de_marca', name: 'Kunai de marca', damage: 3, range: 9, breakChance: 0, from: 'kunai_arrojadizo', warp: true, description: 'Marca el espacio donde cae: al lanzarla apareces junto a ella (o pegado al enemigo al que acierta). Nunca se rompe.' },
};

export function getThrowable(id: string): ThrowableDef | undefined {
  return Object.hasOwn(THROWABLES, id) ? THROWABLES[id] : undefined;
}

/** Poder que suma cada nivel de forja a un arma: un porcentaje de su bonificación (mínimo BALANCE.forge.bonusPerLevel). */
export function forgeStep(weaponId: string | null | undefined): number {
  const w = getWeapon(weaponId);
  return Math.max(BALANCE.forge.bonusPerLevel, Math.round((w?.bonus ?? 0) * BALANCE.forge.pctPerLevel));
}

/** Poder total que dan `level` niveles de forja a un arma. */
export const forgeBonus = (weaponId: string | null | undefined, level: number): number => level * forgeStep(weaponId);

