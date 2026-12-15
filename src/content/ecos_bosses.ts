import type { EnemyDef } from './enemies';
import { beam, burst, cross, dash, summon, zone } from './skillkit';

/*
 * Los siete Ecos Primordiales como jefes (Hito 8.4). Cada uno vive en su cámara, desbloqueada al completar una zona, y tiene su
 * propia manera de pelear. Las cifras son absolutas, un escalón por encima del jefe de la zona que los abre. Los datos de lo que
 * dan al sellarlos o liberarlos están en `ecos.ts`.
 */

const P = (d: EnemyDef): EnemyDef => d;

export const ECO_BOSSES: Record<string, EnemyDef> = {
  primordial_mohoron: P({
    id: 'primordial_mohoron', name: 'Mohorón, Eco del Musgo', affinity: 'piedra', family: 'echo', maxHp: 110, power: 9, defense: 3, aggroRange: 12, xp: 40, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('pisada_de_musgo', 'Pisada de Musgo', 2, 14, 2, 3, { pushPlayer: 2 }),
      zone('lluvia_de_esporas', 'Lluvia de Esporas', 2, 6, 10, 2, 4, { inflict: { status: 'veneno', turns: 3 } }),
      beam('latigo_de_raiz', 'Látigo de Raíz', 5, 11, 1, 3, { pullPlayer: 3 }),
      cross('raiz_en_cruz', 'Raíz en Cruz', 4, 6, 12, 2, 4, { minPhase: 2, inflict: { status: 'atado', turns: 1 } }),
      zone('derrumbe', 'Derrumbe', 3, 7, 18, 3, 6, { minPhase: 3 }),
    ],
    boss: {
      dialogues: { intro: 'mohoron_intro', phase2: 'mohoron_fase2', phase3: 'mohoron_fase3', defeat: 'mohoron_derrota' },
      relic: 'esencia_de_mohoron',
      shield: {
        enemy: 'tocon_de_musgo',
        count: 2,
        text: 'Mohorón hunde las patas en la tierra y dos tocones cubiertos de musgo brotan a su alrededor: su caparazón se vuelve intocable. ¡Rompe los tocones!',
        brokenText: 'El último tocón se desmorona y el caparazón vuelve a ser carne: ¡Mohorón queda al descubierto!',
      },
      slowApproach: true,
      frenzy: 3,
      defeatText: 'Mohorón se recuesta despacio y el musgo deja de crecer. Su Eco, manso, espera tu decisión.',
    },
  }),

  primordial_alua: P({
    id: 'primordial_alua', name: 'Alúa, Eco del Viento Hueco', affinity: 'vendaval', family: 'echo', maxHp: 190, power: 12, defense: 3, aggroRange: 14, xp: 60, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('aleteo', 'Aleteo', 2, 18, 1, 2, { pushPlayer: 3 }),
      beam('cuchilla_de_viento', 'Cuchilla de Viento', 7, 16, 1, 3),
      dash('salto_de_ala', 'Salto de Ala', 7, 4, 'se descuelga del techo y cae a tu lado'),
      zone('tormenta_de_plumas', 'Tormenta de Plumas', 2, 7, 16, 2, 4, { minPhase: 2 }),
      cross('ciclon', 'Ciclón', 6, 8, 20, 2, 5, { minPhase: 3 }),
    ],
    boss: {
      dialogues: { intro: 'alua_intro', phase2: 'alua_fase2', phase3: 'alua_fase3', defeat: 'alua_derrota' },
      relic: 'esencia_de_alua',
      substitute: {
        enemy: 'eco_de_vacio',
        cooldown: 9,
        text: 'Tu golpe solo alcanza una pluma suspendida en el aire: Alúa ya no está ahí. ¡La pluma se contrae, apártate!',
      },
      frenzy: 2,
      defeatText: 'Alúa pliega las alas con un suspiro y el viento de la cámara se aquieta. Su Eco espera tu decisión.',
    },
  }),

  primordial_cenicorno: P({
    id: 'primordial_cenicorno', name: 'Cenicorno, Eco de la Brasa', affinity: 'ascua', family: 'echo', maxHp: 300, power: 15, defense: 4, aggroRange: 14, xp: 80, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('embestida_de_brasa', 'Embestida de Brasa', 1, 24, 1, 2, { fire: true }),
      beam('aliento_de_ceniza', 'Aliento de Ceniza', 7, 22, 1, 3, { inflict: { status: 'quemadura', turns: 3 }, fire: true }),
      zone('pisada_ardiente', 'Pisada Ardiente', 2, 6, 20, 2, 4, { fire: true }),
      cross('cuerno_en_cruz', 'Cuerno en Cruz', 5, 7, 22, 2, 5, { minPhase: 2, fire: true }),
      zone('erupcion', 'Erupción', 3, 8, 28, 3, 7, { minPhase: 3, fire: true }),
    ],
    boss: {
      dialogues: { intro: 'cenicorno_intro', phase2: 'cenicorno_fase2', phase3: 'cenicorno_fase3', defeat: 'cenicorno_derrota' },
      relic: 'esencia_de_cenicorno',
      phaseSummon: { enemy: 'salamandra_llameante', count: 3, text: 'Cenicorno golpea el suelo con una pezuña y tres salamandras de fuego brotan de las grietas.' },
      frenzy: 3,
      defeatText: 'Las brasas de Cenicorno se vuelven ceniza fría. Su Eco, orgulloso, espera tu decisión.',
    },
  }),

  primordial_tronante: P({
    id: 'primordial_tronante', name: 'Tronante, Eco del Trueno', affinity: 'rayo', family: 'echo', maxHp: 420, power: 18, defense: 5, aggroRange: 14, xp: 100, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('coz_de_trueno', 'Coz de Trueno', 2, 30, 1, 2, { pushPlayer: 2 }),
      beam('relampago_largo', 'Relámpago Largo', 8, 28, 1, 3, { inflict: { status: 'aturdido', turns: 1 } }),
      dash('salto_de_tormenta', 'Salto de Tormenta', 8, 4, 'se descarga en un relámpago y aparece a tu lado'),
      cross('cruz_de_rayos', 'Cruz de Rayos', 6, 8, 30, 2, 4, { minPhase: 2 }),
      zone('tormenta', 'Tormenta', 3, 8, 34, 3, 6, { minPhase: 3, drainKiro: 10 }),
    ],
    boss: {
      dialogues: { intro: 'tronante_intro', phase2: 'tronante_fase2', phase3: 'tronante_fase3', defeat: 'tronante_derrota' },
      relic: 'esencia_de_tronante',
      shield: {
        enemy: 'pararrayos_sellado',
        count: 3,
        text: 'Tronante bate los cascos y tres varillas selladas se clavan en la cámara: los rayos se desvían hacia ellas. ¡Rompe los pararrayos!',
        brokenText: 'El último pararrayos salta en pedazos y la tormenta se queda sin guía: ¡Tronante queda al descubierto!',
      },
      frenzy: 2,
      defeatText: 'El último trueno de Tronante rueda cámara abajo y se apaga. Su Eco, impaciente, espera tu decisión.',
    },
  }),

  primordial_marejal: P({
    id: 'primordial_marejal', name: 'Marejal, Eco de la Marea Negra', affinity: 'marea', family: 'echo', maxHp: 560, power: 22, defense: 6, aggroRange: 14, xp: 120, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('coletazo', 'Coletazo', 2, 36, 1, 2, { pushPlayer: 3 }),
      beam('chorro_negro', 'Chorro Negro', 8, 34, 1, 3, { inflict: { status: 'ralentizado', turns: 3 } }),
      dash('zambullida_primordial', 'Zambullida', 8, 4, 'se hunde en el agua negra y emerge a tu lado'),
      zone('marea_viva', 'Marea Viva', 3, 8, 34, 2, 4, { minPhase: 2 }),
      zone('maremoto_primordial', 'Maremoto', 4, 9, 40, 3, 7, { minPhase: 3, pushPlayer: 3 }),
    ],
    boss: {
      dialogues: { intro: 'marejal_intro', phase2: 'marejal_fase2', phase3: 'marejal_fase3', defeat: 'marejal_derrota' },
      relic: 'esencia_de_marejal',
      substitute: {
        enemy: 'eco_de_vacio',
        cooldown: 10,
        text: 'Tu golpe solo alcanza un reflejo en el agua negra: Marejal ya no está ahí. ¡El reflejo va a estallar, apártate!',
      },
      phaseSummon: { enemy: 'anguila_de_sombra', count: 3, text: 'La marea se agita y tres anguilas de sombra se desprenden del lomo de Marejal.' },
      frenzy: 3,
      defeatText: 'Marejal se hunde despacio y la marea retrocede. Su Eco, melancólico, espera tu decisión.',
    },
  }),

  primordial_lumbrel: P({
    id: 'primordial_lumbrel', name: 'Lumbrel, Eco del Cenit', affinity: 'rayo', family: 'echo', maxHp: 700, power: 26, defense: 7, aggroRange: 15, xp: 140, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('cola_de_cometa', 'Cola de Cometa', 2, 42, 1, 2),
      beam('rayo_estelar', 'Rayo Estelar', 9, 40, 1, 3, { inflict: { status: 'ceguera', turns: 3 } }),
      dash('salto_astral', 'Salto Astral', 8, 4, 'cruza la cámara como un cometa y aparece a tu lado'),
      zone('lluvia_de_cometas', 'Lluvia de Cometas', 3, 8, 42, 2, 4, { minPhase: 2, fire: true }),
      summon('centellas_de_lumbrel', 'Centellas Astrales', 'centella_astral', 2, 10, 2),
      zone('nova', 'Nova', 4, 9, 52, 3, 7, { minPhase: 3 }),
    ],
    boss: {
      dialogues: { intro: 'lumbrel_intro', phase2: 'lumbrel_fase2', phase3: 'lumbrel_fase3', defeat: 'lumbrel_derrota' },
      relic: 'esencia_de_lumbrel',
      shield: {
        enemy: 'lente_astral',
        count: 3,
        text: 'Lumbrel despliega tres lentes de luz a su alrededor y cada golpe se pierde en un reflejo. ¡Rompe las lentes!',
        brokenText: 'La última lente se agrieta y la luz vuelve a obedecerte: ¡Lumbrel queda al descubierto!',
      },
      frenzy: 3,
      defeatText: 'Lumbrel se apaga como una estrella al amanecer. Su Eco, curioso, espera tu decisión.',
    },
  }),

  primordial_sordal: P({
    id: 'primordial_sordal', name: 'Sordal, Eco del Silencio', affinity: 'piedra', family: 'echo', maxHp: 880, power: 30, defense: 8, aggroRange: 16, xp: 180, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
    skills: [
      burst('badajazo', 'Badajazo', 2, 52, 1, 2, { drainKiro: 8 }),
      zone('grito_mudo', 'Grito Mudo', 3, 8, 46, 2, 4, { drainKiro: 15 }),
      beam('grieta_primordial', 'Grieta Primordial', 9, 50, 1, 3, { pullPlayer: 6 }),
      dash('paso_hueco', 'Paso Hueco', 8, 4, 'desaparece sin sonido y reaparece a tu lado'),
      cross('eco_de_ecos', 'Eco de Ecos', 7, 9, 52, 2, 4, { minPhase: 2 }),
      zone('silencio_primordial', 'Silencio Primordial', 4, 9, 64, 3, 7, { minPhase: 3, drainKiro: 25 }),
    ],
    boss: {
      dialogues: { intro: 'sordal_intro', phase2: 'sordal_fase2', phase3: 'sordal_fase3', defeat: 'sordal_derrota' },
      relic: 'esencia_de_sordal',
      shield: {
        enemy: 'campana_muda',
        count: 3,
        text: 'Sordal deja caer tres campanas sin badajo que lo envuelven: ni el sonido ni los golpes lo alcanzan. ¡Rompe las campanas mudas!',
        brokenText: 'La última campana muda se parte sin ruido: ¡Sordal queda al descubierto!',
      },
      substitute: {
        enemy: 'eco_de_vacio',
        cooldown: 8,
        text: 'Tu golpe atraviesa un eco sin cuerpo: Sordal ya no está ahí. ¡El eco se contrae, apártate!',
      },
      frenzy: 2,
      defeatText: 'Sordal calla del todo, y por primera vez su silencio no pesa. Su Eco, el más antiguo, espera tu decisión.',
    },
  }),
};

/** Objetos que alzan los Ecos como escudo (los demás se reutilizan de las Campanas). */
export const ECO_OBJECTS: Record<string, EnemyDef> = {
  tocon_de_musgo: P({ id: 'tocon_de_musgo', name: 'Tocón de Musgo', affinity: 'piedra', family: 'echo', maxHp: 45, power: 0, defense: 1, aggroRange: 0, xp: 0, behavior: 'melee', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0, noLoot: true, summoned: true, passive: true }),
};
