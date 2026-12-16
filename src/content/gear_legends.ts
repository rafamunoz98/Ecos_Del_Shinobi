import type { WeaponDef } from './weapons';

/*
 * Las siete hojas legendarias (Hito 9.2). Cada una pertenece a un tramo (3 a 9) y cuesta dos núcleos de jefe de esa zona, además de
 * materiales y monedas: se fabrican en la mesa de forja (ver crafting.ts). Pegan un 30 % más que lo corriente de su tramo y traen
 * un efecto propio mucho más fuerte que cualquier encantamiento (ver `leg_*` en enchants.ts). Como ya llevan su poder, no admiten
 * encantamientos. Nombres e historias originales.
 */
type W = Omit<WeaponDef, 'id'>;
const w = (id: string, def: W): [string, WeaponDef] => [id, { id, ...def }];

export const LEGEND_WEAPONS: Record<string, WeaponDef> = Object.fromEntries([
  w('colmillo_de_la_pira', { name: 'Colmillo de la Pira', kind: 'blade', bonus: 9, reach: 1, req: 6, tier: 3, look: ['#ffc48a', '#7a1a10'], description: 'Legendaria. La hoja que no pudo apagar ni la última pira del santuario. +9 de poder.' }),
  w('hoja_de_la_tormenta_muda', { name: 'Hoja de la Tormenta Muda', kind: 'blade', bonus: 13, reach: 1, req: 7, tier: 4, look: ['#fff2a0', '#3a3f8a'], description: 'Legendaria. Guarda un trueno que nunca llegó a sonar. +13 de poder.' }),
  w('filo_de_la_marea_negra', { name: 'Filo de la Marea Negra', kind: 'blade', bonus: 17, reach: 1, req: 8, tier: 5, look: ['#9ae8e0', '#0f2a34'], description: 'Legendaria. Corta como el agua profunda: lenta, fría y sin fondo. +17 de poder.' }),
  w('estoque_del_vacio_plegado', { name: 'Estoque del Vacío Plegado', kind: 'blade', bonus: 22, reach: 1, req: 9, tier: 6, look: ['#e4d6ff', '#3a2a7a'], description: 'Legendaria. Su punta atraviesa un pliegue del espacio y la herida cae dos veces. +22 de poder.' }),
  w('sierra_del_abismo', { name: 'Sierra del Abismo', kind: 'axe', bonus: 27, reach: 1, req: 10, tier: 7, look: ['#c8c0d8', '#1c1428'], description: 'Legendaria. Un hacha dentada que devora lo que corta y se lo devuelve a quien la empuña. +27 de poder.' }),
  w('gemelas_del_vendaval_sin_nombre', { name: 'Gemelas del Vendaval sin Nombre', kind: 'twin', bonus: 20, reach: 1, req: 11, tier: 8, look: ['#d8f8ec', '#3a7a6a'], description: 'Legendaria. Dos hojas con el viento de una cumbre que nadie nombra: doble golpe. +20 de poder por golpe.' }),
  w('guadana_de_la_piedra_hueca', { name: 'Guadaña de la Piedra Hueca', kind: 'axe', bonus: 39, reach: 1, req: 13, tier: 9, look: ['#e8d8a0', '#4a3a1c'], description: 'Legendaria. Una guadaña tallada en piedra hueca que suena a campana rota. +39 de poder.' }),
] as [string, WeaponDef][]);

export const LEGEND_IDS: readonly string[] = Object.keys(LEGEND_WEAPONS);
