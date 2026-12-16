import { CAMPAIGN_ARMORS, CAMPAIGN_WEAPONS, TIER_FIRST_FLOOR } from './gear_campaign';
import { LEGEND_WEAPONS } from './gear_legends';
import { ECOS } from './ecos';
import { makeGearId } from './enchants';
import { INGREDIENT_LIST } from './ingredients';

/*
 * Materiales y fabricación (Hito 8.3). Los enemigos de cada zona sueltan a veces un material común de su tramo y cada jefe deja su
 * núcleo. En una mesa de forja (la de la aldea o las del camino) se cambian por equipo de ese tramo: así, aunque no caiga en los
 * cofres, siempre se puede fabricar lo que toca. Las armas y vestimentas de los Ecos exigen además su esencia (la reliquia del Eco).
 * Los materiales viven en la mochila con id «mat:…» y no cuentan como objetos de uso.
 */

export const MATERIAL_PREFIX = 'mat:';
export const isMaterial = (id: string): boolean => id.startsWith(MATERIAL_PREFIX);

export interface MaterialDef {
  id: string;
  name: string;
  description: string;
  /** Tramo (1-9) al que pertenece. */
  tier: number;
  /** Los núcleos los suelta un jefe (uno por zona); el resto, los enemigos corrientes. */
  core: boolean;
  /** Colores del icono (claro, oscuro). */
  look: readonly [string, string];
  /** Valor de tienda por unidad (por defecto sale del tramo; ver content/bags.itemValue). */
  value?: number;
}

const mat = (tier: number, slug: string, name: string, core: boolean, look: readonly [string, string], description: string): MaterialDef => ({ id: MATERIAL_PREFIX + slug, name, description, tier, core, look });

export const MATERIALS: Record<string, MaterialDef> = Object.fromEntries(
  [
    mat(1, 'fibra_del_umbral', 'Fibra del Umbral', false, ['#c8d8a0', '#4a6a3a'], 'Hebras resistentes del bosque oscuro. Material común de las primeras zonas.'),
    mat(1, 'nucleo_de_sokan', 'Núcleo de Sōkan', true, ['#e8e0f8', '#6c4fa8'], 'El sello hueco de un predicador. Núcleo del Bosque del Umbral.'),
    mat(2, 'savia_endurecida', 'Savia endurecida', false, ['#e8c878', '#7a5a1c'], 'Resina fosilizada de las raíces hundidas.'),
    mat(2, 'nucleo_de_yugiri', 'Núcleo de Yūgiri', true, ['#f0e0ff', '#8a5aa8'], 'Un carrete de hilo que aún vibra. Núcleo de las Raíces Hundidas.'),
    mat(3, 'carbon_vivo', 'Carbón vivo', false, ['#ffb36a', '#7a2a10'], 'Brasa que no se apaga. Material común del Santuario de Ceniza.'),
    mat(3, 'nucleo_de_kagaribi', 'Núcleo de Kagaribi', true, ['#ffd08a', '#a8321a'], 'Lo último de una pira muda. Núcleo del Santuario de Ceniza.'),
    mat(4, 'mena_conductora', 'Mena conductora', false, ['#c0c6e0', '#4a5078'], 'Metal que guarda el trueno. Material común de las Canteras.'),
    mat(4, 'nucleo_de_raiko', 'Núcleo de Raikō', true, ['#fff2a0', '#4a508a'], 'Un tímpano que aún retumba. Núcleo de las Canteras del Trueno Mudo.'),
    mat(5, 'perla_negra', 'Perla negra', false, ['#6ad0c8', '#0f3a44'], 'Perla de la marea que no refleja el cielo.'),
    mat(5, 'nucleo_de_gyoko', 'Núcleo de Gyōkō', true, ['#9ae8e0', '#1f4a56'], 'Un colmillo de agua negra. Núcleo del Santuario de la Marea Negra.'),
    mat(6, 'cristal_astral', 'Cristal astral', false, ['#e4d6ff', '#5a4ab0'], 'Esquirla de una lente rota del Observatorio.'),
    mat(6, 'nucleo_de_hoshi', 'Núcleo de Hōshi', true, ['#fff2b8', '#6a4ab0'], 'Una lente que lo ve todo. Núcleo del Observatorio Roto.'),
    mat(7, 'bronce_mudo', 'Bronce mudo', false, ['#d8d4c4', '#3a3a46'], 'Bronce de campana que no suena.'),
    mat(7, 'nucleo_de_kukyo', 'Núcleo de Kūkyo', true, ['#e8e2d0', '#4a4a56'], 'El tañido que nunca sonó. Núcleo del Yermo de las Mil Campanas.'),
    mat(8, 'hielo_eterno', 'Hielo eterno', false, ['#f0faff', '#6f9ac0'], 'Hielo que nunca se derrite.'),
    mat(8, 'nucleo_de_kogarashi', 'Núcleo de Kogarashi', true, ['#cfeaff', '#4a7aa0'], 'Un vendaval congelado. Núcleo de la Cumbre Sorda.'),
    mat(9, 'bronce_de_campana', 'Bronce de campana', false, ['#ffe9a8', '#8a5a1c'], 'Bronce vivo de la campana mayor.'),
    mat(9, 'nucleo_de_okane', 'Núcleo de Ōkane', true, ['#ffd36a', '#7a5a1c'], 'Un fragmento del badajo mayor. Núcleo del Campanario Hueco.'),
  ].map((m) => [m.id, m]),
);

/** Ingredientes de alquimia (Hito 9.3): materiales sin tramo que viven en los huecos de materiales (ver ingredients.ts). */
Object.assign(MATERIALS, Object.fromEntries(INGREDIENT_LIST.map((i) => [i.id, i])));

/** Cristales de encantamiento (Hito 9.2): no caen de los enemigos; se tallan con materiales en el taller de la aldea (ver enchanting.ts). */
export const CRYSTAL_PREFIX = 'cri:';
const crystal = (slug: string, name: string, look: readonly [string, string], description: string): MaterialDef => ({ id: CRYSTAL_PREFIX + slug, name, description, tier: 0, core: false, look });
Object.assign(
  MATERIALS,
  Object.fromEntries(
    [
      crystal('llama', 'Cristal de llama', ['#ffb36a', '#a8321a'], 'Un cristal con una brasa dentro. Encanta un arma con fuego (quemadura).'),
      crystal('trueno', 'Cristal de trueno', ['#fff2a0', '#4a508a'], 'Un cristal que chispea. Encanta un arma con rayo (aturde y la descarga salta de enemigo en enemigo).'),
      crystal('marea', 'Cristal de marea', ['#6ad0c8', '#0f3a44'], 'Un cristal lleno de agua negra. Encanta un arma para ralentizar.'),
      crystal('escarcha', 'Cristal de escarcha', ['#f0faff', '#6f9ac0'], 'Un cristal de hielo eterno. Encanta un arma para ralentizar y congelar.'),
      crystal('vendaval', 'Cristal de vendaval', ['#bfffe8', '#4a7a6a'], 'Un cristal que silba. Encanta un arma para empujar y cegar con polvo.'),
      crystal('quebranto', 'Cristal de quebranto', ['#e8d8a0', '#6a4a22'], 'Un cristal agrietado por dentro. Encanta un arma para resquebrajar la defensa.'),
      crystal('pliegue', 'Cristal de pliegue', ['#e4d6ff', '#5a4ab0'], 'Un cristal que dobla la luz. Encanta un arma para que sus golpes se plieguen y caigan dos veces.'),
    ].map((m) => [m.id, m]),
  ),
);

export const getMaterial = (id: string): MaterialDef | undefined => (Object.hasOwn(MATERIALS, id) ? MATERIALS[id] : undefined);

/** Tramo (1-9) de un sector. */
export function tierOfFloor(floor: number): number {
  let t = 1;
  TIER_FIRST_FLOOR.forEach((f, i) => {
    if (floor >= f) t = i + 1;
  });
  return t;
}

export const commonMaterialOf = (tier: number): string => Object.values(MATERIALS).find((m) => m.tier === tier && !m.core)?.id ?? '';
export const coreMaterialOf = (tier: number): string => Object.values(MATERIALS).find((m) => m.tier === tier && m.core)?.id ?? '';

// ---------- Recetas ----------

export interface RecipeDef {
  id: string;
  /** Id del resultado, con el encantamiento si lo lleva («maza_del_musgo~colmillo»). */
  result: string;
  kind: 'weapon' | 'armor';
  tier: number;
  /** Materiales (id → cantidad) y monedas. */
  needs: Record<string, number>;
  coins: number;
  /** Reliquia (esencia de Eco, etc.) que hay que haber ganado. */
  relic?: string;
}

export const ECO_WEAPON: Record<string, string> = { mohoron: 'maza_del_musgo', alua: 'ala_de_alua', cenicorno: 'cuerno_de_cenicorno', tronante: 'colmillo_de_tronante', marejal: 'espina_de_marejal', lumbrel: 'rayo_de_lumbrel', sordal: 'badajo_de_sordal' };
export const ECO_ARMOR: Record<string, string> = { mohoron: 'caparazon_de_mohoron', alua: 'manto_de_alua', sordal: 'piel_de_sordal' };

/** Lo mejor de cada tramo (arma y armadura): esas piezas piden además un núcleo. */
const TOP_BONUS: readonly { weapon: number; armor: number }[] = [
  { weapon: 3, armor: 4 }, { weapon: 4, armor: 4 }, { weapon: 7, armor: 7 }, { weapon: 10, armor: 10 }, { weapon: 13, armor: 11 },
  { weapon: 17, armor: 15 }, { weapon: 21, armor: 17 }, { weapon: 25, armor: 21 }, { weapon: 30, armor: 25 },
];
const ECO_PIECES: Record<string, true> = Object.fromEntries([...Object.values(ECO_WEAPON), ...Object.values(ECO_ARMOR)].map((id) => [id, true]));

const recipeList: RecipeDef[] = [];

// Equipo de la campaña corriente: materiales comunes de su tramo, un núcleo si es de lo mejor del tramo y monedas.
for (const wp of Object.values(CAMPAIGN_WEAPONS)) {
  if (!wp.tier || ECO_PIECES[wp.id] || wp.id === 'badajo_hendido') continue;
  const top = wp.bonus >= TOP_BONUS[wp.tier - 1].weapon;
  recipeList.push({ id: `fab_${wp.id}`, result: wp.id, kind: 'weapon', tier: wp.tier, needs: needsFor(wp.tier, 3 + Math.ceil(wp.bonus / 6), top), coins: 8 + wp.tier * 9 + wp.bonus });
}
for (const ar of Object.values(CAMPAIGN_ARMORS)) {
  if (!ar.tier || ECO_PIECES[ar.id]) continue;
  const top = ar.bonus >= TOP_BONUS[ar.tier - 1].armor;
  recipeList.push({ id: `fab_${ar.id}`, result: ar.id, kind: 'armor', tier: ar.tier, needs: needsFor(ar.tier, 3 + Math.ceil(ar.bonus / 5), top), coins: 8 + ar.tier * 8 + ar.bonus });
}

/** Armas y vestimentas de los Ecos: su esencia, algo del núcleo del tramo y materiales comunes; vienen encantadas. */
const ECO_ENCHANT: Record<string, string> = { mohoron: 'colmillo', alua: 'eco_de_kiro', cenicorno: 'llama', tronante: 'trueno', marejal: 'marea', lumbrel: 'filo_fino', sordal: 'sed' };
const ECO_ARMOR_ENCHANT: Record<string, string> = { mohoron: 'espinas', alua: 'pluma', sordal: 'roca' };
for (const e of ECOS) {
  const wid = ECO_WEAPON[e.id];
  const tier = (CAMPAIGN_WEAPONS[wid]?.tier ?? 2) as number;
  recipeList.push({ id: `fab_${wid}`, result: makeGearId(wid, ECO_ENCHANT[e.id]), kind: 'weapon', tier, needs: { ...needsFor(tier, 5, true) }, coins: 30 + tier * 14, relic: e.relic });
  const aid = ECO_ARMOR[e.id];
  if (aid) recipeList.push({ id: `fab_${aid}`, result: makeGearId(aid, ECO_ARMOR_ENCHANT[e.id]), kind: 'armor', tier: CAMPAIGN_ARMORS[aid]?.tier ?? 3, needs: needsFor(CAMPAIGN_ARMORS[aid]?.tier ?? 3, 6, true), coins: 30 + (CAMPAIGN_ARMORS[aid]?.tier ?? 3) * 12, relic: e.relic });
}
// La maza del final: el badajo de Ōkane partido (exige su reliquia).
recipeList.push({ id: 'fab_badajo_hendido', result: 'badajo_hendido', kind: 'weapon', tier: 9, needs: { [coreMaterialOf(9)]: 2, [commonMaterialOf(9)]: 8 }, coins: 220, relic: 'badajo_mayor' });

// Las siete hojas legendarias: dos núcleos del jefe de su zona, muchos materiales comunes y bastante dinero.
for (const lw of Object.values(LEGEND_WEAPONS)) {
  const tier = lw.tier as number;
  recipeList.push({ id: `fab_${lw.id}`, result: lw.id, kind: 'weapon', tier, needs: { [coreMaterialOf(tier)]: 2, [commonMaterialOf(tier)]: 10 }, coins: 200 + tier * 60 });
}

export const RECIPES: readonly RecipeDef[] = recipeList;
export const getRecipe = (id: string): RecipeDef | undefined => RECIPES.find((r) => r.id === id);

/** Id sin encantamiento (para saber si ya se posee). */
export const recipeBase = (r: RecipeDef): string => r.result.split('~')[0];

function needsFor(tier: number, commons: number, withCore: boolean): Record<string, number> {
  const out: Record<string, number> = { [commonMaterialOf(tier)]: commons };
  if (withCore) out[coreMaterialOf(tier)] = 1;
  return out;
}

