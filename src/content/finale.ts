import type { DialogueDef, RelicDef } from './story';
import type { EnemyDef } from './enemies';
import { beam, burst, cross, dash, summon, zone } from './skillkit';

/*
 * El desenlace (Hito 8.5): la Campana Mayor, que decide cómo acaba la historia, y el Gran Eco, el combate final del camino
 * «Tañido». El Gran Eco reúne los siete Ecos Primordiales: cada una de sus habilidades es el eco de uno de ellos. Sus cifras
 * son absolutas y crecen un 10 % de vida por cada Eco que sigas llevando sellado (se lo arranca a ti y a tus compañeros).
 */

export const BELL_KIND = 'campana_mayor';
export const GRAN_ECO_ID = 'gran_eco';
export const FINAL_BOSS_ID = 'okane_badajo_mayor';
export const GRAN_ECO_HP_PER_ECO = 0.1;

export const GRAN_ECO: EnemyDef = {
  id: GRAN_ECO_ID, name: 'El Gran Eco', affinity: 'piedra', family: 'echo', maxHp: 1500, power: 38, defense: 11, aggroRange: 20, xp: 500, behavior: 'boss', actionsPerTurn: 1, actEvery: 1, minFloor: 99, weight: 0,
  skills: [
    burst('zarpazo_de_musgo', 'Zarpazo de Musgo', 2, 54, 2, 3, { pushPlayer: 2 }),
    cross('lluvia_de_alua', 'Lluvia de Alúa', 6, 8, 48, 2, 3),
    beam('trueno_de_tronante', 'Trueno de Tronante', 9, 56, 1, 3, { inflict: { status: 'aturdido', turns: 1 } }),
    zone('marea_de_marejal', 'Marea de Marejal', 3, 8, 50, 2, 4, { inflict: { status: 'ralentizado', turns: 4 } }),
    zone('lumbre_de_cenicorno', 'Lumbre de Cenicorno', 3, 8, 52, 2, 4, { inflict: { status: 'quemadura', turns: 3 }, fire: true }),
    dash('paso_de_sordal', 'Paso de Sordal', 8, 4, 'se vuelve silencio y reaparece a tu lado'),
    summon('ecos_hermanos', 'Ecos Hermanos', 'eco_del_badajo', 2, 12, 2),
    zone('voz_de_los_siete', 'La Voz de los Siete', 4, 9, 78, 3, 7, { minPhase: 3, drainKiro: 25 }),
  ],
  boss: {
    dialogues: { intro: 'gran_eco_intro', phase2: 'gran_eco_fase2', phase3: 'gran_eco_fase3', defeat: 'gran_eco_derrota' },
    relic: 'voz_de_la_campana',
    frenzy: 2,
    defeatText: 'El Gran Eco se descompone en siete luces que se apagan una a una. Su voz queda flotando sobre el Campanario, sin dueño.',
  },
};

export const FINALE_RELICS: Record<string, RelicDef> = {
  voz_de_la_campana: { id: 'voz_de_la_campana', name: 'Voz de la Campana', description: 'Lo único que quedó del Gran Eco: un sonido sin dueño que, si lo escuchas, te obedece.' },
};

export const FINALE_DIALOGUES: Record<string, DialogueDef> = {
  gran_eco_intro: { id: 'gran_eco_intro', speaker: 'El Gran Eco', portrait: { kind: 'enemy', id: GRAN_ECO_ID }, lines: ['Somos siete. Éramos siete antes de que hubiera nombres.', 'Nos ataron en cámaras y nos dieron nombre de monstruo. Ahora la campana nos llama y respondemos juntos.', 'No es rabia. Es la voz del que ha esperado demasiado.'] },
  gran_eco_fase2: { id: 'gran_eco_fase2', speaker: 'El Gran Eco', portrait: { kind: 'enemy', id: GRAN_ECO_ID }, lines: ['Cada golpe tuyo suena a uno de nosotros. Lo reconocemos.'] },
  gran_eco_fase3: { id: 'gran_eco_fase3', speaker: 'El Gran Eco', portrait: { kind: 'enemy', id: GRAN_ECO_ID }, lines: ['¡Que suenen los siete a la vez! ¡Que el mundo oiga por fin lo que pesa callar!'] },
  gran_eco_derrota: { id: 'gran_eco_derrota', speaker: 'El Gran Eco', portrait: { kind: 'enemy', id: GRAN_ECO_ID }, lines: ['Siete luces... una por una. Qué ligero es acabar.', 'La voz que dejamos... es tuya. No la dejes sonar sola.'] },
  campana_intro: {
    id: 'campana_intro',
    speaker: 'La Campana Mayor',
    portrait: { kind: 'npc', id: BELL_KIND },
    lines: [
      'Sobre el Campanario cuelga la Campana Mayor, entera, con los nueve trozos del badajo latiendo en tu bolsa. Es más grande de lo que cuentan las notas.',
      'Ōkane, de rodillas junto a ella, no te mira: «Decide tú. Yo ya tuve mi turno».',
      'Lo que hagas con su voz decide cómo acaba la historia. Lo que hiciste por el camino —los Ecos, tus compañeros, los encargos— decide qué finales están a tu alcance.',
    ],
  },
  campana_despues: { id: 'campana_despues', speaker: 'La Campana Mayor', portrait: { kind: 'npc', id: BELL_KIND }, lines: ['La campana ya ha dado su respuesta.'] },
};
