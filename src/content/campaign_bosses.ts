import type { EnemyDef, SkillDef } from './enemies';

/*
 * Las Campanas del Círculo de la Campana Hueca que faltaban (Hito 8.1): una por zona, cada una con su propia manera de
 * pelear. Las cifras son absolutas (un jefe no escala con el sector). Los textos están en `campaign_story`.
 *
 *   III  Kagaribi, la Pira Muda        ascua     suelo en llamas y braseros que lo hacen invulnerable.
 *   IV   Raikō, el Sordo               rayo      pararrayos, descargas que aturden y silencio que roba kiro.
 *   V    Gyōkō, Espada de la Marea     marea     su espada se alimenta de ti: roba vida y kiro; se escurre en reflejos.
 *   VI   Hōshi, la Observadora         vendaval  lentes que la protegen, estrellas que caen y centellas.
 *   VII  Kūkyo, el Tañido Ausente      rayo      silencio, vacío que arrastra y falsos eco que estallan.
 *   VIII Kogarashi, el Viento Desnudo  vendaval  ventisca que ralentiza, hielo que ata y carámbanos eternos.
 *   IX   Ōkane, el Badajo Mayor        piedra    todo lo anterior junto: es quien tañe a las demás.
 */

const burst = (id: string, name: string, radius: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'burst', radius }, power, delay, cooldown, ...extra });
const zone = (id: string, name: string, radius: number, range: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'zone', radius, range }, power, delay, cooldown, ...extra });
const cross = (id: string, name: string, length: number, range: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'cross', length, range }, power, delay, cooldown, ...extra });
const beam = (id: string, name: string, length: number, power: number, delay: number, cooldown: number, extra: Partial<SkillDef> = {}): SkillDef => ({ id, name, shape: { kind: 'beam', length }, power, delay, cooldown, ...extra });
const dash = (id: string, name: string, range: number, cooldown: number, flavor: string): SkillDef => ({ id, name, shape: { kind: 'dash', range }, power: 0, delay: 0, cooldown, minDist: 3, flavor });
const summon = (id: string, name: string, enemy: string, count: number, cooldown: number, minPhase = 2): SkillDef => ({ id, name, shape: { kind: 'summon', enemy, count }, power: 0, delay: 0, cooldown, minDist: 2, minPhase });

const B = (d: EnemyDef): EnemyDef => d;

export const CAMPAIGN_BOSSES: Record<string, EnemyDef> = {
  kagaribi_pira_muda: B({
    id: 'kagaribi_pira_muda', name: 'Kagaribi, la Pira Muda', affinity: 'ascua', family: 'shinobi', maxHp: 230, power: 13, defense: 3, aggroRange: 12, xp: 60, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('garra_de_brasa', 'Garra de Brasa', 1, 20, 1, 2, { fire: true }),
      beam('lengua_de_ceniza', 'Lengua de Ceniza', 7, 18, 1, 3, { inflict: { status: 'quemadura', turns: 3 }, fire: true }),
      zone('cortina_de_brasas', 'Cortina de Brasas', 2, 6, 16, 2, 4, { inflict: { status: 'quemadura', turns: 2 }, fire: true }),
      dash('paso_de_humo_jefe', 'Paso de Humo', 6, 5, 'se deshace en humo y reaparece a tu lado'),
      cross('redoble_de_pira', 'Redoble de Pira', 5, 7, 20, 2, 5, { minPhase: 2, fire: true }),
      zone('lluvia_de_ascuas', 'Lluvia de Ascuas', 3, 7, 22, 3, 6, { minPhase: 3, fire: true }),
    ],
    boss: {
      dialogues: { intro: 'kagaribi_intro', phase2: 'kagaribi_fase2', phase3: 'kagaribi_fase3', defeat: 'kagaribi_derrota' },
      relic: 'brasa_de_la_pira',
      shield: {
        enemy: 'brasero_sellado',
        count: 2,
        text: 'Kagaribi golpea el suelo con la antorcha: unos braseros sellados prenden a su alrededor y un muro de calor lo envuelve. ¡Apaga los braseros!',
        brokenText: 'El último brasero se apaga con un siseo y el muro de calor se desvanece: ¡Kagaribi queda al descubierto!',
      },
      phaseSummon: { enemy: 'salamandra_llameante', count: 3, text: 'La pira de Kagaribi vomita salamandras de fuego que se arrastran hacia ti.' },
      frenzy: 3,
      defeatText: 'La antorcha se apaga y el santuario queda en silencio. Obtienes la Brasa de la Pira y la salida se abre.',
    },
  }),

  raiko_el_sordo: B({
    id: 'raiko_el_sordo', name: 'Raikō, el Sordo', affinity: 'rayo', family: 'shinobi', maxHp: 330, power: 16, defense: 4, aggroRange: 12, xp: 80, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('puno_de_trueno', 'Puño de Trueno', 1, 26, 1, 2, { pushPlayer: 2 }),
      cross('trueno_mudo', 'Trueno Mudo', 6, 8, 24, 2, 3, { inflict: { status: 'aturdido', turns: 1 } }),
      beam('descarga_larga', 'Descarga Larga', 8, 26, 1, 3, { drainKiro: 6 }),
      dash('salto_de_rayo', 'Salto de Rayo', 7, 5, 'se descarga en un relámpago y reaparece a tu lado'),
      zone('tormenta_interior', 'Tormenta Interior', 2, 7, 26, 2, 5, { minPhase: 2, inflict: { status: 'aturdido', turns: 1 } }),
      zone('silencio_total', 'Silencio Total', 3, 8, 30, 3, 7, { minPhase: 3, drainKiro: 12 }),
    ],
    boss: {
      dialogues: { intro: 'raiko_intro', phase2: 'raiko_fase2', phase3: 'raiko_fase3', defeat: 'raiko_derrota' },
      relic: 'timpano_de_raiko',
      shield: {
        enemy: 'pararrayos_sellado',
        count: 3,
        text: 'Raikō clava tres varillas selladas en el suelo: el aire se carga y los relámpagos se desvían hacia ellas. ¡Rompe los pararrayos!',
        brokenText: 'El último pararrayos salta en pedazos y la tormenta se queda sin guía: ¡Raikō queda al descubierto!',
      },
      frenzy: 2,
      defeatText: 'El trueno que Raikō llevaba dentro se apaga de golpe. Obtienes su Tímpano y la salida se abre.',
    },
  }),

  gyoko_marea_negra: B({
    id: 'gyoko_marea_negra', name: 'Gyōkō, Espada de la Marea Negra', affinity: 'marea', family: 'shinobi', maxHp: 440, power: 19, defense: 5, aggroRange: 13, xp: 100, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('tajo_devorador', 'Tajo Devorador', 1, 30, 1, 2, { lifesteal: 0.6 }),
      beam('colmillo_de_marea', 'Colmillo de Marea', 6, 28, 1, 3, { drainKiro: 8, lifesteal: 0.4 }),
      zone('marea_negra', 'Marea Negra', 2, 6, 26, 2, 4, { inflict: { status: 'ralentizado', turns: 4 } }),
      dash('zambullida_jefe', 'Zambullida', 7, 4, 'se hunde en la marea y emerge a tu lado'),
      cross('ola_en_cruz', 'Ola en Cruz', 6, 8, 30, 2, 5, { minPhase: 2 }),
      zone('maremoto', 'Maremoto', 3, 8, 32, 3, 6, { minPhase: 3, pushPlayer: 3 }),
    ],
    boss: {
      dialogues: { intro: 'gyoko_intro', phase2: 'gyoko_fase2', phase3: 'gyoko_fase3', defeat: 'gyoko_derrota' },
      relic: 'fragmento_del_colmillo',
      substitute: {
        enemy: 'eco_de_vacio',
        cooldown: 10,
        text: 'Tu golpe solo alcanza un reflejo en el agua negra: Gyōkō ya no está ahí. ¡El reflejo va a estallar, apártate!',
      },
      phaseSummon: { enemy: 'anguila_de_sombra', count: 3, text: 'La marea negra se agita y tres anguilas de sombra se lanzan hacia ti.' },
      frenzy: 3,
      defeatText: 'La espada deja de beber. Gyōkō cae de rodillas y el Colmillo se parte en tu mano: la salida se abre.',
    },
  }),

  hoshi_la_observadora: B({
    id: 'hoshi_la_observadora', name: 'Hōshi, la Observadora', affinity: 'vendaval', family: 'shinobi', maxHp: 560, power: 22, defense: 6, aggroRange: 14, xp: 120, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      zone('lluvia_de_estrellas', 'Lluvia de Estrellas', 2, 8, 36, 2, 3),
      beam('mirada_del_cenit', 'Mirada del Cenit', 8, 34, 1, 3, { inflict: { status: 'ceguera', turns: 4 } }),
      cross('conjuncion_jefe', 'Conjunción', 6, 8, 36, 2, 4),
      dash('salto_estelar', 'Salto Estelar', 7, 4, 'cae como una estrella fugaz a tu lado'),
      summon('centellas_de_hoshi', 'Centellas Astrales', 'centella_astral', 2, 10),
      zone('cielo_caido', 'Cielo Caído', 3, 8, 44, 3, 7, { minPhase: 3, fire: true }),
    ],
    boss: {
      dialogues: { intro: 'hoshi_intro', phase2: 'hoshi_fase2', phase3: 'hoshi_fase3', defeat: 'hoshi_derrota' },
      relic: 'lente_de_hoshi',
      shield: {
        enemy: 'lente_astral',
        count: 3,
        text: 'Hōshi alza la mano y tres lentes de cristal se colocan a su alrededor, desviando cada golpe. ¡Rompe las lentes!',
        brokenText: 'La última lente se agrieta y la luz deja de obedecerla: ¡Hōshi queda al descubierto!',
      },
      frenzy: 3,
      defeatText: 'Las estrellas del techo se apagan una a una. Obtienes la Lente de Hōshi y la salida se abre.',
    },
  }),

  kukyo_tanido_ausente: B({
    id: 'kukyo_tanido_ausente', name: 'Kūkyo, el Tañido Ausente', affinity: 'rayo', family: 'shinobi', maxHp: 700, power: 26, defense: 7, aggroRange: 14, xp: 150, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('palma_del_vacio', 'Palma del Vacío', 1, 42, 1, 2),
      zone('silencio', 'Silencio', 3, 7, 36, 2, 4, { drainKiro: 15 }),
      cross('tanido_ausente', 'Tañido Ausente', 6, 8, 40, 2, 4),
      beam('grieta_del_vacio', 'Grieta del Vacío', 8, 40, 1, 3, { pullPlayer: 6 }),
      dash('paso_sin_eco', 'Paso sin Eco', 7, 4, 'desaparece sin sonido y reaparece a tu lado'),
      zone('vacio_total', 'Vacío Total', 3, 8, 50, 3, 7, { minPhase: 3, drainKiro: 20 }),
    ],
    boss: {
      dialogues: { intro: 'kukyo_intro', phase2: 'kukyo_fase2', phase3: 'kukyo_fase3', defeat: 'kukyo_derrota' },
      relic: 'badajo_de_kukyo',
      shield: {
        enemy: 'campana_muda',
        count: 2,
        text: 'Kūkyo extiende los brazos y dos campanas sin badajo cuelgan del aire: ni el sonido ni los golpes lo alcanzan. ¡Rompe las campanas mudas!',
        brokenText: 'La última campana muda se hace pedazos sin hacer ruido: ¡Kūkyo queda al descubierto!',
      },
      substitute: {
        enemy: 'eco_de_vacio',
        cooldown: 8,
        text: 'Tu golpe atraviesa un eco sin cuerpo: Kūkyo ya no está ahí. ¡El eco se contrae, apártate!',
      },
      frenzy: 2,
      defeatText: 'El silencio de Kūkyo se rompe como un cristal. Obtienes su Badajo y la salida se abre.',
    },
  }),

  kogarashi_viento_desnudo: B({
    id: 'kogarashi_viento_desnudo', name: 'Kogarashi, el Viento Desnudo', affinity: 'vendaval', family: 'shinobi', maxHp: 860, power: 30, defense: 8, aggroRange: 14, xp: 180, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('tajo_de_viento', 'Tajo de Viento', 1, 48, 1, 1),
      cross('ventisca_en_cruz', 'Ventisca en Cruz', 6, 8, 44, 2, 3, { inflict: { status: 'ralentizado', turns: 4 } }),
      beam('filo_helado', 'Filo Helado', 8, 46, 1, 3, { inflict: { status: 'atado', turns: 2 } }),
      dash('paso_de_ventisca_jefe', 'Paso de Ventisca', 8, 4, 'se disuelve en la nevada y reaparece a tu lado'),
      zone('aliento_de_la_cumbre', 'Aliento de la Cumbre', 3, 8, 48, 2, 5, { minPhase: 2, inflict: { status: 'ralentizado', turns: 5 } }),
      zone('tormenta_blanca', 'Tormenta Blanca', 4, 9, 56, 3, 7, { minPhase: 3, pushPlayer: 3 }),
    ],
    boss: {
      dialogues: { intro: 'kogarashi_intro', phase2: 'kogarashi_fase2', phase3: 'kogarashi_fase3', defeat: 'kogarashi_derrota' },
      relic: 'escarcha_de_kogarashi',
      shield: {
        enemy: 'carambano_eterno',
        count: 3,
        text: 'Kogarashi sopla y tres carámbanos eternos se alzan del suelo, helando el aire a su alrededor. ¡Rompe los carámbanos!',
        brokenText: 'El último carámbano estalla en mil fragmentos y la ventisca amaina: ¡Kogarashi queda al descubierto!',
      },
      frenzy: 2,
      defeatText: 'El viento deja de soplar de golpe. Obtienes la Escarcha de Kogarashi y la salida se abre.',
    },
  }),

  okane_badajo_mayor: B({
    id: 'okane_badajo_mayor', name: 'Ōkane, el Badajo Mayor', affinity: 'piedra', family: 'shinobi', maxHp: 1100, power: 34, defense: 10, aggroRange: 16, xp: 300, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('golpe_de_badajo_mayor', 'Golpe del Badajo Mayor', 2, 56, 2, 3, { pushPlayer: 3 }),
      cross('campanada', 'Campanada', 7, 9, 50, 2, 3, { drainKiro: 10 }),
      zone('resonancia_mayor', 'Resonancia Mayor', 3, 8, 50, 2, 4, { inflict: { status: 'aturdido', turns: 1 } }),
      beam('rayo_del_badajo', 'Rayo del Badajo', 9, 52, 1, 3),
      dash('paso_del_badajo', 'Paso del Badajo', 8, 4, 'cruza la sala con un tañido y aparece a tu lado'),
      summon('eco_del_badajo_llamada', 'Ecos del Badajo', 'eco_del_badajo', 2, 12),
      zone('toque_a_muerto', 'Toque a Muerto', 4, 9, 70, 3, 7, { minPhase: 3, drainKiro: 25 }),
    ],
    boss: {
      dialogues: { intro: 'okane_intro', phase2: 'okane_fase2', phase3: 'okane_fase3', defeat: 'okane_derrota' },
      relic: 'badajo_mayor',
      shield: {
        enemy: 'badajo_roto',
        count: 3,
        text: 'Ōkane alza el brazo y tres badajos rotos descienden del campanario, formando un círculo a su alrededor: el sonido mismo lo protege. ¡Rompe los badajos!',
        brokenText: 'El último badajo se parte y el eco muere en el aire: ¡Ōkane queda al descubierto!',
      },
      substitute: {
        enemy: 'eco_de_vacio',
        cooldown: 8,
        text: 'Tu golpe solo alcanza el eco de una campanada: Ōkane ya no está ahí. ¡El eco va a estallar, apártate!',
      },
      frenzy: 2,
      defeatText: 'Ōkane cae de rodillas y la gran campana, sobre vosotros, deja de oscilar. Obtienes el Badajo Mayor.',
    },
  }),
};

/** Los ecos que invoca el Badajo Mayor (convocados: se desvanecen con él). */
export const CAMPAIGN_SUMMONS: Record<string, EnemyDef> = {
  eco_del_badajo: B({
    id: 'eco_del_badajo', name: 'Eco del Badajo', affinity: 'piedra', family: 'echo', maxHp: 90, power: 36, defense: 3, aggroRange: 14, xp: 6, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true,
    skills: [burst('golpe_hueco', 'Golpe Hueco', 1, 40, 1, 3)],
  }),
};
