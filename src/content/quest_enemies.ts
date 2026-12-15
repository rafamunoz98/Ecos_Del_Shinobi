import type { EnemyDef } from './enemies';
import { beam, burst, cross, dash, shot, summon, zone } from './skillkit';

/*
 * Shinobi con nombre propio (Hito 8.2): los objetivos de los encargos de caza. No salen al azar (peso 0): cada uno espera en un
 * sector concreto de su zona mientras el encargo esté activo. Son duelos serios: mucha vida y varias habilidades, pero sin las
 * fases ni los escudos de los jefes (no cierran la zona al caer). Escalan con la profundidad desde el primer sector de su zona.
 */

const N = (d: Omit<EnemyDef, 'family' | 'behavior' | 'actionsPerTurn' | 'actEvery' | 'weight' | 'minFloor' | 'scaleFrom' | 'noLoot'> & { first: number; behavior?: EnemyDef['behavior'] }): EnemyDef => {
  const { first, behavior, ...rest } = d;
  return { family: 'shinobi', behavior: behavior ?? 'melee', actionsPerTurn: 1, actEvery: 1, weight: 0, minFloor: 999, scaleFrom: first, ...rest };
};

export const NAMED_ENEMIES: Record<string, EnemyDef> = {
  hajime_hoja_errante: N({
    id: 'hajime_hoja_errante', name: 'Hajime, la Hoja Errante', affinity: 'rayo', first: 1, maxHp: 58, power: 9, defense: 2, aggroRange: 14, xp: 40,
    skills: [dash('paso_errante', 'Paso Errante', 5, 5, 'desaparece de su sitio y cae sobre ti'), burst('tajo_de_media_luna', 'Tajo de Media Luna', 1, 12, 1, 3)],
  }),
  nezu_cazador_de_raices: N({
    id: 'nezu_cazador_de_raices', name: 'Nezu, Cazador de Raíces', affinity: 'marea', first: 7, behavior: 'ranged', maxHp: 90, power: 11, defense: 3, aggroRange: 14, xp: 55, range: 6, keepAway: 3,
    skills: [shot('flecha_de_savia', 'Flecha de Savia', 6, 13, 3, { inflict: { status: 'veneno', turns: 4 } }), zone('red_de_raices', 'Red de Raíces', 1, 5, 9, 2, 5, { inflict: { status: 'atado', turns: 2 } })],
  }),
  shiori_voz_de_ceniza: N({
    id: 'shiori_voz_de_ceniza', name: 'Shiori, Voz de Ceniza', affinity: 'ascua', first: 14, behavior: 'ranged', maxHp: 130, power: 15, defense: 4, aggroRange: 14, xp: 70, range: 5, keepAway: 3,
    skills: [cross('canto_en_cruz', 'Canto en Cruz', 5, 6, 17, 2, 4, { fire: true }), beam('estela_de_voz', 'Estela de Voz', 6, 15, 1, 3, { inflict: { status: 'quemadura', turns: 3 }, fire: true })],
  }),
  daigo_el_yunque: N({
    id: 'daigo_el_yunque', name: 'Daigo, el Yunque', affinity: 'piedra', first: 21, maxHp: 260, power: 20, defense: 7, aggroRange: 12, xp: 85,
    skills: [burst('golpe_de_yunque', 'Golpe de Yunque', 2, 24, 2, 4, { pushPlayer: 3 }), burst('temblor_de_taller', 'Temblor de Taller', 1, 18, 1, 3)],
  }),
  ruri_la_ahogada: N({
    id: 'ruri_la_ahogada', name: 'Ruri, la Ahogada', affinity: 'marea', first: 28, maxHp: 280, power: 24, defense: 5, aggroRange: 14, xp: 100,
    skills: [zone('marea_que_ahoga', 'Marea que Ahoga', 2, 6, 20, 2, 5, { inflict: { status: 'ralentizado', turns: 4 } }), dash('zambullida_de_ruri', 'Zambullida', 6, 4, 'se disuelve en agua y emerge junto a ti')],
  }),
  sen_tejedor_de_astros: N({
    id: 'sen_tejedor_de_astros', name: 'Sen, Tejedor de Astros', affinity: 'vendaval', first: 36, behavior: 'ranged', maxHp: 320, power: 28, defense: 6, aggroRange: 14, xp: 120, range: 6, keepAway: 3,
    skills: [summon('lente_tejida', 'Lente Tejida', 'lente_viviente', 1, 7), cross('constelacion', 'Constelación', 5, 7, 26, 2, 4), shot('hilo_de_estrella', 'Hilo de Estrella', 7, 20, 3, { inflict: { status: 'ceguera', turns: 4 } })],
  }),
  mugen_sin_sombra: N({
    id: 'mugen_sin_sombra', name: 'Mugen, el Sin Sombra', affinity: 'vendaval', first: 44, maxHp: 400, power: 32, defense: 8, aggroRange: 16, xp: 140,
    skills: [dash('paso_sin_sombra', 'Paso Sin Sombra', 7, 3, 'cruza el aire sin dejar ninguna sombra'), burst('tajo_hueco', 'Tajo Hueco', 1, 36, 1, 3), beam('filo_largo', 'Filo Largo', 5, 30, 1, 4)],
  }),
  yuki_madre_ventisca: N({
    id: 'yuki_madre_ventisca', name: 'Yuki, Madre Ventisca', affinity: 'marea', first: 52, maxHp: 500, power: 36, defense: 9, aggroRange: 14, xp: 170,
    skills: [zone('ventisca_cerrada', 'Ventisca Cerrada', 3, 6, 30, 2, 5, { inflict: { status: 'ralentizado', turns: 5 } }), burst('abrazo_de_escarcha', 'Abrazo de Escarcha', 2, 38, 2, 4, { pushPlayer: 2 })],
  }),
  gen_ultimo_custodio: N({
    id: 'gen_ultimo_custodio', name: 'Gen, el Último Custodio', affinity: 'piedra', first: 61, maxHp: 620, power: 40, defense: 11, aggroRange: 14, xp: 220,
    skills: [burst('golpe_de_badajo', 'Golpe de Badajo', 2, 44, 2, 4, { pushPlayer: 3 }), cross('doblar_de_campana', 'Doblar de Campana', 6, 6, 36, 2, 5), burst('sacudida', 'Sacudida', 1, 34, 1, 3)],
  }),
};
