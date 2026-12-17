import type { EcoFate, GameState, HeroId } from '../core/types';
import { ECOS } from './ecos';
import { HEROES } from './heroes';
import { QUESTS, questBook } from './quests';

/*
 * Desenlaces (Hito 8.5). Tras vencer a Ōkane, la Campana Mayor espera sobre el Campanario a que alguien decida qué hacer con su voz.
 * Hay cinco finales; lo que has hecho por el camino (qué hiciste con cada Eco, a quién reclutaste, qué encargos cumpliste) abre
 * o cierra los más difíciles. El final «Tañido» no se decide con una opción: hace despertar al Gran Eco y hay que vencerlo.
 *
 *   silencio  · Romper la campana        siempre
 *   tanido    · Tañer la campana         siempre; lanza el combate final contra el Gran Eco
 *   portador  · Sellar su voz en ti      con al menos 1 Eco sellado en ti
 *   armonia   · Devolver la voz           con al menos 3 Ecos liberados
 *   alba      · El final verdadero       los 7 Ecos decididos y 4 o más liberados, los 4 compañeros y 8 encargos cobrados
 */

export type EndingId = 'silencio' | 'tanido' | 'portador' | 'armonia' | 'alba';
export const ENDING_ORDER: readonly EndingId[] = ['silencio', 'portador', 'armonia', 'alba', 'tanido'];

/** Lo que el desenlace necesita saber de la partida. */
export interface EndingFacts {
  hero: HeroId;
  heroes: readonly HeroId[];
  sealedSelf: number;
  sealedMate: number;
  freed: number;
  decided: number;
  questsDone: number;
  companion: HeroId | null;
  level: number;
  perks: readonly string[];
}

export function endingFacts(s: Pick<GameState, 'player' | 'world' | 'companion'>): EndingFacts {
  const fates: EcoFate[] = Object.values(s.player.ecos ?? {});
  const w = s.world;
  return {
    hero: s.player.hero,
    heroes: w?.heroes ?? [],
    sealedSelf: fates.filter((f) => f.fate === 'self').length,
    sealedMate: fates.filter((f) => f.fate === 'mate').length,
    freed: fates.filter((f) => f.fate === 'freed').length,
    decided: fates.length,
    questsDone: w ? Object.values(questBook(w)).filter((q) => q.status === 'done').length : 0,
    companion: s.companion?.hero ?? null,
    level: s.player.level,
    perks: w?.perks ?? [],
  };
}

export const ALBA_RULES = { ecos: ECOS.length, freed: 4, heroes: 4, quests: 8 } as const;

/** ¿Se puede elegir este desenlace ahora? Si no, `reason` dice qué falta. */
export function endingAvailable(id: EndingId, f: EndingFacts): { ok: boolean; reason?: string } {
  switch (id) {
    case 'silencio':
    case 'tanido':
      return { ok: true };
    case 'portador':
      return f.sealedSelf >= 1 ? { ok: true } : { ok: false, reason: 'Necesitas llevar al menos un Eco sellado en ti.' };
    case 'armonia':
      return f.freed >= 3 ? { ok: true } : { ok: false, reason: `Necesitas haber liberado al menos 3 Ecos (llevas ${f.freed}).` };
    case 'alba': {
      const missing: string[] = [];
      if (f.decided < ALBA_RULES.ecos) missing.push(`decidir el destino de los 7 Ecos (${f.decided}/7)`);
      if (f.freed < ALBA_RULES.freed) missing.push(`liberar 4 o más Ecos (${f.freed})`);
      if (f.heroes.length < ALBA_RULES.heroes) missing.push(`reunir a tus 4 compañeros (${f.heroes.length}/4)`);
      if (f.questsDone < ALBA_RULES.quests) missing.push(`cobrar 8 encargos (${f.questsDone}/8)`);
      return missing.length === 0 ? { ok: true } : { ok: false, reason: `Falta: ${missing.join('; ')}.` };
    }
  }
}

export interface EndingDef {
  id: EndingId;
  title: string;
  /** La opción en la Campana Mayor. */
  option: { label: string; description: string };
  /** Cómo se cuenta (líneas del diálogo final). */
  core: string[];
  /** Tono del epílogo de los compañeros. */
  tone: 'luz' | 'sombra' | 'quietud';
  /** La frase de la tarjeta final. */
  card: string;
}

export const ENDINGS: Record<EndingId, EndingDef> = {
  silencio: {
    id: 'silencio',
    title: 'El Silencio',
    option: { label: 'Romper la campana', description: 'Destruyes la Campana Mayor con el Badajo Mayor. Los Ecos vuelven a dormir y nadie podrá despertarlos. Disponible siempre.' },
    core: [
      'Alzas el Badajo Mayor con las dos manos. Ōkane, de rodillas, no te detiene: te mira como quien mira acabarse una canción larga.',
      'El golpe parte la campana de arriba abajo. No suena: se deshace en una lluvia de bronce que cae sobre el Campanario sin una sola nota.',
      'Los Ecos Primordiales, donde quiera que estén, dejan de mirar hacia arriba. Se acuestan. Es un sueño profundo y sin llamada.',
      'Hotaru despierta una mañana sin oír la campana de siempre. Tardan días en darse cuenta de que lo que echan de menos es el miedo.',
    ],
    tone: 'quietud',
    card: 'La campana ya no puede sonar. El mundo duerme tranquilo.',
  },
  tanido: {
    id: 'tanido',
    title: 'El Tañido',
    option: { label: 'Tañer la campana', description: 'Haces sonar la Campana Mayor: los Ecos que aún sigan sellados se funden en el Gran Eco y hay que vencerlo. Si ganas, la voz de la campana es tuya. Disponible siempre; combate final.' },
    core: [
      'Tomas el badajo y lo lanzas contra el bronce. La campana suena por primera vez desde la Noche de las Mil Campanas, y suena entera.',
      'Los Ecos que aún estaban atados se arrancan de donde duermen y se funden bajo el Campanario: el Gran Eco abre sus muchos ojos.',
      'Lo venciste. Cuando su voz se rompe, el sonido que queda no tiene dueño... y lo recoges tú.',
      'Ahora el Círculo de la Campana Hueca tiene un décimo miembro. No lleva máscara. No la necesita.',
    ],
    tone: 'sombra',
    card: 'La campana suena y obedece. Ōkane tuvo un sucesor.',
  },
  portador: {
    id: 'portador',
    title: 'El Portador',
    option: { label: 'Sellar su voz en ti', description: 'Atas la voz de la Campana Mayor a los Ecos que ya llevas en ti: te conviertes en su portador y en el nuevo Custodio. Requiere al menos 1 Eco sellado en ti.' },
    core: [
      'Apoyas la mano sobre el bronce. Los Ecos que llevas dentro responden, uno a uno, como brasas a las que sopla alguien paciente.',
      'La voz de la campana baja por tus brazos y se acomoda junto a las suyas. Duele con la calma de lo inevitable.',
      'Ōkane te mira: «Así empezó todo. Un Custodio que prefirió llevarlo él solo».',
      'Pero esta vez no hay secreto ni hambre. Hay alguien que sabe cuánto pesa, y lo lleva sin pedir a nadie que lo mire.',
    ],
    tone: 'quietud',
    card: 'La voz de la campana late ahora dentro de ti. Eres el nuevo Custodio.',
  },
  armonia: {
    id: 'armonia',
    title: 'La Armonía',
    option: { label: 'Devolver la voz', description: 'Dejas que los Ecos que liberaste hagan sonar la campana a su manera, sin cadenas. Requiere haber liberado al menos 3 Ecos.' },
    core: [
      'No tocas la campana. Te apartas, y los Ecos que liberaste suben por la torre como niños que conocen el camino.',
      'Cada uno toca una nota: la del viento, la del agua, la de la roca, el trueno, la brasa, la lente, el silencio. Nadie manda: se escuchan.',
      'La campana suena entera, sin rabia. Ōkane llora sin llorar: esto es lo que quiso oír desde el principio.',
      'Los Ecos no se marchan. Se quedan en las cumbres, en las canteras y en las ruinas, y cuando alguien los llama, contestan.',
    ],
    tone: 'luz',
    card: 'La campana suena y nadie le teme. Los Ecos cantan libres.',
  },
  alba: {
    id: 'alba',
    title: 'El Alba',
    option: { label: 'Dejar que amanezca', description: 'El final verdadero: los 7 Ecos decididos y 4 o más liberados, tus 4 compañeros a tu lado y 8 encargos cobrados. Todos suenan juntos.' },
    core: [
      'Subís juntos las escaleras del Campanario: tú, los compañeros que reuniste en el camino, y los Ecos que decidiste no encerrar.',
      'Ōkane está en el último peldaño, con el badajo a los pies. «No sé si me perdonarás». «Hoy no hace falta», le contestas, y le tiendes la mano.',
      'La Campana Mayor suena una vez. No manda ni llama: avisa. Y en el valle, las aldeas, los mineros, los monjes del hielo y los pescadores de la marea levantan la cabeza al mismo tiempo.',
      'Amanece sobre Hotaru. El tablón está lleno de papeles nuevos y la posada, de gente que vuelve. El resto de la historia ya no la escribe la campana.',
    ],
    tone: 'luz',
    card: 'La Noche de las Mil Campanas, por fin, ha terminado.',
  },
};

export const getEnding = (id: string): EndingDef | undefined => (Object.hasOwn(ENDINGS, id) ? ENDINGS[id as EndingId] : undefined);

const HERO_EPILOGUE: Record<HeroId, Record<EndingDef['tone'], string>> = {
  marea: {
    luz: 'Mizuna abre una casa de curación en Hotaru: «Ahora sí sé por qué peleaba».',
    quietud: 'Mizuna vuelve a curar sin prisa a quien llega. Dice que el silencio también cura.',
    sombra: 'Mizuna te mira desde lejos y no te sigue: «Lo que suena así no se cura con agua».',
  },
  rayo: {
    luz: 'Tōma pide un duelo amistoso cada primavera. Aún le debes la revancha.',
    quietud: 'Tōma duerme por fin sin vigilar. Se ríe cuando alguien le pregunta por qué.',
    sombra: 'Tōma te desafía una última vez. Esta vez no sonríe: apunta a matar.',
  },
  ascua: {
    luz: 'Jūrō cuida el fuego de la plaza. Habla poco; su fuego, mucho, y ahora calienta a todos.',
    quietud: 'Jūrō deja de arder: enciende una vela cada noche y la deja consumirse sola.',
    sombra: 'Jūrō apaga su fuego sin decir palabra. «Callado, como siempre».',
  },
  piedra: {
    luz: 'Momoka construye un muro nuevo en las Raíces con piedra de campana: «Este aguanta cien años... y se puede cruzar».',
    quietud: 'Momoka afianza la losa del Umbral por última vez y se sienta encima a descansar.',
    sombra: 'Momoka sostiene la losa contra ti: «Si pasas, será por encima de mí».',
  },
  vendaval: {
    luz: 'Ren reparte cartas por todos los valles. Dice que la campana por fin le trae noticias a él.',
    quietud: 'Ren corre por los tejados sin rumbo, con las gafas de vuelo en la frente.',
    sombra: 'Ren sale volando sin avisar. No vuelve a la posada.',
  },
  gondai: {
    luz: 'Gōdai entrena a los niños de Hotaru al amanecer: «¡Cuatrocientos uno, y mañana, cuatrocientos dos!».',
    quietud: 'Gōdai entrena en silencio, por una vez sin contar los golpes. Se ríe solo.',
    sombra: 'Gōdai se planta ante ti, sin sonreír: «Tu camino es otro. El mío es no moverme de aquí».',
  },
  raizo: {
    luz: 'Raizō planta un herrero en la plaza de Hotaru y lo atiende él mismo. Sus «hijos» (los puños) ahora forjan.',
    quietud: 'Raizō duerme tres días seguidos. Después se levanta, se estira y pide comer por diez.',
    sombra: 'Raizō cruza los brazos sin apartarse del pasillo: «Para pasar por aquí, primero aguanta mi golpe».',
  },
  hanae: {
    luz: 'Hanae abre una casa de curación y de juego, en ese orden y a medias. Nadie sale peor de lo que entró.',
    quietud: 'Hanae reparte curas sin cobrar y se queda mirando una baraja sin tocarla. Por primera vez no apuesta.',
    sombra: 'Hanae baraja con parsimonia: «Esta mano la pierdes. Y no la curo».',
  },
  kozan: {
    luz: 'Kōzan escribe por fin su libro, aunque el sapo se queja de que el final no es suyo. Mucha gente lo lee.',
    quietud: 'Kōzan se sienta con el sapo junto al pozo de Hotaru y le cuenta chistes a los niños que pasan.',
    sombra: 'Kōzan guarda silencio, con los ojos tristes: «Yo ya había visto esto en otra ocasión. Ojalá me equivoque».',
  },
  haruki: {
    luz: 'Haruki lleva noticias entre aldeas más deprisa que el viento. Siempre llega antes que la respuesta.',
    quietud: 'Haruki se sienta por fin en un banco de Hotaru, sin prisa. Es la primera vez que no llega nadie antes que él.',
    sombra: 'Haruki desaparece sin mirar atrás. Cuando te giras, ya no está.',
  },
  kagetora: {
    luz: 'Kagetora deja la guerra a quienes vienen detrás y pasa sus días en la plaza, mirando cómo juegan los niños.',
    quietud: 'Kagetora apaga las brasas de su trono y se sienta a contemplar la ceniza: «Basta de guerras».',
    sombra: 'Kagetora se levanta del trono de bronce: «Quien manda sobre las campanas, manda sobre esto. Demuéstralo».',
  },
  sojiro: {
    luz: 'Sōjirō planta un bosque pequeño en la plaza de Hotaru. En primavera, florece entero de un día para otro.',
    quietud: 'Sōjirō duerme bajo un árbol que antes no estaba allí, tranquilo, con el brote nuevo en el hombro.',
    sombra: 'Sōjirō pone una mano sobre una raíz: «El bosque lo ha visto todo. Y no está de acuerdo».',
  },
  sota: {
    luz: 'Sōta vuelve a ver a su hermano: no lo cuenta, pero sonríe. Los cuervos se posan en su hombro sin ruido.',
    quietud: 'Sōta mira el cielo. Un cuervo se posa junto a él y se quedan los dos, callados, hasta el anochecer.',
    sombra: 'Sōta clava en ti sus ojos rojos: «Pediste ayuda para no cargar con todo... y aun así lo cargaste todo tú».',
  },
  hisoka: {
    luz: 'Hisoka gana una partida que llevaba cuarenta jugadas. Se queda mirando las nubes. «Qué pereza ganar», murmura.',
    quietud: 'Hisoka mueve una ficha, bosteza y duerme una siesta de tres días bajo un aguacero.',
    sombra: 'Hisoka mueve una ficha sin mirarte: «Jaque. Y no era necesario que lo supieras».',
  },
  kaien: {
    luz: 'Kaien abre una taberna junto al río de Hotaru. Se ríe tan fuerte que la gente viene de otras aldeas solo a oírlo.',
    quietud: 'Kaien se tumba en la orilla, con los pies en el agua, y deja que la corriente decida el día.',
    sombra: 'Kaien enseña los dientes en una sonrisa sin gracia: «Hoy te muerdo yo».',
  },
  senri: {
    luz: 'Senri enseña a los niños de Hotaru a mirar lo que hay detrás del blanco. Falla el primero a propósito.',
    quietud: 'Senri sigue una luciérnaga con la mirada sin levantar el arco. Ya no tiene a quién apuntar.',
    sombra: 'Senri te apunta desde una viga sin decir palabra. Después, baja el arco. Pero no se va contigo.',
  },
};

const ECO_LINES = {
  free: 'Los Ecos liberados cantan en sus cámaras: ya no esperan a nadie.',
  self: 'Los Ecos que llevas dentro duermen sin hambre.',
  mate: 'Los Ecos sellados en tus compañeros se vuelven un abrigo, no una carga.',
};

/** El epílogo completo: el desenlace, qué fue de cada compañero y de lo que decidiste por el camino. */
export function epilogueLines(id: EndingId, f: EndingFacts): string[] {
  const e = ENDINGS[id];
  const lines = [...e.core];
  const mates = f.heroes.filter((h) => h !== f.hero);
  if (mates.length > 0) lines.push(...mates.map((h) => `${HERO_EPILOGUE[h][e.tone]}`));
  else lines.push(`${HEROES[f.hero].name} cruza las puertas de Hotaru solo, y por primera vez no le asusta.`);
  const eco: string[] = [];
  if (f.freed > 0) eco.push(ECO_LINES.free);
  if (f.sealedSelf > 0) eco.push(ECO_LINES.self);
  if (f.sealedMate > 0) eco.push(ECO_LINES.mate);
  if (eco.length > 0) lines.push(eco.join(' '));
  if (f.questsDone > 0) lines.push(`En el tablón de Hotaru quedan ${f.questsDone} encargos cobrados con tu nombre. ${f.questsDone >= ALBA_RULES.quests ? 'Los niños los recitan como cuentos.' : 'No es poco.'}`);
  lines.push(`${HEROES[f.hero].name}, ${HEROES[f.hero].epithet}: ${e.card}`);
  return lines;
}

export const ENDING_COUNT = ENDING_ORDER.length;
export const QUEST_COUNT = QUESTS.length;
