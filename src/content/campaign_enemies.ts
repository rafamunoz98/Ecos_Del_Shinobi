import type { EnemyDef, SkillDef } from './enemies';

/*
 * Enemigos de la campaña larga (Hito 8.1): una remesa por zona, del Santuario de Ceniza al Campanario Hueco.
 * Son shinobi del Círculo y de las casas que cayeron con él, y monstruos que el Pulso ha deformado en cada paisaje.
 * Todos escalan con la profundidad desde el sector en el que aparecen (`scaleFrom = minFloor`), así que las cifras de aquí
 * son las del primer sector de su zona. Los más débiles de las zonas iniciales dejan de salir cuando la campaña los supera
 * (`maxFloor`) para que cada zona se sienta distinta.
 */

const E = (d: EnemyDef): EnemyDef => ({ scaleFrom: d.minFloor, ...d });

const shot = (id: string, name: string, range: number, power: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'shot', range }, power, delay: 0, cooldown, minDist: 2, ...extra });
const burst = (id: string, name: string, radius: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'burst', radius }, power, delay, cooldown, ...extra });
const zone = (id: string, name: string, radius: number, range: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'zone', radius, range }, power, delay, cooldown, ...extra });
const cross = (id: string, name: string, length: number, range: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'cross', length, range }, power, delay, cooldown, ...extra });
const beam = (id: string, name: string, length: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'beam', length }, power, delay, cooldown, ...extra });
const dash = (id: string, name: string, range: number, cooldown: number, flavor: string): SkillDef => ({ id, name, shape: { kind: 'dash', range }, power: 0, delay: 0, cooldown, minDist: 3, flavor });
const summon = (id: string, name: string, enemy: string, count: number, cooldown: number): SkillDef => ({ id, name, shape: { kind: 'summon', enemy, count }, power: 0, delay: 0, cooldown, minDist: 2 });

export const CAMPAIGN_ENEMIES: Record<string, EnemyDef> = {
  // ---------- Santuario de Ceniza (sectores 14-19) ----------
  danzante_de_ceniza: E({
    id: 'danzante_de_ceniza', name: 'Danzante de Ceniza', affinity: 'ascua', family: 'shinobi', maxHp: 38, power: 12, defense: 2, aggroRange: 10, xp: 14, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 14, weight: 3,
    skills: [beam('estela_de_brasa', 'Estela de Brasa', 5, 13, 1, 4, { inflict: { status: 'quemadura', turns: 3 }, fire: true }), dash('paso_de_humo', 'Paso de Humo', 5, 5, 'se deshace en humo y reaparece a tu lado')],
  }),
  soldado_de_la_pira: E({
    id: 'soldado_de_la_pira', name: 'Soldado de la Pira', affinity: 'ascua', family: 'shinobi', maxHp: 52, power: 13, defense: 3, aggroRange: 9, xp: 16, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 14, weight: 3,
    skills: [burst('golpe_de_antorcha', 'Golpe de Antorcha', 1, 16, 1, 3, { fire: true })],
  }),
  salamandra_de_brasa: E({ id: 'salamandra_de_brasa', name: 'Salamandra de Brasa', affinity: 'ascua', family: 'monster', maxHp: 30, power: 11, defense: 1, aggroRange: 11, xp: 12, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 14, weight: 3 }),
  polilla_de_humo: E({
    id: 'polilla_de_humo', name: 'Polilla de Humo', affinity: 'vendaval', family: 'monster', maxHp: 24, power: 9, defense: 0, aggroRange: 9, xp: 14, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 14, weight: 2, range: 5, keepAway: 3,
    skills: [zone('nube_de_hollin', 'Nube de Hollín', 1, 5, 9, 2, 4, { inflict: { status: 'ceguera', turns: 6 } })],
  }),

  // ---------- Canteras del Trueno Mudo (sectores 21-26) ----------
  minero_sordo: E({
    id: 'minero_sordo', name: 'Minero Sordo', affinity: 'piedra', family: 'shinobi', maxHp: 70, power: 16, defense: 4, aggroRange: 9, xp: 18, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 21, weight: 3,
    skills: [burst('martillazo', 'Martillazo', 2, 18, 2, 4, { pushPlayer: 2 })],
  }),
  chispero: E({
    id: 'chispero', name: 'Chispero', affinity: 'rayo', family: 'shinobi', maxHp: 44, power: 15, defense: 1, aggroRange: 10, xp: 18, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 21, weight: 3, range: 6, keepAway: 3,
    skills: [cross('chispa_en_cruz', 'Chispa en Cruz', 4, 6, 15, 2, 4), shot('cable_vivo', 'Cable Vivo', 6, 12, 3, { inflict: { status: 'aturdido', turns: 1 } })],
  }),
  golem_de_veta: E({ id: 'golem_de_veta', name: 'Golem de Veta', affinity: 'piedra', family: 'monster', maxHp: 100, power: 18, defense: 6, aggroRange: 7, xp: 22, behavior: 'melee', actionsPerTurn: 1, actEvery: 2, minFloor: 21, weight: 2 }),
  lagarto_de_chispa: E({
    id: 'lagarto_de_chispa', name: 'Lagarto de Chispa', affinity: 'rayo', family: 'monster', maxHp: 46, power: 15, defense: 2, aggroRange: 11, xp: 16, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 21, weight: 3,
    skills: [burst('latigazo_electrico', 'Latigazo Eléctrico', 1, 15, 1, 4)],
  }),

  // ---------- Santuario de la Marea Negra (sectores 28-34) ----------
  pescador_del_abismo: E({
    id: 'pescador_del_abismo', name: 'Pescador del Abismo', affinity: 'marea', family: 'shinobi', maxHp: 62, power: 18, defense: 2, aggroRange: 10, xp: 22, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 28, weight: 3, range: 6, keepAway: 3,
    skills: [shot('red_lastrada', 'Red Lastrada', 6, 10, 4, { inflict: { status: 'atado', turns: 2 } }), zone('marea_ligadora_mayor', 'Marea Ligadora', 1, 6, 16, 2, 5, { inflict: { status: 'ralentizado', turns: 4 } })],
  }),
  guardia_de_compuerta: E({
    id: 'guardia_de_compuerta', name: 'Guardia de Compuerta', affinity: 'marea', family: 'shinobi', maxHp: 100, power: 21, defense: 7, aggroRange: 8, xp: 26, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 28, weight: 2,
    skills: [burst('golpe_de_esclusa', 'Golpe de Esclusa', 2, 22, 2, 4, { pushPlayer: 3 })],
  }),
  anguila_negra: E({
    id: 'anguila_negra', name: 'Anguila Negra', affinity: 'marea', family: 'monster', maxHp: 66, power: 20, defense: 2, aggroRange: 12, xp: 22, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 28, weight: 3,
    skills: [dash('zambullida', 'Zambullida', 6, 5, 'se hunde en la sombra y emerge a tu lado')],
  }),
  medusa_de_tinta: E({
    id: 'medusa_de_tinta', name: 'Medusa de Tinta', affinity: 'marea', family: 'monster', maxHp: 56, power: 17, defense: 1, aggroRange: 9, xp: 22, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 28, weight: 2, range: 5, keepAway: 3,
    skills: [zone('nube_de_tinta', 'Nube de Tinta', 2, 5, 16, 2, 4, { inflict: { status: 'veneno', turns: 5 } })],
  }),

  // ---------- Observatorio Roto (sectores 36-42) ----------
  astrologo_roto: E({
    id: 'astrologo_roto', name: 'Astrólogo Roto', affinity: 'vendaval', family: 'shinobi', maxHp: 80, power: 22, defense: 3, aggroRange: 10, xp: 28, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 36, weight: 3, range: 6, keepAway: 3,
    skills: [summon('invocar_centellas', 'Centellas Astrales', 'centella_astral', 2, 12), zone('conjuncion', 'Conjunción', 1, 6, 22, 2, 3)],
  }),
  vigia_del_cenit: E({
    id: 'vigia_del_cenit', name: 'Vigía del Cenit', affinity: 'rayo', family: 'shinobi', maxHp: 76, power: 24, defense: 3, aggroRange: 12, xp: 28, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 36, weight: 3, range: 7, keepAway: 4,
    skills: [beam('rayo_del_cenit', 'Rayo del Cenit', 8, 25, 1, 4), shot('saeta_de_luz', 'Saeta de Luz', 7, 18, 3, { inflict: { status: 'ceguera', turns: 4 } })],
  }),
  estrella_caida: E({
    id: 'estrella_caida', name: 'Estrella Caída', affinity: 'piedra', family: 'monster', maxHp: 120, power: 25, defense: 8, aggroRange: 8, xp: 32, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 36, weight: 2,
    skills: [burst('impacto_estelar', 'Impacto Estelar', 2, 28, 2, 4, { fire: true })],
  }),
  lente_viviente: E({
    id: 'lente_viviente', name: 'Lente Viviente', affinity: 'rayo', family: 'monster', maxHp: 70, power: 22, defense: 2, aggroRange: 11, xp: 26, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 36, weight: 2, range: 6, keepAway: 3,
    skills: [beam('mirada_fija', 'Mirada Fija', 7, 24, 1, 3, { inflict: { status: 'vulnerable', turns: 4 } })],
  }),

  // ---------- Yermo de las Mil Campanas (sectores 44-50) ----------
  peregrino_hueco: E({
    id: 'peregrino_hueco', name: 'Peregrino Hueco', affinity: 'rayo', family: 'shinobi', maxHp: 110, power: 27, defense: 6, aggroRange: 10, xp: 34, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 44, weight: 3,
    skills: [zone('toque_de_silencio', 'Toque de Silencio', 1, 5, 24, 2, 4, { drainKiro: 8 })],
  }),
  tanedor_sin_nombre: E({
    id: 'tanedor_sin_nombre', name: 'Tañedor sin Nombre', affinity: 'piedra', family: 'shinobi', maxHp: 130, power: 28, defense: 8, aggroRange: 9, xp: 38, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 44, weight: 2,
    skills: [summon('llamar_ecos', 'Ecos de Campana', 'eco_hondo', 2, 14), cross('tañido_en_cruz', 'Tañido en Cruz', 5, 6, 28, 2, 4)],
  }),
  sabueso_del_vacio: E({
    id: 'sabueso_del_vacio', name: 'Sabueso del Vacío', affinity: 'vendaval', family: 'monster', maxHp: 90, power: 28, defense: 4, aggroRange: 13, xp: 32, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 44, weight: 3,
    skills: [dash('mordida_a_traves', 'Mordida a Través', 6, 5, 'cruza el vacío de un salto y aparece a tu lado')],
  }),
  espectro_de_campana: E({
    id: 'espectro_de_campana', name: 'Espectro de Campana', affinity: 'rayo', family: 'echo', maxHp: 80, power: 26, defense: 3, aggroRange: 10, xp: 30, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 44, weight: 2, range: 6, keepAway: 3,
    skills: [zone('eco_de_duelo', 'Eco de Duelo', 1, 6, 26, 2, 4, { drainKiro: 5 })],
  }),

  // ---------- Cumbre Sorda (sectores 52-59) ----------
  sombra_de_la_cumbre: E({
    id: 'sombra_de_la_cumbre', name: 'Sombra de la Cumbre', affinity: 'vendaval', family: 'shinobi', maxHp: 130, power: 32, defense: 6, aggroRange: 11, xp: 40, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 52, weight: 3,
    skills: [dash('paso_de_ventisca', 'Paso de Ventisca', 6, 5, 'se disuelve en la nevada y reaparece a tu lado'), beam('filo_de_viento', 'Filo de Viento', 6, 33, 1, 3)],
  }),
  monje_de_la_ventisca: E({
    id: 'monje_de_la_ventisca', name: 'Monje de la Ventisca', affinity: 'marea', family: 'shinobi', maxHp: 150, power: 33, defense: 9, aggroRange: 9, xp: 44, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 52, weight: 2,
    skills: [zone('aliento_helado', 'Aliento Helado', 2, 5, 30, 2, 4, { inflict: { status: 'ralentizado', turns: 5 } })],
  }),
  lobo_de_escarcha: E({ id: 'lobo_de_escarcha', name: 'Lobo de Escarcha', affinity: 'marea', family: 'monster', maxHp: 120, power: 34, defense: 5, aggroRange: 13, xp: 38, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 52, weight: 3 }),
  ave_de_hielo: E({
    id: 'ave_de_hielo', name: 'Ave de Hielo', affinity: 'vendaval', family: 'monster', maxHp: 100, power: 30, defense: 3, aggroRange: 12, xp: 38, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 52, weight: 2, range: 7, keepAway: 4,
    skills: [shot('lanza_de_hielo', 'Lanza de Hielo', 7, 28, 3, { inflict: { status: 'atado', turns: 1 } })],
  }),

  // ---------- Campanario Hueco (sectores 61-68) ----------
  guardia_de_la_campana: E({
    id: 'guardia_de_la_campana', name: 'Guardia de la Campana', affinity: 'piedra', family: 'shinobi', maxHp: 190, power: 37, defense: 12, aggroRange: 9, xp: 50, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 61, weight: 3,
    skills: [burst('golpe_de_badajo', 'Golpe de Badajo', 2, 40, 2, 4, { pushPlayer: 3 })],
  }),
  cantor_del_hueco: E({
    id: 'cantor_del_hueco', name: 'Cantor del Hueco', affinity: 'rayo', family: 'shinobi', maxHp: 130, power: 36, defense: 4, aggroRange: 11, xp: 48, behavior: 'ranged', actionsPerTurn: 1, actEvery: 1, minFloor: 61, weight: 3, range: 7, keepAway: 4,
    skills: [zone('himno_vacio', 'Himno Vacío', 2, 7, 34, 2, 4, { drainKiro: 10, inflict: { status: 'ceguera', turns: 4 } })],
  }),
  badajo_menor: E({
    id: 'badajo_menor', name: 'Badajo Menor', affinity: 'piedra', family: 'shinobi', maxHp: 170, power: 38, defense: 8, aggroRange: 10, xp: 52, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 61, weight: 2,
    skills: [summon('replicar_ecos', 'Ecos del Badajo', 'eco_hondo', 3, 14), cross('doble_tañido', 'Doble Tañido', 5, 6, 38, 2, 4)],
  }),
  eco_mayor: E({
    id: 'eco_mayor', name: 'Eco Mayor', affinity: 'rayo', family: 'echo', maxHp: 150, power: 37, defense: 6, aggroRange: 12, xp: 46, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 61, weight: 3,
    skills: [burst('resonancia', 'Resonancia', 2, 38, 1, 3, { drainKiro: 6 })],
  }),

  // ---------- Convocados y objetos de jefe ----------
  eco_hondo: E({ id: 'eco_hondo', name: 'Eco Hondo', affinity: 'rayo', family: 'echo', maxHp: 45, power: 26, defense: 2, aggroRange: 12, xp: 4, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true }),
  centella_astral: E({ id: 'centella_astral', name: 'Centella Astral', affinity: 'rayo', family: 'echo', maxHp: 20, power: 20, defense: 0, aggroRange: 12, xp: 4, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true }),
  salamandra_llameante: E({ id: 'salamandra_llameante', name: 'Salamandra Llameante', affinity: 'ascua', family: 'monster', maxHp: 26, power: 14, defense: 0, aggroRange: 12, xp: 4, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true }),
  anguila_de_sombra: E({ id: 'anguila_de_sombra', name: 'Anguila de Sombra', affinity: 'marea', family: 'monster', maxHp: 36, power: 22, defense: 0, aggroRange: 12, xp: 4, behavior: 'melee', actionsPerTurn: 2, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true }),
  eco_de_vacio: E({
    id: 'eco_de_vacio', name: 'Eco del Vacío', affinity: 'rayo', family: 'echo', maxHp: 10, power: 0, defense: 0, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true,
    skills: [{ id: 'estallido_de_vacio', name: 'Estallido de vacío', shape: { kind: 'burst', radius: 2 }, power: 30, delay: 1, cooldown: 99, selfDestruct: true, flavor: 'se contrae sobre sí mismo, a punto de estallar' }],
  }),
  // Objetos que alzan los jefes como escudo (inmóviles: mientras quede alguno en pie el jefe no recibe daño).
  brasero_sellado: E({ id: 'brasero_sellado', name: 'Brasero Sellado', affinity: 'ascua', family: 'echo', maxHp: 40, power: 0, defense: 0, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
  pararrayos_sellado: E({ id: 'pararrayos_sellado', name: 'Pararrayos Sellado', affinity: 'piedra', family: 'echo', maxHp: 55, power: 0, defense: 2, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
  lente_astral: E({ id: 'lente_astral', name: 'Lente Astral', affinity: 'vendaval', family: 'echo', maxHp: 70, power: 0, defense: 2, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
  campana_muda: E({ id: 'campana_muda', name: 'Campana Muda', affinity: 'rayo', family: 'echo', maxHp: 90, power: 0, defense: 3, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
  carambano_eterno: E({ id: 'carambano_eterno', name: 'Carámbano Eterno', affinity: 'marea', family: 'echo', maxHp: 110, power: 0, defense: 3, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
  badajo_roto: E({ id: 'badajo_roto', name: 'Badajo Roto', affinity: 'piedra', family: 'echo', maxHp: 140, power: 0, defense: 4, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
};
