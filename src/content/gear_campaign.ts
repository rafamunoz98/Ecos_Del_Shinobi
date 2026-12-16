import type { EquipmentDef } from './items';
import type { TrinketDef } from './trinkets';
import type { WeaponDef } from './weapons';

/*
 * Equipo de la campaña larga (Hito 8.3). Nueve tramos («tiers»), uno por zona: cada uno trae armas, vestimentas y joyas un escalón
 * por encima del anterior. Curva de referencia (bonificación del arma / de la vestimenta más alta del tramo):
 *   tramo    1    2    3    4    5    6    7    8    9
 *   arma     3    5    7   10   13   17   21   25   30
 *   armadura 4    4    7   10   11   15   17   21   25
 * La Fuerza exigida es (tramo + 2), o +3 para las armas pesadas (martillo, hacha, lanza larga): con un punto de Fuerza por jefe, al
 * llegar a una zona te falta uno para estrenar lo mejor de ella, que se compensa con la forja (−1 por nivel) o una joya.
 * Los ids de arma y vestimenta no se renombran jamás: viajan dentro de las partidas guardadas.
 */

/** Sector desde el que aparece cada tramo (coincide con el primer sector de cada zona; lo comprueba una prueba). */
export const TIER_FIRST_FLOOR: readonly number[] = [1, 7, 14, 21, 28, 36, 44, 52, 61];
/** Último sector en el que un tramo sigue saliendo en cofres (deja de salir cuando hay dos tramos mejores). */
export const tierFloorRange = (tier: number): { min: number; max: number } => ({
  min: TIER_FIRST_FLOOR[tier - 1],
  max: tier + 2 <= TIER_FIRST_FLOOR.length ? TIER_FIRST_FLOOR[tier + 1] - 1 : 999,
});

type W = Omit<WeaponDef, 'id'>;
const w = (id: string, def: W): [string, WeaponDef] => [id, { id, ...def }];

export const CAMPAIGN_WEAPONS: Record<string, WeaponDef> = Object.fromEntries([
  // ----- Tramo 2: Raíces Hundidas -----
  w('katana_de_raiz', { name: 'Katana de raíz', kind: 'blade', bonus: 4, reach: 1, req: 4, tier: 2, look: ['#c8e6a8', '#4a6a3a'], description: 'Una hoja curva tallada en madera viva y endurecida con savia. +4 de poder.' }),
  w('hacha_de_musgo', { name: 'Hacha de musgo', kind: 'axe', bonus: 4, reach: 1, req: 5, tier: 2, look: ['#b4cc98', '#3e5a30'], description: 'Hacha de filo cubierto de musgo que barre a los enemigos pegados a ti y a tu objetivo. +4 de poder.' }),
  w('arco_de_junco', { name: 'Arco de junco', kind: 'bow', bonus: 3, reach: 4, req: 4, tier: 2, look: ['#d8c890', '#7a5a30'], description: 'Arco ligero: dispara hasta 4 casillas en línea y alcanza al primero. +3 de poder.' }),
  w('gemelas_de_corteza', { name: 'Gemelas de corteza', kind: 'twin', bonus: 3, reach: 1, req: 4, tier: 2, look: ['#c9b08a', '#6a4a2a'], description: 'Dos hojas cortas: golpean dos veces seguidas. +3 de poder por golpe.' }),
  // ----- Tramo 3: Santuario de Ceniza -----
  w('espada_de_brasa', { name: 'Espada de brasa', kind: 'blade', bonus: 7, reach: 1, req: 5, tier: 3, look: ['#ffc48a', '#a8321a'], description: 'El acero sigue al rojo bajo la ceniza. +7 de poder.' }),
  w('martillo_de_forja', { name: 'Martillo de forja', kind: 'hammer', bonus: 6, reach: 1, req: 6, tier: 3, look: ['#d8a070', '#6a3a1c'], description: 'Pesado: cada golpe empuja al enemigo una casilla. +6 de poder.' }),
  w('lanza_de_pira', { name: 'Lanza de pira', kind: 'spear', bonus: 6, reach: 3, req: 6, tier: 3, look: ['#ffb36a', '#7a2a10'], description: 'Larga y atraviesa: alcanza 3 casillas en línea y a todos los que haya. +6 de poder.' }),
  w('kusarigama_de_ceniza', { name: 'Kusarigama de ceniza', kind: 'whip', bonus: 5, reach: 3, req: 5, tier: 3, look: ['#a89aa8', '#3a2e3a'], description: 'Cadena con hoz: alcanza 3 casillas en línea y golpea al primero. +5 de poder.' }),
  // ----- Tramo 4: Canteras del Trueno Mudo -----
  w('hoja_de_veta', { name: 'Hoja de veta', kind: 'blade', bonus: 10, reach: 1, req: 6, tier: 4, look: ['#d6dcf0', '#4a5078'], description: 'Forjada con el metal que conduce el trueno. +10 de poder.' }),
  w('martillo_de_veta', { name: 'Martillo de veta', kind: 'hammer', bonus: 9, reach: 1, req: 7, tier: 4, look: ['#b0b8d0', '#3a4060'], description: 'Cada golpe empuja al enemigo una casilla; contra una pared, se estrella. +9 de poder.' }),
  w('gemelas_de_chispa', { name: 'Gemelas de chispa', kind: 'twin', bonus: 8, reach: 1, req: 6, tier: 4, look: ['#fff2a0', '#4a508a'], description: 'Dos hojas que saltan chispas: doble golpe. +8 de poder por golpe.' }),
  w('arco_de_rayo', { name: 'Arco de rayo', kind: 'bow', bonus: 7, reach: 5, req: 6, tier: 4, look: ['#ffe46a', '#4a508a'], description: 'Dispara hasta 5 casillas en línea. +7 de poder.' }),
  // ----- Tramo 5: Santuario de la Marea Negra -----
  w('hoja_de_marea', { name: 'Hoja de marea', kind: 'blade', bonus: 13, reach: 1, req: 7, tier: 5, look: ['#9ae8e0', '#1f4a56'], description: 'Una hoja que parece agua quieta y corta como ella. +13 de poder.' }),
  w('hacha_de_coral', { name: 'Hacha de coral', kind: 'axe', bonus: 12, reach: 1, req: 8, tier: 5, look: ['#ffb0a0', '#7a3a3a'], description: 'Barre en arco a los enemigos pegados a ti y a tu objetivo. +12 de poder.' }),
  w('arpon_de_la_marea', { name: 'Arpón de la marea', kind: 'spear', bonus: 12, reach: 3, req: 8, tier: 5, look: ['#a0d8e8', '#1f4a66'], description: 'Alcanza 3 casillas en línea y atraviesa. +12 de poder.' }),
  w('latigo_de_anguila', { name: 'Látigo de anguila', kind: 'whip', bonus: 9, reach: 4, req: 7, tier: 5, look: ['#6ad0c8', '#0f3a44'], description: 'Alcanza 4 casillas en línea. +9 de poder.' }),
  // ----- Tramo 6: Observatorio Roto -----
  w('espada_astral', { name: 'Espada astral', kind: 'blade', bonus: 17, reach: 1, req: 8, tier: 6, look: ['#e4d6ff', '#5a4ab0'], description: 'Un filo que reproduce la luz de una estrella lejana. +17 de poder.' }),
  w('martillo_de_cometa', { name: 'Martillo de cometa', kind: 'hammer', bonus: 15, reach: 1, req: 9, tier: 6, look: ['#d0c0ff', '#3a2a7a'], description: 'Cada golpe empuja al enemigo una casilla. +15 de poder.' }),
  w('arco_estelar', { name: 'Arco estelar', kind: 'bow', bonus: 13, reach: 6, req: 8, tier: 6, look: ['#fff2b8', '#5a4ab0'], description: 'Dispara hasta 6 casillas en línea. +13 de poder.' }),
  w('gemelas_de_lente', { name: 'Gemelas de lente', kind: 'twin', bonus: 14, reach: 1, req: 8, tier: 6, look: ['#cfd8ff', '#3a3a8a'], description: 'Doble golpe con filo de cristal tallado. +14 de poder por golpe.' }),
  // ----- Tramo 7: Yermo de las Mil Campanas -----
  w('hoja_del_silencio', { name: 'Hoja del Silencio', kind: 'blade', bonus: 21, reach: 1, req: 9, tier: 7, look: ['#d8d4c4', '#3a3a46'], description: 'No suena al cortar. +21 de poder.' }),
  w('hacha_del_yermo', { name: 'Hacha del yermo', kind: 'axe', bonus: 19, reach: 1, req: 10, tier: 7, look: ['#c8c0b0', '#4a4438'], description: 'Barre en arco a los enemigos pegados a ti y a tu objetivo. +19 de poder.' }),
  w('latigo_de_cadena_muda', { name: 'Látigo de cadena muda', kind: 'whip', bonus: 15, reach: 4, req: 9, tier: 7, look: ['#c0bcb0', '#2a2a34'], description: 'Una cadena que no tintinea. Alcanza 4 casillas en línea. +15 de poder.' }),
  w('gemelas_del_silencio', { name: 'Gemelas del Silencio', kind: 'twin', bonus: 18, reach: 1, req: 9, tier: 7, look: ['#e8e2d0', '#2a2a34'], description: 'Dos hojas que no hacen ruido: doble golpe. +18 de poder por golpe.' }),
  // ----- Tramo 8: Cumbre Sorda -----
  w('espada_de_escarcha', { name: 'Espada de escarcha', kind: 'blade', bonus: 25, reach: 1, req: 10, tier: 8, look: ['#f0faff', '#6f9ac0'], description: 'Hielo que nunca se derrite, afilado por el viento. +25 de poder.' }),
  w('lanza_de_ventisca', { name: 'Lanza de ventisca', kind: 'spear', bonus: 22, reach: 3, req: 11, tier: 8, look: ['#d8f0ff', '#4a7aa0'], description: 'Alcanza 3 casillas en línea y atraviesa. +22 de poder.' }),
  w('arco_de_ventisca', { name: 'Arco de ventisca', kind: 'bow', bonus: 18, reach: 6, req: 10, tier: 8, look: ['#e6f6ff', '#5a8ab0'], description: 'Dispara hasta 6 casillas en línea. +18 de poder.' }),
  w('martillo_de_hielo_eterno', { name: 'Martillo de hielo eterno', kind: 'hammer', bonus: 23, reach: 1, req: 11, tier: 8, look: ['#cfeaff', '#4a7aa0'], description: 'Cada golpe empuja al enemigo una casilla. +23 de poder.' }),
  // ----- Tramo 9: Campanario Hueco -----
  w('hoja_de_la_campana', { name: 'Hoja de la campana', kind: 'blade', bonus: 30, reach: 1, req: 11, tier: 9, look: ['#ffe9a8', '#8a5a1c'], description: 'Bronce de campana vuelto filo: canta al cortar. +30 de poder.' }),
  w('guadana_del_badajo', { name: 'Guadaña del badajo', kind: 'axe', bonus: 28, reach: 1, req: 12, tier: 9, look: ['#f0d27a', '#6a4a1c'], description: 'Barre en arco a los enemigos pegados a ti y a tu objetivo. +28 de poder.' }),
  w('gemelas_de_la_campana', { name: 'Gemelas de la campana', kind: 'twin', bonus: 24, reach: 1, req: 11, tier: 9, look: ['#ffd36a', '#7a5a1c'], description: 'Doble golpe con bronce afilado. +24 de poder por golpe.' }),
  w('badajo_hendido', { name: 'Badajo hendido', kind: 'hammer', bonus: 30, reach: 1, req: 12, tier: 9, look: ['#f0d27a', '#5a3a12'], description: 'El badajo partido de una campana mayor, convertido en maza. +30 de poder.' }),
  // ----- Armas de Eco (solo se fabrican con una esencia: ver crafting.ts) -----
  w('maza_del_musgo', { name: 'Maza del musgo', kind: 'hammer', bonus: 7, reach: 1, req: 5, tier: 2, look: ['#a8e070', '#2a3c1c'], description: 'Hecha con el caparazón de Mohorón. +7 de poder y empuja al enemigo.' }),
  w('ala_de_alua', { name: 'Ala de Alúa', kind: 'bow', bonus: 9, reach: 6, req: 6, tier: 3, look: ['#bfffe8', '#4a7a6a'], description: 'Un arco tejido con plumas del Viento Hueco. Dispara hasta 6 casillas. +9 de poder.' }),
  w('cuerno_de_cenicorno', { name: 'Cuerno de Cenicorno', kind: 'spear', bonus: 11, reach: 3, req: 7, tier: 4, look: ['#ffb347', '#4a1408'], description: 'Un cuerno ardiente convertido en lanza larga. +11 de poder.' }),
  w('colmillo_de_tronante', { name: 'Colmillo de Tronante', kind: 'twin', bonus: 12, reach: 1, req: 7, tier: 5, look: ['#fff06a', '#3a42a0'], description: 'Dos colmillos de trueno: doble golpe. +12 de poder por golpe.' }),
  w('espina_de_marejal', { name: 'Espina de Marejal', kind: 'whip', bonus: 14, reach: 5, req: 8, tier: 6, look: ['#4fe0d0', '#0f3a44'], description: 'Una espina de la marea negra: alcanza 5 casillas en línea. +14 de poder.' }),
  w('rayo_de_lumbrel', { name: 'Rayo de Lumbrel', kind: 'blade', bonus: 23, reach: 1, req: 9, tier: 7, look: ['#fff2b8', '#5a4ab0'], description: 'Un filo de luz del cenit. +23 de poder.' }),
  w('badajo_de_sordal', { name: 'Badajo de Sordal', kind: 'hammer', bonus: 27, reach: 1, req: 10, tier: 8, look: ['#e8e2d0', '#1c1c28'], description: 'El silencio hecho maza: empuja al enemigo una casilla. +27 de poder.' }),
] as [string, WeaponDef][]);

/*
 * Daño base parejo (Hito 9.2): dentro de un tramo, todas las armas de golpe corriente (hoja, hacha, martillo, lanza) traen la misma
 * bonificación; las de alcance largo (arco, látigo) un poco menos y las gemelas la mitad más o menos por golpe (golpean dos veces).
 * Las armas de los Ecos, fabricadas con una esencia, valen un 12 % más. Lo que las distingue es el tipo de arma y su efecto
 * (ver NATIVE_FX en enchants.ts), y lo que las hace crecer es la forja (un % de su bonificación por nivel).
 */
export const TIER_WEAPON_BONUS: readonly number[] = [3, 5, 7, 10, 13, 17, 21, 25, 30];
const KIND_FACTOR: Record<string, number> = { blade: 1, axe: 1, hammer: 1, spear: 1, whip: 0.85, bow: 0.85, twin: 0.6 };
const ECO_WEAPON_IDS: ReadonlySet<string> = new Set(['maza_del_musgo', 'ala_de_alua', 'cuerno_de_cenicorno', 'colmillo_de_tronante', 'espina_de_marejal', 'rayo_de_lumbrel', 'badajo_de_sordal', 'badajo_hendido']);
for (const wp of Object.values(CAMPAIGN_WEAPONS)) {
  if (!wp.tier) continue;
  const bonus = Math.max(1, Math.round(TIER_WEAPON_BONUS[wp.tier - 1] * (KIND_FACTOR[wp.kind] ?? 1) * (ECO_WEAPON_IDS.has(wp.id) ? 1.12 : 1)));
  wp.bonus = bonus;
  wp.description = wp.description.replace(/\+\d+ de poder/, `+${bonus} de poder`);
}

type A = Omit<EquipmentDef, 'id' | 'slot'>;
const a = (id: string, def: A): [string, EquipmentDef] => [id, { id, slot: 'armor', ...def }];

export const CAMPAIGN_ARMORS: Record<string, EquipmentDef> = Object.fromEntries([
  a('peto_de_corteza', { name: 'Peto de corteza', bonus: 3, armorClass: 'ligera', req: 3, tier: 2, look: ['#b89a6a', '#5a3e22'], description: 'Armadura ligera: +3 de defensa. Exige Fuerza 3.' }),
  a('armadura_de_raiz', { name: 'Armadura de raíz', bonus: 4, armorClass: 'media', req: 5, tier: 2, look: ['#a0c080', '#3e5a30'], description: 'Armadura media: +4 de defensa. Exige Fuerza 5.' }),
  a('traje_de_ceniza', { name: 'Traje de ceniza', bonus: 5, armorClass: 'ligera', req: 4, tier: 3, look: ['#a89aa8', '#3a2e3a'], description: 'Armadura ligera: +5 de defensa. Exige Fuerza 4.' }),
  a('coraza_de_brasa', { name: 'Coraza de brasa', bonus: 7, armorClass: 'pesada', req: 7, tier: 3, look: ['#e0693a', '#4a1408'], description: 'Armadura pesada: +7 de defensa. Exige Fuerza 7.' }),
  a('cota_de_veta', { name: 'Cota de veta', bonus: 8, armorClass: 'media', req: 6, tier: 4, look: ['#c0c6e0', '#4a5078'], description: 'Armadura media: +8 de defensa. Exige Fuerza 6.' }),
  a('peto_de_hierro_negro', { name: 'Peto de hierro negro', bonus: 10, armorClass: 'pesada', req: 8, tier: 4, look: ['#6a6e84', '#1c1e2a'], description: 'Armadura pesada: +10 de defensa. Exige Fuerza 8.' }),
  a('piel_de_anguila', { name: 'Piel de anguila', bonus: 9, armorClass: 'ligera', req: 5, tier: 5, look: ['#4a8a96', '#0e1c22'], description: 'Armadura ligera: +9 de defensa. Exige Fuerza 5.' }),
  a('armadura_de_coral', { name: 'Armadura de coral', bonus: 11, armorClass: 'media', req: 7, tier: 5, look: ['#ffb0a0', '#7a3a3a'], description: 'Armadura media: +11 de defensa. Exige Fuerza 7.' }),
  a('manto_astral', { name: 'Manto astral', bonus: 12, armorClass: 'ligera', req: 6, tier: 6, look: ['#d8c8ff', '#3a2a7a'], description: 'Armadura ligera: +12 de defensa. Exige Fuerza 6.' }),
  a('coraza_de_cometa', { name: 'Coraza de cometa', bonus: 15, armorClass: 'pesada', req: 10, tier: 6, look: ['#b8a8f0', '#2a1c5a'], description: 'Armadura pesada: +15 de defensa. Exige Fuerza 10.' }),
  a('mortaja_del_yermo', { name: 'Mortaja del yermo', bonus: 14, armorClass: 'ligera', req: 7, tier: 7, look: ['#d8d4c4', '#4a4a56'], description: 'Armadura ligera: +14 de defensa. Exige Fuerza 7.' }),
  a('armadura_muda', { name: 'Armadura muda', bonus: 17, armorClass: 'media', req: 9, tier: 7, look: ['#a8a8b8', '#1c1c28'], description: 'Armadura media: +17 de defensa. Exige Fuerza 9.' }),
  a('abrigo_de_escarcha', { name: 'Abrigo de escarcha', bonus: 17, armorClass: 'ligera', req: 8, tier: 8, look: ['#e6f6ff', '#6f9ac0'], description: 'Armadura ligera: +17 de defensa. Exige Fuerza 8.' }),
  a('coraza_de_hielo_eterno', { name: 'Coraza de hielo eterno', bonus: 21, armorClass: 'pesada', req: 12, tier: 8, look: ['#cfeaff', '#4a7aa0'], description: 'Armadura pesada: +21 de defensa. Exige Fuerza 12.' }),
  a('manto_del_custodio', { name: 'Manto del custodio', bonus: 20, armorClass: 'ligera', req: 9, tier: 9, look: ['#ffe9a8', '#6a4a1c'], description: 'Armadura ligera: +20 de defensa. Exige Fuerza 9.' }),
  a('vestidura_del_campanario', { name: 'Vestidura del campanario', bonus: 22, armorClass: 'media', req: 11, tier: 9, look: ['#f0d27a', '#7a5a1c'], description: 'Armadura media: +22 de defensa. Exige Fuerza 11.' }),
  a('armadura_del_badajo', { name: 'Armadura del badajo', bonus: 25, armorClass: 'pesada', req: 13, tier: 9, look: ['#e0b858', '#4a3010'], description: 'Armadura pesada: +25 de defensa. Exige Fuerza 13.' }),
  // Fabricadas con una esencia de Eco.
  a('manto_de_alua', { name: 'Manto de Alúa', bonus: 8, armorClass: 'ligera', req: 5, tier: 3, look: ['#bfffe8', '#4a7a6a'], description: 'Armadura ligera: +8 de defensa. Exige Fuerza 5. Tejido con el viento hueco.' }),
  a('caparazon_de_mohoron', { name: 'Caparazón de Mohorón', bonus: 9, armorClass: 'pesada', req: 6, tier: 3, look: ['#9ac070', '#2a3c1c'], description: 'Armadura pesada: +9 de defensa. Exige Fuerza 6. El caparazón de un Eco manso.' }),
  a('piel_de_sordal', { name: 'Piel de Sordal', bonus: 23, armorClass: 'pesada', req: 11, tier: 8, look: ['#8a8a9a', '#0e0e16'], description: 'Armadura pesada: +23 de defensa. Exige Fuerza 11. Absorbe el ruido de los golpes.' }),
] as [string, EquipmentDef][]);

type T = Omit<TrinketDef, 'id'>;
const t = (id: string, def: T): [string, TrinketDef] => [id, { id, ...def }];

/** Joyas de la campaña: las buenas y unas pocas malditas (con una parte mala que se pierde al purificarlas). */
export const CAMPAIGN_TRINKETS: TrinketDef[] = (
  [
    t('anillo_de_corteza', { name: 'Anillo de Corteza', slot: 'ring', tier: 2, description: '+8 de vida máxima.', good: { maxHp: 8 } }),
    t('colgante_de_musgo', { name: 'Colgante de Musgo', slot: 'pendant', tier: 2, description: '+1 de Fuerza y +3 de vida máxima.', good: { strength: 1, maxHp: 3 } }),
    t('anillo_de_ceniza', { name: 'Anillo de Ceniza', slot: 'ring', tier: 3, description: '+2 de poder.', good: { power: 2 } }),
    t('colgante_de_brasa', { name: 'Colgante de Brasa', slot: 'pendant', tier: 3, description: '+6 de kiro máximo.', good: { maxKiro: 6 } }),
    t('anillo_de_veta', { name: 'Anillo de Veta', slot: 'ring', tier: 4, description: '+2 de defensa.', good: { defense: 2 } }),
    t('colgante_de_rayo', { name: 'Colgante de Rayo', slot: 'pendant', tier: 4, description: 'Recuperas 2 de kiro extra cuando el kiro se regenera con el tiempo.', good: { kiroRegenBonus: 2 } }),
    t('anillo_de_marea', { name: 'Anillo de Marea', slot: 'ring', tier: 5, description: 'Recuperas 1 de vida cada 4 rondas.', good: { regenEvery: 4 } }),
    t('colgante_de_la_anguila', { name: 'Colgante de la Anguila', slot: 'pendant', tier: 5, description: '+14 de vida máxima.', good: { maxHp: 14 } }),
    t('anillo_astral', { name: 'Anillo Astral', slot: 'ring', tier: 6, description: '+3 de poder y +4 de kiro máximo.', good: { power: 3, maxKiro: 4 } }),
    t('colgante_del_cenit', { name: 'Colgante del Cenit', slot: 'pendant', tier: 6, description: '+2 casillas de visión y +1 de poder.', good: { vision: 2, power: 1 } }),
    t('anillo_mudo', { name: 'Anillo Mudo', slot: 'ring', tier: 7, description: '+3 de defensa.', good: { defense: 3 } }),
    t('colgante_del_silencio', { name: 'Colgante del Silencio', slot: 'pendant', tier: 7, description: '+2 de Fuerza.', good: { strength: 2 } }),
    t('anillo_de_escarcha', { name: 'Anillo de Escarcha', slot: 'ring', tier: 8, description: '+20 de vida máxima y +1 de defensa.', good: { maxHp: 20, defense: 1 } }),
    t('colgante_de_ventisca', { name: 'Colgante de Ventisca', slot: 'pendant', tier: 8, description: 'Los golpes de quien te vence por afinidad pegan menos y +2 de defensa.', good: { weakCover: true, defense: 2 } }),
    t('anillo_del_badajo', { name: 'Anillo del Badajo', slot: 'ring', tier: 9, description: '+5 de poder y +2 de defensa.', good: { power: 5, defense: 2 } }),
    t('colgante_del_custodio', { name: 'Colgante del Custodio', slot: 'pendant', tier: 9, description: '+3 de Fuerza, +10 de kiro máximo.', good: { strength: 3, maxKiro: 10 } }),
    // Malditas: potentes, con un precio.
    t('anillo_de_la_pira', { name: 'Anillo de la Pira', slot: 'ring', tier: 3, description: 'Maldito: +4 de poder, pero pierdes 1 de vida cada 5 rondas (sin llegar a matarte).', good: { power: 4 }, curse: { drainEvery: 5 } }),
    t('anillo_del_trueno_sordo', { name: 'Anillo del Trueno Sordo', slot: 'ring', tier: 4, description: 'Maldito: +3 de defensa, pero −6 de kiro máximo.', good: { defense: 3 }, curse: { maxKiro: -6 } }),
    t('colgante_de_la_marea_negra', { name: 'Colgante de la Marea Negra', slot: 'pendant', tier: 5, description: 'Maldito: +16 de vida máxima, pero cada golpe que recibes duele 2 más.', good: { maxHp: 16 }, curse: { damageTaken: 2 } }),
    t('colgante_del_ojo_abierto', { name: 'Colgante del Ojo Abierto', slot: 'pendant', tier: 6, description: 'Maldito: +3 de poder y +2 de visión, pero −2 de Fuerza.', good: { power: 3, vision: 2 }, curse: { strength: -2 } }),
    t('anillo_del_yermo', { name: 'Anillo del Yermo', slot: 'ring', tier: 7, description: 'Maldito: +6 de poder, pero pierdes 1 de vida cada 4 rondas (sin llegar a matarte).', good: { power: 6 }, curse: { drainEvery: 4 } }),
    t('colgante_de_la_cumbre', { name: 'Colgante de la Cumbre', slot: 'pendant', tier: 8, description: 'Maldito: +6 de defensa, pero −10 de kiro máximo.', good: { defense: 6 }, curse: { maxKiro: -10 } }),
    t('anillo_del_badajo_roto', { name: 'Anillo del Badajo Roto', slot: 'ring', tier: 9, description: 'Maldito: +9 de poder, pero cada golpe que recibes duele 3 más.', good: { power: 9 }, curse: { damageTaken: 3 } }),
  ] as [string, TrinketDef][]
).map(([, d]) => d);
