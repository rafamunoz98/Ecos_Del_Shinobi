import type { DialogueDef, Gain, NoteDef, NpcDef, NpcOption, RelicDef } from './story';

/*
 * Historia de la campaña larga (Hito 8.1): los diálogos de las Campanas III a VIII y del Badajo Mayor, la llegada a cada zona,
 * las reliquias (fragmentos de la campana mayor), los maestros de cada zona y las notas que se encuentran por el camino.
 *
 * El hilo: la Noche de las Mil Campanas la provocó Ōkane, primer Custodio del Umbral, al tañer la campana mayor para «despertar»
 * lo que el sello dormía. La campana se partió en nueve badajos que repartió entre sus Campanas; cada uno ata a quien lo lleva a
 * un Eco Primordial. Reunidos de nuevo bajo el Campanario, harían sonar la campana y liberarían a los Ecos de golpe.
 */

const dlg = (id: string, speaker: string, portraitId: string | null, lines: string[]): DialogueDef => ({
  id,
  speaker,
  lines,
  ...(portraitId ? { portrait: { kind: 'enemy' as const, id: portraitId } } : {}),
});

/** Los cuatro diálogos de un jefe: presentación, fase 2, fase 3 y derrota. */
function bossDialogues(slug: string, boss: string, name: string, intro: string[], p2: string[], p3: string[], defeat: string[]): Record<string, DialogueDef> {
  return {
    [`${slug}_intro`]: dlg(`${slug}_intro`, name, boss, intro),
    [`${slug}_fase2`]: dlg(`${slug}_fase2`, name, boss, p2),
    [`${slug}_fase3`]: dlg(`${slug}_fase3`, name, boss, p3),
    [`${slug}_derrota`]: dlg(`${slug}_derrota`, name, boss, defeat),
  };
}

export const CAMPAIGN_DIALOGUES: Record<string, DialogueDef> = {
  ...bossDialogues(
    'kagaribi',
    'kagaribi_pira_muda',
    'Kagaribi, la Pira Muda',
    [
      'Otro Custodio que huele a campana ajena. Aquí todo huele a humo: yo misma encendí este santuario.',
      'Mi aldea tenía una campana que gritaba cada noche. La callé con fuego. Desde entonces el fuego es lo único que no me contesta.',
      'Si vienes a apagarlo, tendrás que apagarme a mí.',
    ],
    ['¿Sientes el calor? No es mío: es de la pira que dormía bajo mis pies. Se ha despertado.'],
    ['¡Ardan, hijas de la brasa! Que no quede nada que pueda sonar.'],
    [
      'Se apaga... al fin algo se apaga. Qué silencio tan cálido.',
      'Llévate mi brasa. Guarda un trozo de la campana mayor: Ōkane nos repartió los nueve trozos la noche en que todo sonó.',
      'Donde la tormenta vive bajo la piedra, Raikō no oye nada. No intentes razonar con él: dale tiempo.',
    ],
  ),
  ...bossDialogues(
    'raiko',
    'raiko_el_sordo',
    'Raikō, el Sordo',
    [
      'No oigo tu voz, Custodio. Oigo tus pasos en la roca: pesan.',
      'Hace años un trueno me vació los oídos y me llenó la cabeza de silencio. Ōkane me prometió que la campana mayor me devolvería el sonido.',
      'Nadie me ha devuelto nada aún. Hazlo tú: dame un golpe que se oiga.',
    ],
    ['¡Ahí! Eso sí lo he sentido. ¡Otra vez!'],
    ['¡Tormenta, entra en mí! ¡Que el mundo entero tiemble hasta que lo oiga!'],
    [
      'Qué raro... un zumbido. ¿Eso era un trueno? Es hermoso.',
      'Toma mi tímpano. Ya no lo necesito: lo que buscaba no estaba en la campana, estaba en el golpe.',
      'Cuidado con la marea negra. Gyōkō ya no bebe agua: bebe lo que le quede a quien lo mire.',
    ],
  ),
  ...bossDialogues(
    'gyoko',
    'gyoko_marea_negra',
    'Gyōkō, Espada de la Marea Negra',
    [
      'Un Custodio de pie en mi marea. Qué raro: suelen llegar arrastrándose.',
      'Mi espada se llama Colmillo y no tiene vaina: bebe. Bebió a mis maestros, a mi aprendiz y a mi nombre. Aún tiene sed.',
      'Dale tu kiro, Custodio. Y si te sobra, la vida.',
    ],
    ['Mmm... tienes buen sabor. Hacía tiempo que nadie me sabía a algo.'],
    ['La marea sube. Y lo que sube, arrastra.'],
    [
      'La sed... se va. Ya no recuerdo qué sabía a algo.',
      'Rompe el Colmillo: no le dejes beber a nadie más. Su trozo de campana es tuyo.',
      'En el Observatorio vive Hōshi. Ella lo ve todo, también lo que no ha pasado aún. No intentes sorprenderla.',
    ],
  ),
  ...bossDialogues(
    'hoshi',
    'hoshi_la_observadora',
    'Hōshi, la Observadora',
    [
      'Te vi llegar hace siete sectores. Y cuando cruzaste el canal, y cuando dudaste al pie de esta torre.',
      'Mis lentes ven las estrellas apagarse y los caminos que no tomaste. Tú eres un camino que aún no sé leer.',
      'Es raro. Me gusta.',
    ],
    ['Veo tres futuros en los que caes. Y uno en el que no. Qué terco.'],
    ['Que caiga el cielo entonces. Ya lo he visto: sé exactamente dónde pisarás.'],
    [
      'No lo vi... qué maravilla.',
      'Llévate mi lente. Si miras por ella ves lo que es, no lo que será: es más duro, pero más justo.',
      'Ōkane lleva siglos mirando el mismo futuro: la campana mayor, sonando. Yo lo vi también, y por eso me uní. Quizá me equivoqué de futuro.',
    ],
  ),
  ...bossDialogues(
    'kukyo',
    'kukyo_tanido_ausente',
    'Kūkyo, el Tañido Ausente',
    [
      '...',
      'Aquí no suena nada. Lo borré todo para que nada pudiera sonar mal.',
      'Tampoco tú, Custodio. Silencio.',
    ],
    ['Ni un solo sonido. Te estás quedando sin fuerzas.'],
    ['Que se haga el vacío.'],
    [
      'Un ruido... mi corazón. Había olvidado que sonaba.',
      'Llévate mi badajo. Que suene donde yo no supe.',
      'Sube a la cumbre: Kogarashi guarda el último camino. Y dile... dile que aún oigo el viento.',
    ],
  ),
  ...bossDialogues(
    'kogarashi',
    'kogarashi_viento_desnudo',
    'Kogarashi, el Viento Desnudo',
    [
      'Has subido hasta la Cumbre Sorda con las botas heladas y la cabeza clara. Eso lo respeto.',
      'Yo era un monje de la ventisca. Escuchaba al viento hasta que dijo mi nombre, y se llevó el resto.',
      'No te odio. Pero la cumbre solo tiene sitio para uno de los dos.',
    ],
    ['El viento te reconoce. Ya no te quiere en pie.'],
    ['¡Tormenta blanca! ¡Que nada se oiga, que nada se vea!'],
    [
      'Qué calor... hacía siglos que no sentía nada tan cálido como perder.',
      'Toma la escarcha. Ōkane espera arriba, en el Campanario, con la campana mayor. Las otras ocho ya han sonado.',
      'No sé si podrás detenerlo. Tampoco sé si debes.',
    ],
  ),
  ...bossDialogues(
    'okane',
    'okane_badajo_mayor',
    'Ōkane, el Badajo Mayor',
    [
      'Ocho badajos, ocho Campanas silenciadas. Y tú los has ido recogiendo como quien recoge migas de pan.',
      'Yo toqué la campana mayor la Noche de las Mil Campanas. No quise romper el sello: quise despertar lo que el sello dormía. El mundo estaba dormido, Custodio.',
      'Ahora los Ecos esperan a que suene la última campana. Y la última campana soy yo.',
    ],
    ['¡Oye! ¡Oye cómo el Campanario responde a mi nombre!'],
    ['Un golpe más. Uno solo, y el mundo suena de nuevo.'],
    [
      'Pesa... el badajo pesa. Qué ligero estuve cuando lo toqué por primera vez.',
      'Los nueve trozos están en tus manos. La campana mayor aguarda sobre nosotros, entera, a que alguien decida qué hacer con su voz.',
    ],
  ),

  // ---------- Llegada a cada zona (se muestra la primera vez) ----------
  zona_ceniza_intro: {
    id: 'zona_ceniza_intro',
    speaker: 'Santuario de Ceniza',
    lines: ['El aire sabe a leña quemada. Los faroles de los Custodios son ahora braseros y de las campanas solo quedan manchas negras en las paredes.', 'Alguien mantiene todo esto ardiendo a propósito.'],
  },
  zona_canteras_intro: {
    id: 'zona_canteras_intro',
    speaker: 'Canteras del Trueno Mudo',
    lines: ['Las vetas de la roca brillan con una luz amarilla que parpadea. Hay relámpagos bajo tus pies, y ni uno solo hace ruido.', 'Los mineros que quedan no oyen nada. Los que oyen, ya no están.'],
  },
  zona_marea_intro: {
    id: 'zona_marea_intro',
    speaker: 'Santuario de la Marea Negra',
    lines: ['Canales de agua oscura recorren el santuario. No reflejan el cielo; reflejan lo que querrías ser.', 'En algún lugar, una espada espera su turno para beber.'],
  },
  zona_observatorio_intro: {
    id: 'zona_observatorio_intro',
    speaker: 'Observatorio Roto',
    lines: ['Telescopios de latón apuntan a un cielo que ya no está. Las lentes agrietadas siguen tus pasos aunque nadie las mueva.', 'Aquí alguien lleva mucho tiempo mirando. Y ya te ha visto.'],
  },
  zona_yermo_intro: {
    id: 'zona_yermo_intro',
    speaker: 'Yermo de las Mil Campanas',
    lines: ['Mil campanas yacen derribadas sobre la ceniza, cada una con el badajo arrancado. Es aquí donde sonaron aquella Noche.', 'No oyes nada: ni tus pasos, ni el viento. Solo la certeza de que algo te escucha a ti.'],
  },
  zona_cumbre_intro: {
    id: 'zona_cumbre_intro',
    speaker: 'Cumbre Sorda',
    lines: ['La ventisca ruge sin hacer ruido y el hielo cruje sin sonar. Más arriba, entre las nubes, se adivina la torre del Campanario.', 'Quien llega hasta aquí ya no tiene vuelta atrás.'],
  },
  zona_campanario_intro: {
    id: 'zona_campanario_intro',
    speaker: 'Campanario Hueco',
    lines: ['La gran torre del Círculo late como un corazón de bronce. Cada piso es un anillo más cerca de la campana mayor.', 'Los ocho badajos que llevas vibran a la vez. El noveno espera arriba.'],
  },
};

export const CAMPAIGN_RELICS: Record<string, RelicDef> = {
  brasa_de_la_pira: {
    id: 'brasa_de_la_pira',
    name: 'Brasa de la Pira',
    description: 'Una brasa que no se apaga, con un trozo de la campana mayor dentro. Recuerdo de Kagaribi. (Badajo III)',
  },
  timpano_de_raiko: {
    id: 'timpano_de_raiko',
    name: 'Tímpano de Raikō',
    description: 'Un disco de bronce que aún vibra con un trueno que nadie oyó. Recuerdo de Raikō. (Badajo IV)',
  },
  fragmento_del_colmillo: {
    id: 'fragmento_del_colmillo',
    name: 'Fragmento del Colmillo',
    description: 'La punta de una espada que bebía. Guarda un trozo de la campana mayor. Recuerdo de Gyōkō. (Badajo V)',
  },
  lente_de_hoshi: {
    id: 'lente_de_hoshi',
    name: 'Lente de Hōshi',
    description: 'Una lente de cristal con un trozo de la campana mayor engarzado: enseña lo que es, no lo que será. (Badajo VI)',
  },
  badajo_de_kukyo: {
    id: 'badajo_de_kukyo',
    name: 'Badajo de Kūkyo',
    description: 'Un badajo que nunca llegó a sonar. Pesa más que ningún otro. (Badajo VII)',
  },
  escarcha_de_kogarashi: {
    id: 'escarcha_de_kogarashi',
    name: 'Escarcha de Kogarashi',
    description: 'Un cristal de hielo con un trozo de la campana mayor congelado dentro. (Badajo VIII)',
  },
  badajo_mayor: {
    id: 'badajo_mayor',
    name: 'Badajo Mayor',
    description: 'El badajo de la campana mayor: el que lo tañó todo la Noche de las Mil Campanas. (Badajo IX)',
  },
};

// ---------- Maestros de cada zona ----------

const g = (...gains: Gain[]): Gain[] => gains;

/** Las cuatro lecciones de un maestro, escaladas por zona (`t` = 1 en Ceniza, hasta 6 en el Campanario). */
function lessons(t: number): NpcOption[] {
  return [
    { id: 'filo', label: 'Filo del Maestro', description: `+${1 + Math.ceil(t / 2)} de poder.`, gains: g({ kind: 'power', amount: 1 + Math.ceil(t / 2) }) },
    { id: 'respiracion', label: 'Respiración profunda', description: `+${4 + t * 2} de kiro máximo.`, gains: g({ kind: 'maxKiro', amount: 4 + t * 2 }) },
    {
      id: 'corteza',
      label: 'Piel templada',
      description: `+${1 + Math.floor(t / 2)} de defensa y +${6 + t * 2} de vida máxima.`,
      gains: g({ kind: 'defense', amount: 1 + Math.floor(t / 2) }, { kind: 'maxHp', amount: 6 + t * 2 }),
    },
    { id: 'leccion', label: 'Lección adelantada', description: 'Aprendes una técnica avanzada de tu afinidad que aún no conozcas (si queda alguna).', gains: g({ kind: 'advancedTechnique' }) },
  ];
}

interface MasterSpec {
  id: string;
  name: string;
  floor: number;
  tier: number;
  intro: string[];
  after: string;
  style: { robe: [string, string]; trim: string; head: 'hood' | 'hat' | 'bandana' | 'spiky' | 'long' | 'bald' | 'eboshi'; weapon: string; glow: string; gear?: string; hair?: string; mask?: string; scarf?: string };
}

const MASTERS: MasterSpec[] = [
  { id: 'maestra_kasumi', name: 'Maestra Kasumi', floor: 18, tier: 1, intro: ['Cenizas, Custodio. Yo las barro cada día y cada día vuelven.', 'Nadie sale de aquí igual que entró; yo solo ayudo a que salga mejor.'], after: 'Eso es todo lo que puedo darte. El fuego del fondo no perdona dudas.', style: { robe: ['#b4663a', '#5a2a14'], trim: '#ffd36a', head: 'hood', weapon: 'torch', glow: '#ff9a4d', gear: '#3a2a22', mask: '#d8cdb8' } },
  { id: 'maestro_gensai', name: 'Maestro Gensai', floor: 25, tier: 2, intro: ['Aquí no se oye nada, y por eso aprendes a leer la piedra. Los truenos se sienten en la planta de los pies.', 'Te enseño una cosa. Elige la que te haga falta, no la que te guste.'], after: 'Ya tienes mi lección. Siente el suelo antes de cada paso.', style: { robe: ['#6c6f7c', '#33353f'], trim: '#d6b04a', head: 'bald', weapon: 'hammer', glow: '#ffe46a' } },
  { id: 'maestra_shiona', name: 'Maestra Shiona', floor: 32, tier: 3, intro: ['El agua negra no miente: te devuelve lo que llevas dentro.', 'Si has llegado hasta aquí con algo que ocultar, ya lo sabe. Elige qué dejas atrás.'], after: 'La marea ya se llevó lo que tenía que llevarse.', style: { robe: ['#2f5f6a', '#122a32'], trim: '#7ff0e0', head: 'hood', weapon: 'harpoon', glow: '#5fe0d0', gear: '#1d3b44', mask: '#14262c' } },
  { id: 'maestro_tenkai', name: 'Maestro Tenkai', floor: 40, tier: 4, intro: ['Observo las estrellas que sobreviven. Hay pocas, y todas apuntan hacia ti.', 'No sé qué significa. Pero sé enseñarte a no desperdiciar lo que traes.'], after: 'Ya has recibido tu parte. Mira arriba, de vez en cuando.', style: { robe: ['#4a3f8a', '#1c1640'], trim: '#ffe9a8', head: 'eboshi', weapon: 'orb', glow: '#c79cff', gear: '#2a2358' } },
  { id: 'maestra_rurikawa', name: 'Maestra Rurikawa', floor: 48, tier: 5, intro: ['En el Yermo no suena nada, y por eso mis lecciones se oyen con más claridad.', 'Cuando todo calla, solo queda lo que sabes hacer. Veamos qué quieres saber hacer mejor.'], after: 'Se acabó. Lo demás, sin ruido.', style: { robe: ['#b9b6a4', '#6a675a'], trim: '#a2382a', head: 'hood', weapon: 'staff', glow: '#e8e2d0', gear: '#8a8777', mask: '#efe6d0' } },
  { id: 'maestro_hakuun', name: 'Maestro Hakuun', floor: 56, tier: 6, intro: ['Nubes blancas, cumbres sordas. Yo era un monje y ahora soy un eco de lo que fui.', 'Pero aún sé enseñar. A los que suben tan alto, siempre.'], after: 'Aire frío y mente clara. Eso es todo.', style: { robe: ['#e8eef4', '#9aaabb'], trim: '#5a7a9a', head: 'bald', weapon: 'staff', glow: '#e6f6ff' } },
  { id: 'maestra_ultima', name: 'Maestra Tsuzura', floor: 64, tier: 7, intro: ['Última maestra antes de la campana mayor. No te enseñaré a vencer a Ōkane: nadie sabe cómo.', 'Pero sí a llegar a él entero. Elige.'], after: 'Que la campana te encuentre de pie.', style: { robe: ['#7a6244', '#33271a'], trim: '#ffd36a', head: 'hat', weapon: 'bellstaff', glow: '#ffd36a', gear: '#4a3822' } },
];

export const CAMPAIGN_NPCS: Record<string, NpcDef> = {};
export const MASTER_STYLES: Record<string, MasterSpec['style']> = {};
export const CAMPAIGN_NPC_BY_FLOOR: Record<number, string> = {};

for (const m of MASTERS) {
  CAMPAIGN_DIALOGUES[`${m.id}_intro`] = { id: `${m.id}_intro`, speaker: m.name, portrait: { kind: 'npc', id: m.id }, lines: m.intro };
  CAMPAIGN_DIALOGUES[`${m.id}_after`] = { id: `${m.id}_after`, speaker: m.name, portrait: { kind: 'npc', id: m.id }, lines: [m.after] };
  CAMPAIGN_NPCS[m.id] = { id: m.id, name: m.name, kindLabel: 'Maestro', introId: `${m.id}_intro`, afterId: `${m.id}_after`, options: lessons(m.tier) };
  MASTER_STYLES[m.id] = m.style;
  CAMPAIGN_NPC_BY_FLOOR[m.floor] = m.id;
}

/** Altares del Eco Roto de las zonas nuevas (los maestros ocupan sus propios sectores). */
for (const floor of [16, 23, 30, 34, 38, 42, 46, 50, 54, 58, 62, 67]) CAMPAIGN_NPC_BY_FLOOR[floor] = 'altar_eco_roto';

// ---------- Notas de lectura opcional ----------

const note = (id: string, floor: number, title: string, text: string): NoteDef => ({ id, floor, title, text });

export const CAMPAIGN_NOTES: Record<string, NoteDef> = Object.fromEntries(
  [
    note('brasas_de_hotaru', 14, 'Inventario de un santuario', 'Cien faroles, cuarenta campanillas, dos barriles de aceite. Entre los faroles, uno que nadie encendió y no se apaga. Lo llaman el Candil de Kagaribi.'),
    note('pira_viva', 16, 'Lo que arde', 'El fuego de este santuario no consume la madera: consume el sonido. Quien se acerca demasiado deja de oír su propia voz. Algunos creen que es una bendición.'),
    note('cartilla_minera', 22, 'Cartilla del minero', 'Regla primera: golpea la roca dos veces. Si la segunda no contesta, no sigas. Regla segunda: si oyes un trueno, ya es tarde. Regla tercera: nadie en las canteras oye ya truenos.'),
    note('carta_raiko', 24, 'Carta a un maestro', 'Maestro: llevo tres lunas sin oír, y aun así la roca me habla. Siento cada golpe del martillo en los dientes. Ōkane dice que la campana mayor me devolverá el oído. Ya no sé si quiero.'),
    note('bitacora_marea', 29, 'Bitácora del santuario', 'Marea alta al amanecer. La compuerta tres no cierra. El agua trae algo con ella: huele a hierro y a mar. En el fondo del canal se ve una espada que ninguna corriente mueve.'),
    note('colmillo', 31, 'Sobre el Colmillo', 'Gyōkō no la forjó: la encontró. Dicen que la espada eligió a su portador y que el portador, al revés, no eligió nada. Se alimenta del que la mira demasiado tiempo.'),
    note('cuaderno_astral', 37, 'Cuaderno de observación', 'Noche nítida. Las estrellas están donde deben, salvo una: la que no pertenece a ninguna constelación y que parpadea siempre que alguien baja a las cámaras. Anoto su posición. Cambia cada noche.'),
    note('hoshi_lente', 40, 'La Observadora', 'Quien mira a través de las lentes del Observatorio ve, durante un instante, lo que va a ocurrir. Hōshi lleva años sin apartar la vista. Dicen que ya no recuerda cómo es mirar sin saber.'),
    note('piedra_del_yermo', 45, 'Piedra del Yermo', 'Aquí cayeron las mil campanas. Cada una con su badajo cortado de cuajo. Las campanas siguen donde cayeron; los badajos, no.'),
    note('kukyo_silencio', 49, 'El que borró el sonido', 'Kūkyo dejó de hablar hace un año. Al principio fue una promesa; luego, una costumbre; al final, un vacío. Hay quien dice que su silencio no es ausencia de ruido sino la presencia de algo que escucha.'),
    note('cumbre_monje', 53, 'Diario del monje', 'Subimos doce. Quedamos siete. El viento aquí no sopla: pregunta. Y cuando uno contesta, ya no baja.'),
    note('hielo_tenaz', 57, 'Inscripción en el hielo', 'Quien sube a la Cumbre Sorda busca la campana mayor. Quien baja de ella no busca ya nada. Los que se quedan, escuchan.'),
    note('campanario_rezo', 61, 'Rezo del Campanario', 'Nueve badajos, nueve Campanas, un solo tañido. Cuando los nueve vuelvan a la campana mayor, sonará la Noche entera de golpe y los Ecos serán libres. Eso, o la campana se rompe.'),
    note('okane_diario', 65, 'Diario de Ōkane', 'Los Custodios sellaron a los Ecos para proteger al mundo. Nunca preguntaron si los Ecos querían ser protegidos. Yo sí pregunté. Y me contestaron.'),
    note('ultimo_peldano', 68, 'El último peldaño', 'Aquí acaba la escalera. Más arriba solo queda la campana mayor y quien la custodia. Quien suba, que decida antes qué hacer con su voz.'),
  ].map((n) => [n.id, n]),
);
