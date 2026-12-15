import type { Affinity, EcoFate } from '../core/types';
import { AFFINITIES } from './affinities';
import { HEROES } from './heroes';
import type { TechniqueDef } from './techniques';
import type { DialogueDef, NpcDef, NpcOption, RelicDef } from './story';

export type { EcoFate };

/*
 * Los Ecos Primordiales (Hito 8.4). Siete criaturas-sello nacidas de siglos de Pulso apretado, cada una con su dominio, su carácter
 * y su deseo. Cada una espera en una cámara que se abre al completar una zona. Al vencerla puedes:
 *   - SELLARLA EN TI: ganas su paquete de estadísticas y la técnica «Despertar» (unos turnos de poder, luego agotamiento).
 *     Se pueden llevar hasta `ECO_CAPACITY` Ecos.
 *   - SELLARLA EN UN COMPAÑERO: pasa a ser su portador y, cuando va contigo, es mucho más fuerte (su paquete, ampliado).
 *   - LIBERARLA: un pequeño regalo permanente y, en el desenlace, ayuda (cada Eco libre pesa contra el Badajo Mayor).
 * Lo que decidas cuenta en los finales. Los datos de sus combates están en `ecos_bosses.ts`.
 */

export interface EcoPackage {
  maxHp?: number;
  maxKiro?: number;
  power?: number;
  defense?: number;
}

export interface EcoDef {
  id: string;
  name: string;
  epithet: string;
  affinity: Affinity;
  /** Zona que hay que completar para abrir su cámara y la zona-cámara en sí. */
  after: string;
  zoneId: string;
  bossId: string;
  relic: string;
  technique: string;
  /** Lo que da al sellarlo en ti, en un compañero (más) o al liberarlo. */
  gift: EcoPackage;
  mate: EcoPackage;
  freed: EcoPackage;
  /** Qué quiere este Eco, en una línea. */
  wish: string;
}

/** Cuántos Ecos puede llevar sellados el protagonista. */
export const ECO_CAPACITY = 2;

export const ECOS: readonly EcoDef[] = [
  { id: 'mohoron', name: 'Mohorón', epithet: 'Eco del Musgo', affinity: 'piedra', after: 'umbral', zoneId: 'eco_mohoron', bossId: 'primordial_mohoron', relic: 'esencia_de_mohoron', technique: 'despertar_mohoron', gift: { maxHp: 15, defense: 2 }, mate: { maxHp: 25, defense: 3, power: 1 }, freed: { maxHp: 5, maxKiro: 2 }, wish: 'Descansar, despacio, bajo su musgo.' },
  { id: 'alua', name: 'Alúa', epithet: 'Eco del Viento Hueco', affinity: 'vendaval', after: 'raices', zoneId: 'eco_alua', bossId: 'primordial_alua', relic: 'esencia_de_alua', technique: 'despertar_alua', gift: { power: 2, maxKiro: 6 }, mate: { power: 4, maxKiro: 8, maxHp: 10 }, freed: { maxHp: 5, maxKiro: 3 }, wish: 'Ver el mundo desde arriba.' },
  { id: 'cenicorno', name: 'Cenicorno', epithet: 'Eco de la Brasa', affinity: 'ascua', after: 'ceniza', zoneId: 'eco_cenicorno', bossId: 'primordial_cenicorno', relic: 'esencia_de_cenicorno', technique: 'despertar_cenicorno', gift: { power: 4, maxHp: 10 }, mate: { power: 6, maxHp: 20 }, freed: { maxHp: 6, maxKiro: 2 }, wish: 'Que se recuerde su nombre.' },
  { id: 'tronante', name: 'Tronante', epithet: 'Eco del Trueno', affinity: 'rayo', after: 'canteras', zoneId: 'eco_tronante', bossId: 'primordial_tronante', relic: 'esencia_de_tronante', technique: 'despertar_tronante', gift: { maxKiro: 12, power: 2 }, mate: { maxKiro: 14, power: 4 }, freed: { maxHp: 6, maxKiro: 4 }, wish: 'Hacer ruido, mucho, por fin.' },
  { id: 'marejal', name: 'Marejal', epithet: 'Eco de la Marea Negra', affinity: 'marea', after: 'marea', zoneId: 'eco_marejal', bossId: 'primordial_marejal', relic: 'esencia_de_marejal', technique: 'despertar_marejal', gift: { maxHp: 30, defense: 2 }, mate: { maxHp: 40, defense: 3 }, freed: { maxHp: 8, maxKiro: 3 }, wish: 'Volver al mar sin que nadie lo detenga.' },
  { id: 'lumbrel', name: 'Lumbrel', epithet: 'Eco del Cenit', affinity: 'rayo', after: 'observatorio', zoneId: 'eco_lumbrel', bossId: 'primordial_lumbrel', relic: 'esencia_de_lumbrel', technique: 'despertar_lumbrel', gift: { power: 4, maxKiro: 8, defense: 1 }, mate: { power: 6, maxKiro: 10, defense: 2 }, freed: { maxHp: 8, maxKiro: 4 }, wish: 'Saber qué es lo que aún no ha visto.' },
  { id: 'sordal', name: 'Sordal', epithet: 'Eco del Silencio', affinity: 'piedra', after: 'yermo', zoneId: 'eco_sordal', bossId: 'primordial_sordal', relic: 'esencia_de_sordal', technique: 'despertar_sordal', gift: { defense: 4, maxHp: 20, power: 2 }, mate: { defense: 5, maxHp: 30, power: 4 }, freed: { maxHp: 10, maxKiro: 5 }, wish: 'Ser escuchado, una sola vez.' },
];

export const getEco = (id: string): EcoDef | undefined => ECOS.find((e) => e.id === id);
export const ecoOfZone = (zoneId: string): EcoDef | undefined => ECOS.find((e) => e.zoneId === zoneId);
export const ecoOfBoss = (bossId: string): EcoDef | undefined => ECOS.find((e) => e.bossId === bossId);

/** Tipo de PNJ del Eco aquietado de cada cámara (la decisión tras vencerlo). */
export const ecoFateKind = (ecoId: string): string => `eco_aquietado_${ecoId}`;
export const ecoOfFateKind = (kind: string): EcoDef | undefined => (kind.startsWith('eco_aquietado_') ? getEco(kind.slice('eco_aquietado_'.length)) : undefined);
export const isEcoFateKind = (kind: string): boolean => ecoOfFateKind(kind) !== undefined;

/** Suma de paquetes. */
export function sumPackages(...ps: (EcoPackage | undefined)[]): Required<EcoPackage> {
  const out = { maxHp: 0, maxKiro: 0, power: 0, defense: 0 };
  for (const p of ps) {
    if (!p) continue;
    out.maxHp += p.maxHp ?? 0;
    out.maxKiro += p.maxKiro ?? 0;
    out.power += p.power ?? 0;
    out.defense += p.defense ?? 0;
  }
  return out;
}

/** Lo que aporta a un compañero ser portador de Ecos: la suma de sus paquetes ampliados. */
export function mateBonusFor(ecos: Record<string, EcoFate> | undefined, hero: Affinity): Required<EcoPackage> {
  const owned = Object.entries(ecos ?? {}).filter(([, f]) => f.fate === 'mate' && f.hero === hero);
  return sumPackages(...owned.map(([id]) => getEco(id)?.mate));
}

/** Resumen de un paquete para las descripciones («+15 vida máx., +2 defensa»). */
export function describePackage(p: EcoPackage): string {
  const out: string[] = [];
  if (p.maxHp) out.push(`+${p.maxHp} de vida máx.`);
  if (p.maxKiro) out.push(`+${p.maxKiro} de kiro máx.`);
  if (p.power) out.push(`+${p.power} de poder`);
  if (p.defense) out.push(`+${p.defense} de defensa`);
  return out.join(', ');
}

// ---------- Técnica «Despertar» de cada Eco ----------

const AWAKEN_EXTRA: Record<string, Partial<TechniqueDef>> = {
  mohoron: { push: 2 },
  alua: { push: 3 },
  cenicorno: { inflict: { status: 'quemadura', turns: 3 } },
  tronante: { inflict: { status: 'aturdido', turns: 1 } },
  marejal: { inflict: { status: 'ralentizado', turns: 3 } },
  lumbrel: { inflict: { status: 'ceguera', turns: 3 } },
  sordal: { inflict: { status: 'vulnerable', turns: 4 } },
};

export const ECO_TECHNIQUES: Record<string, TechniqueDef> = {};

ECOS.forEach((e, i) => {
  const t = i + 1;
  ECO_TECHNIQUES[e.technique] = {
    id: e.technique,
    name: `Despertar: ${e.name}`,
    affinity: null,
    minLevel: 99,
    kiroCost: 10 + t * 2,
    target: { kind: 'burst', radius: 2 },
    damage: { power: 10 + t * 4 },
    selfStatus: { status: 'despertar', turns: 6 },
    description: `Dejas que ${e.name} se asome por ti: un estallido a tu alrededor y ${6} rondas con +poder, +defensa y vida que vuelve. Después, el agotamiento te ralentiza unas rondas.`,
    ...AWAKEN_EXTRA[e.id],
  };
});

// ---------- Textos ----------

const dlg = (id: string, speaker: string, portrait: { kind: 'enemy' | 'npc'; id: string } | undefined, lines: string[]): DialogueDef => ({ id, speaker, lines, ...(portrait ? { portrait } : {}) });

interface EcoText {
  intro: string[];
  p2: string[];
  p3: string[];
  defeat: string[];
  fate: string[];
  self: string[];
  mate: string[];
  free: string[];
}

const TEXTS: Record<string, EcoText> = {
  mohoron: {
    intro: ['Despacio, pequeña. Llevo siglos aquí y aún no he terminado de despertarme.', 'Los del Círculo me llaman a gritos desde arriba. Yo solo quiero que el musgo termine de cubrirlo todo.', 'Si vienes a quitármelo, tendrás que mover una montaña.'],
    p2: ['Mm. Me haces cosquillas. Sigue.'],
    p3: ['Ya está bien. Que el suelo se acuerde de quién lo sostiene.'],
    defeat: ['Qué... ligero. Hacía siglos que no sentía el peso de nada.', 'Haz lo que debas, pequeña. Pero no me dejes solo: el silencio también pesa.'],
    fate: ['Mohorón yace tranquilo, con el musgo creciéndole despacio sobre el caparazón.', 'Su Eco, un resplandor verde que respira, te mira y espera.'],
    self: ['«Pesaré poco en ti. Aprenderás a quedarte quieto cuando todo se mueva.»'],
    mate: ['«Que me lleve quien te cubra la espalda. Es buen sitio para un caparazón.»'],
    free: ['«Gracias por no apurarme. Me quedaré aquí, con el musgo. Si me necesitas, ven despacio.»'],
  },
  alua: {
    intro: ['¡Una visita! Ya casi no recuerdo cómo huele el exterior, ¿sabes?', 'Los de arriba me quieren libre para que sople sin parar. Yo solo quiero que alguien me acompañe a ver el mundo.', '¿Juegas? Si me atrapas, te cuento a dónde voy.'],
    p2: ['¡Ja! Eres lenta... pero no tanto.'],
    p3: ['¡Ahora sí! ¡Que se alborote el aire!'],
    defeat: ['Me atrapaste... ya no sé cómo huir de ti.', 'Si me liberas, volaré. Si me llevas, iré a donde tú vayas. Elige: yo ya me divierto.'],
    fate: ['Alúa se posa en el suelo, con las plumas aún temblando.', 'Su Eco, una ráfaga que no se queda quieta, da vueltas a tu alrededor.'],
    self: ['«¡Genial! Viajaré en tu pecho y soplaré cuando me llames.»'],
    mate: ['«¡Vale! Seré el viento de tu amigo. ¡Pero que me deje asomarme!»'],
    free: ['«¡Libre! ¡Libre! ¡Te veré desde arriba, Custodio!»'],
  },
  cenicorno: {
    intro: ['¡Arrodíllate, pequeña llama, ante la ceniza que te hizo!', 'Los de la campana quieren liberarme para que el mundo arda como yo ardo. Tienen razón en una cosa: nadie me mira sin temblar.', 'Compruébalo.'],
    p2: ['¡Tiemblas! ¡Eso es lo que quería ver!'],
    p3: ['¡Que se encienda hasta el techo!'],
    defeat: ['Me... venciste. Con honor. Eso lo respeto.', 'No me ates como a una bestia. Si me llevas, que sea porque lo mereces; si me sueltas, que se recuerde mi nombre.'],
    fate: ['Cenicorno yace entre brasas que se enfrían, sin bajar la cabeza.', 'Su Eco, una llama alta y orgullosa, espera tu decisión.'],
    self: ['«Llevaré tu nombre en mi llama. Haz que arda con orgullo.»'],
    mate: ['«Tu aliado y yo nos entenderemos. Los orgullosos se reconocen.»'],
    free: ['«Me iré con la frente alta. Y volveré a arder... pero por mi gusto.»'],
  },
  tronante: {
    intro: ['¡¡PEQUEÑA!! ¡¡Por fin alguien con ganas de pelear!!', 'Llevo siglos atrapado entre campanas que no suenan. ¡Qué aburrimiento! Los del Círculo me prometen un trueno que lo rompa todo.', '¡Si quieres salir, rompe esta tormenta conmigo!'],
    p2: ['¡Más rápido! ¡Más fuerte!'],
    p3: ['¡¡QUE TRUENE!!'],
    defeat: ['¡Ja! ¡Qué golpe! Hacía un milenio que no sentía algo así.', 'Llévame o suéltame, pero que sea ya. No sé estar quieto.'],
    fate: ['Tronante resopla, derribado, con chispas aún saltándole del lomo.', 'Su Eco, un relámpago impaciente, tamborilea contra el suelo.'],
    self: ['«¡Sí! ¡Ahora cada paso que des será un trueno!»'],
    mate: ['«¡Tu amigo me va a oír! ¡Y yo a él, que ya era hora!»'],
    free: ['«¡Libre! ¡Voy a hacer ruido por todo el cielo! ¡Gracias, Custodio!»'],
  },
  marejal: {
    intro: ['La marea sube, la marea baja. Y yo sigo aquí, entre las dos.', 'Los del Círculo dicen que liberarme devolverá el mar al mundo. Pero el mar ya está en todas partes, y nadie lo oye.', 'No tengo prisa. Pero tú sí. Veamos qué dura más.'],
    p2: ['Tu paso es firme. Me recuerda al de alguien que ya no está.'],
    p3: ['Que suba el mar. Que se lo lleve todo menos el recuerdo.'],
    defeat: ['Qué calma... gracias.', 'No tengo un deseo. Tengo una tristeza vieja. Si la llevas, pesa; si la sueltas, flota.'],
    fate: ['Marejal se hunde despacio en una poza que antes no estaba.', 'Su Eco, una marea quieta y oscura, te mira desde abajo.'],
    self: ['«Llevarás una marea dentro. A veces subirá. No te ahogues en ella.»'],
    mate: ['«Tu compañero cargará con mi marea. Que no la cargue solo.»'],
    free: ['«Volveré al mar. Gracias por dejarme ir. Nadie lo había hecho.»'],
  },
  lumbrel: {
    intro: ['Qué estrella tan pequeña. ¿Sabes que la luz que te alumbra salió de mí hace mil años?', 'Los del Círculo me ven como una llave. Hōshi me veía como un cuaderno. Tú... aún no sé qué eres.', 'Déjame mirarte de cerca.'],
    p2: ['Interesante. Esto no estaba en ninguno de mis futuros.'],
    p3: ['Entonces que se apague el cielo. Y veamos qué queda.'],
    defeat: ['Qué extraño... ¿esto es perder? Me gusta.', 'Elige: llevarme, soltarme... o preguntarme algo. Pero elige rápido: las estrellas no esperan.'],
    fate: ['Lumbrel flota, entero y dormido, como una estrella a punto de amanecer.', 'Su Eco, un punto de luz con muchos ojos, te observa con curiosidad.'],
    self: ['«Mirarás el mundo con ojos de cometa. A veces dolerá. Siempre será claro.»'],
    mate: ['«Tu compañero será mi ventana. Que se asome con cuidado.»'],
    free: ['«Subiré donde las estrellas. Si miras arriba, guiñaré. ¡Es una promesa!»'],
  },
  sordal: {
    intro: ['...', 'Soy el primero. Y soy el último. Antes de que sonara ninguna campana, yo era el silencio que las precedía.', 'Ōkane me llama «el corazón del Gran Eco». No sé si lo soy. Descúbrelo.'],
    p2: ['Cada golpe tuyo es un sonido. Me gusta.'],
    p3: ['Entonces que el silencio cierre la cámara y no quede nadie para contarlo.'],
    defeat: ['Qué ruido tan... hermoso. Un golpe, un aliento, un latido.', 'Si me liberas, el Gran Eco no despertará completo. Si me llevas, tendrás todo el silencio del mundo para decidir. Elige.'],
    fate: ['Sordal calla, inmenso, bajo una campana que nunca sonó.', 'Su Eco, el más antiguo, no brilla: absorbe la luz a su alrededor y espera.'],
    self: ['«Llevarás el silencio contigo. Aprende a escucharlo antes de hablar.»'],
    mate: ['«Que mi silencio acompañe a quien te acompaña. Lo cuidará mejor que yo.»'],
    free: ['«Me dispersaré en el aire, entre un tañido y otro. Gracias, Custodio.»'],
  },
};

export const ECO_DIALOGUES: Record<string, DialogueDef> = {};
export const ECO_RELICS: Record<string, RelicDef> = {};
export const ECO_NPCS: Record<string, NpcDef> = {};

/** Opciones de la decisión de un Eco (el motor deja solo las posibles con `npc.offer`). */
export const ecoSelfOption = 'sello_yo';
export const ecoFreeOption = 'sello_libre';
export const ecoMateOption = (a: Affinity): string => `sello_${a}`;

for (const e of ECOS) {
  const tx = TEXTS[e.id];
  const bossPortrait = { kind: 'enemy' as const, id: e.bossId };
  const sp = `${e.name}, ${e.epithet}`;
  ECO_DIALOGUES[`${e.id}_intro`] = dlg(`${e.id}_intro`, sp, bossPortrait, tx.intro);
  ECO_DIALOGUES[`${e.id}_fase2`] = dlg(`${e.id}_fase2`, sp, bossPortrait, tx.p2);
  ECO_DIALOGUES[`${e.id}_fase3`] = dlg(`${e.id}_fase3`, sp, bossPortrait, tx.p3);
  ECO_DIALOGUES[`${e.id}_derrota`] = dlg(`${e.id}_derrota`, sp, bossPortrait, tx.defeat);
  ECO_DIALOGUES[`zona_${e.zoneId}_intro`] = dlg(`zona_${e.zoneId}_intro`, `Cámara de ${e.name}`, undefined, [`Una cámara sellada, más antigua que las campanas. Aquí duerme ${e.name}, ${e.epithet}.`, `Quiere: ${e.wish}`]);
  ECO_DIALOGUES[`${ecoFateKind(e.id)}_intro`] = dlg(`${ecoFateKind(e.id)}_intro`, sp, { kind: 'npc', id: ecoFateKind(e.id) }, [...tx.fate, 'Puedes sellarlo en ti, sellarlo en alguien que te acompañe o dejarlo ir.']);
  ECO_DIALOGUES[`${ecoFateKind(e.id)}_after`] = dlg(`${ecoFateKind(e.id)}_after`, sp, { kind: 'npc', id: ecoFateKind(e.id) }, ['Ya has decidido. El Eco ha hablado.']);
  ECO_DIALOGUES[`eco_${e.id}_yo`] = dlg(`eco_${e.id}_yo`, sp, bossPortrait, tx.self);
  ECO_DIALOGUES[`eco_${e.id}_compa`] = dlg(`eco_${e.id}_compa`, sp, bossPortrait, tx.mate);
  ECO_DIALOGUES[`eco_${e.id}_libre`] = dlg(`eco_${e.id}_libre`, sp, bossPortrait, tx.free);
  ECO_RELICS[e.relic] = { id: e.relic, name: `Esencia de ${e.name}`, description: `Lo que ${e.name}, ${e.epithet}, dejó al caer: un resplandor que aún recuerda su forma.` };

  const options: NpcOption[] = [
    {
      id: ecoSelfOption,
      label: `Sellar a ${e.name} en ti`,
      description: `${describePackage(e.gift)} y la técnica «Despertar: ${e.name}» (estallido y unas rondas de poder; luego, agotamiento). Capacidad: ${ECO_CAPACITY} Ecos.`,
      gains: [{ kind: 'ecoFate', fate: 'self' }],
    },
    ...AFFINITIES.map((a): NpcOption => ({
      id: ecoMateOption(a),
      label: `Sellar a ${e.name} en ${HEROES[a].name}`,
      description: `${HEROES[a].name} será su portador: cuando te acompañe tendrá ${describePackage(e.mate)}.`,
      gains: [{ kind: 'ecoFate', fate: a }],
    })),
    {
      id: ecoFreeOption,
      label: `Liberar a ${e.name}`,
      description: `Se va libre. Recibes ${describePackage(e.freed)} y, en el desenlace, su ayuda.`,
      gains: [{ kind: 'ecoFate', fate: 'free' }],
    },
  ];
  ECO_NPCS[ecoFateKind(e.id)] = { id: ecoFateKind(e.id), name: `${e.name} aquietado`, kindLabel: 'Eco Primordial', introId: `${ecoFateKind(e.id)}_intro`, afterId: `${ecoFateKind(e.id)}_after`, options };
}

/** Eco concretos que lleva el protagonista y de qué le sirve a cada compañero (para el menú). */
export function ecosCarriedBy(ecos: Record<string, EcoFate> | undefined, who: 'self' | Affinity): EcoDef[] {
  return Object.entries(ecos ?? {})
    .filter(([, f]) => (who === 'self' ? f.fate === 'self' : f.fate === 'mate' && f.hero === who))
    .map(([id]) => getEco(id))
    .filter((e): e is EcoDef => !!e);
}
