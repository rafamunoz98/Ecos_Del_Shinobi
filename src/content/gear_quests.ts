import type { EquipmentDef } from './items';
import type { TrinketDef } from './trinkets';
import type { WeaponDef } from './weapons';

/*
 * Equipo único de los encargos (Hito 8.2): solo se consigue cumpliendo un encargo del tablón de Hotaru, nunca en cofres ni en
 * tiendas ni en la forja. Cada pieza es un escalón por encima del equipo corriente de su zona (por eso hay que ganársela).
 */

type W = Omit<WeaponDef, 'id'>;
const w = (id: string, def: W): [string, WeaponDef] => [id, { id, ...def }];
type A = Omit<EquipmentDef, 'id' | 'slot'>;
const a = (id: string, def: A): [string, EquipmentDef] => [id, { id, slot: 'armor', ...def }];

export const QUEST_WEAPONS: Record<string, WeaponDef> = Object.fromEntries([
  w('tanto_del_peregrino', { name: 'Tantō del peregrino', kind: 'blade', bonus: 3, reach: 1, req: 3, look: ['#e8e0c8', '#6a5a3a'], description: 'El tantō que un peregrino dejó en el tablón. Ligero y fiable. +3 de poder.' }),
  w('hoja_errante', { name: 'Hoja Errante', kind: 'blade', bonus: 6, reach: 1, req: 4, look: ['#ffe9b0', '#8a5a2a'], description: 'La katana de Hajime: nunca se queda mucho tiempo en la misma vaina. +6 de poder.' }),
  w('arco_de_nezu', { name: 'Arco de Nezu', kind: 'bow', bonus: 7, reach: 5, req: 5, look: ['#c8e0a0', '#3e5a30'], description: 'Arco de raíz trenzada del Cazador de Raíces: dispara hasta 5 casillas en línea. +7 de poder.' }),
  w('martillo_del_yunque', { name: 'Martillo del Yunque', kind: 'hammer', bonus: 13, reach: 1, req: 7, look: ['#c8cce0', '#33384e'], description: 'El martillo de Daigo: empuja una casilla y estrella contra la pared. +13 de poder.' }),
  w('hoja_de_ruri', { name: 'Hoja de Ruri', kind: 'blade', bonus: 15, reach: 1, req: 7, look: ['#b8f4ec', '#0f3a44'], description: 'Una hoja que no refleja nada: ni el cielo ni a quien la empuña. +15 de poder.' }),
  w('lanza_de_la_ventisca', { name: 'Lanza de la Ventisca', kind: 'spear', bonus: 26, reach: 3, req: 10, look: ['#f4fbff', '#5a7a9a'], description: 'Alcanza 3 casillas en línea y atraviesa; el aire se hiela a su paso. +26 de poder.' }),
  w('badajo_de_gen', { name: 'Badajo de Gen', kind: 'hammer', bonus: 28, reach: 1, req: 12, look: ['#ffe9a8', '#5a3a10'], description: 'El mazo con el que el último Custodio golpeaba la campana para recordar quién era. +28 de poder.' }),
] as [string, WeaponDef][]);

export const QUEST_ARMORS: Record<string, EquipmentDef> = Object.fromEntries([
  a('tunica_de_la_cantora', { name: 'Túnica de la Cantora', bonus: 7, armorClass: 'ligera', req: 4, look: ['#ffc48a', '#8a2a1a'], description: 'Armadura ligera: +7 de defensa. Exige Fuerza 4. Tejida con la ceniza de Shiori.' }),
  a('capa_sin_sombra', { name: 'Capa sin Sombra', bonus: 18, armorClass: 'ligera', req: 8, look: ['#cfd4e0', '#33384a'], description: 'Armadura ligera: +18 de defensa. Exige Fuerza 8. Quien la lleva proyecta menos sombra que el aire.' }),
  a('coraza_de_gen', { name: 'Coraza de Gen', bonus: 26, armorClass: 'media', req: 11, look: ['#f0d27a', '#5a3a10'], description: 'Armadura media: +26 de defensa. Exige Fuerza 11. La coraza del último Custodio.' }),
] as [string, EquipmentDef][]);

type T = Omit<TrinketDef, 'id' | 'questOnly'>;
const t = (id: string, def: T): TrinketDef => ({ id, questOnly: true, ...def });

export const QUEST_TRINKETS: TrinketDef[] = [
  t('colgante_del_cazador', { name: 'Colgante del Cazador', slot: 'pendant', description: '+1 de Fuerza y +2 casillas de visión.', good: { strength: 1, vision: 2 } }),
  t('anillo_del_relampago_domado', { name: 'Anillo del Relámpago Domado', slot: 'ring', description: '+2 de poder y recuperas 1 de kiro extra al regenerarlo.', good: { power: 2, kiroRegenBonus: 1 } }),
  t('colgante_del_tejedor', { name: 'Colgante del Tejedor', slot: 'pendant', description: '+5 de kiro máximo y +2 casillas de visión.', good: { maxKiro: 5, vision: 2 } }),
  t('anillo_del_ultimo_custodio', { name: 'Anillo del Último Custodio', slot: 'ring', description: '+4 de poder, +3 de defensa y +12 de vida máxima.', good: { power: 4, defense: 3, maxHp: 12 } }),
];
