import { CRYSTAL_PREFIX } from './crafting';
import { MODS, baseGearId, isCursedGear, weaponFx } from './enchants';
import { THROWABLES, getWeapon } from './weapons';

/*
 * Taller de encantamientos (Hito 9.2). Kohaku, la tallista de la aldea, hace tres cosas:
 *   · Tallar cristales: materiales de las zonas (carbón, mena, perlas, hielo...) + monedas → un cristal de un elemento.
 *   · Encantar un arma: un cristal + monedas. El efecto sustituye al que traía el arma (a menos que sea legendaria: ya lleva el suyo).
 *   · Imbuir arrojadizas: unas cuantas arrojadizas corrientes + un cristal → arrojadizas con efecto (fuego, trueno, escarcha...).
 * Todos los nombres son originales.
 */

export const ENCHANTER_KIND = 'encantadora_aldea';
export const ENCHANTER_NAME = 'Kohaku, la Tallista de Cristales';

export interface CrystalRecipe {
  /** Id del cristal («cri:llama»). */
  crystal: string;
  /** Encantamiento que da (id de ModDef). */
  mod: string;
  /** Materiales (id → cantidad) y monedas que cuesta tallarlo. */
  needs: Record<string, number>;
  coins: number;
}

const c = (slug: string, mod: string, needs: Record<string, number>, coins: number): CrystalRecipe => ({ crystal: CRYSTAL_PREFIX + slug, mod, needs, coins });

export const CRYSTAL_RECIPES: readonly CrystalRecipe[] = [
  c('vendaval', 'vendaval', { 'mat:fibra_del_umbral': 4 }, 15),
  c('quebranto', 'quebranto', { 'mat:savia_endurecida': 3 }, 20),
  c('llama', 'llama', { 'mat:carbon_vivo': 3 }, 20),
  c('trueno', 'trueno', { 'mat:mena_conductora': 3 }, 25),
  c('marea', 'marea', { 'mat:perla_negra': 3 }, 30),
  c('pliegue', 'pliegue', { 'mat:cristal_astral': 3, 'mat:nucleo_de_hoshi': 1 }, 90),
  c('escarcha', 'escarcha', { 'mat:hielo_eterno': 3 }, 40),
];

export const getCrystalRecipe = (crystalId: string): CrystalRecipe | undefined => CRYSTAL_RECIPES.find((r) => r.crystal === crystalId);

/** Encantamiento que da un cristal (undefined si no es un cristal de encantamiento). */
export const modOfCrystal = (crystalId: string): string | undefined => getCrystalRecipe(crystalId)?.mod;

/** Monedas que cuesta encantar un arma: crece con su tramo. */
export const enchantCost = (weaponId: string): number => 30 + 6 * (getWeapon(weaponId)?.tier ?? 1);

/** ¿Admite encantamiento? Las legendarias ya llevan su propio poder, y una maldita se purifica antes. */
export function enchantBlocker(weaponId: string): 'not_enchantable' | 'cursed' | null {
  if (!getWeapon(weaponId)) return 'not_enchantable';
  if (isCursedGear(weaponId)) return 'cursed';
  const fx = weaponFx(baseGearId(weaponId));
  return fx?.native && fx.mod.source === 'legend' ? 'not_enchantable' : null;
}

// ---------- Arrojadizas imbuidas ----------

/** Cristal que exige cada arrojadiza imbuida. */
const IMBUE_CRYSTAL: Record<string, string> = {
  shuriken_de_brasa: 'cri:llama',
  shuriken_de_trueno: 'cri:trueno',
  senbon_de_escarcha: 'cri:escarcha',
  kunai_de_viento: 'cri:vendaval',
  kunai_de_marca: 'cri:pliegue',
};

export interface ImbueRecipe {
  /** Arrojadiza que se obtiene. */
  result: string;
  /** Arrojadiza corriente que se gasta. */
  from: string;
  crystal: string;
}

export const IMBUE_BATCH = 5;
export const IMBUE_COINS = 12;

export const IMBUES: readonly ImbueRecipe[] = Object.values(THROWABLES)
  .filter((t) => t.from && IMBUE_CRYSTAL[t.id])
  .map((t) => ({ result: t.id, from: t.from as string, crystal: IMBUE_CRYSTAL[t.id] }));

export const getImbue = (resultId: string): ImbueRecipe | undefined => IMBUES.find((r) => r.result === resultId);

/** Comprobación de coherencia para las pruebas: todo encantamiento de cristal existe. */
export const crystalModsExist = (): boolean => CRYSTAL_RECIPES.every((r) => Object.hasOwn(MODS, r.mod));
