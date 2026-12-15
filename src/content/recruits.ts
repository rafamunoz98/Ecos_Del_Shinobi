import type { Affinity } from '../core/types';
import { AFFINITIES } from './affinities';
import { ZONES, getZone } from './world';

/*
 * Reclutamiento de compañeros (Hito 7.4). Con el mundo por zonas, los otros shinobi NO están disponibles desde el principio:
 * cada uno espera en un sitio concreto del mundo y se gana de una forma distinta (hablando con él, venciéndolo en un duelo,
 * liberándolo, entregándole algo o pagándole). Hasta entonces la posada no lo ofrece. Los datos son puros: la historia
 * (`story.ts`) y el motor leen esta tabla; ni uno ni otro tienen reclutas escritos a mano.
 *
 *   Bosque del Umbral   · piso 3: Mizuna (hablar)         · piso 5: Tōma (duelo)
 *   Aldea de Hotaru     · al despejar el Umbral: Ren (pagar)
 *   Raíces Hundidas     · piso 4: Jūrō (liberar)          · piso 6: Momoka (entregar)
 *
 * El héroe que eliges para jugar no se recluta (ya eres tú): el resto sigue su camino.
 */

export type RecruitMethod = 'talk' | 'duel' | 'rescue' | 'gift' | 'pay';

export const METHOD_LABELS: Record<RecruitMethod, string> = {
  talk: 'Hablar con ella o con él',
  duel: 'Vencerlo en un duelo',
  rescue: 'Liberarlo',
  gift: 'Entregarle algo',
  pay: 'Pagarle',
};

export type RecruitPlace =
  /** Un piso normal de una zona (`at` = 1 es el primero; la arena del jefe no cuenta). */
  | { kind: 'floor'; zone: string; at: number }
  /** En la aldea, desde que se completa una zona. */
  | { kind: 'village'; after: string };

/** Una respuesta de una conversación: la correcta convence; las demás solo la alargan (se puede volver a probar). */
export interface RecruitAnswer {
  label: string;
  description: string;
  correct: boolean;
  /** Lo que contesta si no convences (las respuestas correctas usan `RecruitDef.ok`). */
  reply?: string[];
}

export interface RecruitDef {
  hero: Affinity;
  method: RecruitMethod;
  place: RecruitPlace;
  /** Lo que se cuenta en la posada sobre dónde está. */
  rumor: string;
  /** La primera vez que le hablas. */
  intro: string[];
  /** Al conseguirlo. */
  ok: string[];
  /** `talk`: las opciones de la charla. */
  answers?: RecruitAnswer[];
  /** `duel`: el botón que acepta el desafío. */
  accept?: { label: string; description: string };
  /** `rescue`: el botón que corta las ataduras. */
  free?: { label: string; description: string };
  /** `gift` y `pay`: lo que se entrega (en cualquiera de las formas: se puede elegir). */
  offers?: { label: string; description: string; cost: { coins?: number; shards?: number } }[];
}

export const RECRUITS: Record<Affinity, RecruitDef> = {
  marea: {
    hero: 'marea',
    method: 'talk',
    place: { kind: 'floor', zone: 'umbral', at: 3 },
    rumor: 'Una curandera de pelo azul atiende a los heridos de los Custodios en las ruinas del Umbral. Dicen que no sigue a nadie que no sepa por qué pelea.',
    intro: [
      'Una joven de pelo azul cose la herida de un custodio junto a un altar partido. No levanta la vista.',
      '«Mizuna Aoyagi. Llevo tres noches cerrando heridas que la campana abre más rápido de lo que yo las cierro.»',
      '«No camino con cualquiera. Dime: ¿por qué sigues bajando?»',
    ],
    ok: [
      '«...Eso sí. Eso es una razón que merece la pena.»',
      '«Termino con este hombre y me reúno contigo en la posada de Hotaru. El agua sabe esperar, pero también sabe cortar.»',
    ],
    answers: [
      {
        label: '«Por el botín y la fama.»',
        description: 'Le dices lo que quizá piensa cualquiera que baja a la cripta.',
        correct: false,
        reply: ['«Eso se acaba el día que la campana suena para ti. Lo siento: no.»'],
      },
      {
        label: '«Porque no tengo otro sitio al que ir.»',
        description: 'Le dices la verdad más cruda.',
        correct: false,
        reply: ['«Lo entiendo mejor de lo que crees. Pero quien solo huye arrastra a los demás con él. Sigue pensando.»'],
      },
      {
        label: '«Para que la campana deje de dar miedo a quien vive aquí abajo.»',
        description: 'Le hablas de la gente que sufre el Círculo.',
        correct: true,
      },
    ],
  },
  rayo: {
    hero: 'rayo',
    method: 'duel',
    place: { kind: 'floor', zone: 'umbral', at: 5 },
    rumor: 'Un shinobi de pelo blanco espera en lo alto de un muro del Umbral, casi al final del bosque. No acompaña a nadie al que no haya visto pelear.',
    intro: [
      'Un shinobi de pelo blanco te espera sentado en lo alto de un muro roto, sin molestarse en esconder el filo.',
      '«Tōma Shirasagi. He oído que bajas a la cripta casi sin ayuda. Yo no acompaño a quien no he visto pelear.»',
      '«Un duelo, sin trucos de campana. Si me ganas, iré donde vayas. No te preocupes: no apunto a matar... del todo.»',
    ],
    ok: [
      'Tōma se limpia la sangre del labio y sonríe.',
      '«Bien. Muy bien. Ya te he visto pelear. Búscame en la posada de Hotaru y llévame contigo: no quiero perderme al que se atreva con las Campanas.»',
    ],
    accept: {
      label: 'Aceptar el duelo',
      description: 'Un combate de verdad contra Tōma, con las habilidades de Rayo. Si lo vences, se une a ti. Cúrate y llena el kiro antes: puedes cerrar esta ventana y volver cuando estés listo.',
    },
  },
  ascua: {
    hero: 'ascua',
    method: 'rescue',
    place: { kind: 'floor', zone: 'raices', at: 4 },
    rumor: 'Los hombres del Círculo ataron a un shinobi de melena larga a una columna de raíces, en el corazón de las Raíces Hundidas, y lo vigilan de cerca.',
    intro: [
      'Atado a una columna de raíces hay un shinobi de pelo oscuro, con la melena recogida en una coleta. Domina Ascua.',
      '«Los Ecos me ataron mientras dormía. No suelo pedir favores...»',
      '«...pero si me sueltas, mi fuego arderá a tu lado. Callado, como siempre.»',
    ],
    ok: [
      'Jūrō se frota las muñecas y mira las cuerdas quemadas en el suelo.',
      '«...Gracias.» Una pausa larga. «Nos vemos en la posada de Hotaru.»',
    ],
    free: {
      label: 'Cortar las ataduras',
      description: 'Jūrō Kurobane queda libre y te esperará en la posada de la aldea.',
    },
  },
  piedra: {
    hero: 'piedra',
    method: 'gift',
    place: { kind: 'floor', zone: 'raices', at: 6 },
    rumor: 'Una joven de pelo rosa sujeta con los hombros una losa agrietada en el último tramo de las Raíces Hundidas. Necesita algo para poder soltarla.',
    intro: [
      'Una joven de pelo rosa sostiene con los hombros una losa agrietada que impide que las raíces cierren el paso.',
      '«Momoka Iwase. No me puedo mover: si suelto la losa, el túnel se viene abajo.»',
      '«Las grietas se sellan con esquirlas de campana: tráeme tres y la afianzo. Si no tienes, con monedas también compro lo que haga falta. Entonces sí, iré donde me necesites.»',
    ],
    ok: [
      'Momoka aprieta la losa con las esquirlas y las grietas se cierran con un chasquido de bronce.',
      '«Con esto aguanta cien años. Búscame en la posada de Hotaru: mi escudo es tuyo.»',
    ],
    offers: [
      { label: 'Entregar 3 esquirlas de campana', description: 'Las esquirlas sellan las grietas de la losa.', cost: { shards: 3 } },
      { label: 'Entregar 40 monedas', description: 'Con monedas Momoka compra lo necesario para afianzar la losa.', cost: { coins: 40 } },
    ],
  },
  vendaval: {
    hero: 'vendaval',
    method: 'pay',
    place: { kind: 'village', after: 'umbral' },
    rumor: 'Un joven rubio con gafas de vuelo se pasea por la plaza de Hotaru en cuanto el Bosque del Umbral queda despejado: ofrece sus servicios a quien pague sus botas.',
    intro: [
      'En la plaza, un joven rubio con gafas de vuelo en la frente hace malabares con tres cuchillos de cocina.',
      '«¡Ren Sorae, el mejor mensajero de Hotaru y sus alrededores! He oído que has vencido al Predicador. Yo también bajaría contigo... pero las botas no se pagan solas.»',
      '«Treinta monedas para repararlas y soy tuyo. Prometo no salir volando sin avisar.»',
    ],
    ok: [
      '«¡Trato hecho!» Ren se guarda las monedas en el cinturón y se ata las botas.',
      '«Búscame en la posada de Hotaru y salgo corriendo detrás de ti. Y sin cobrarte por correr.»',
    ],
    offers: [{ label: 'Pagar 30 monedas', description: 'Ren arregla sus botas y se une a ti.', cost: { coins: 30 } }],
  },
};

// ---------- Consultas ----------

/** Tipo de PNJ del recluta de ese héroe. */
export const recruitKind = (a: Affinity): string => `recluta_${a}`;
export const isRecruitKind = (kind: string): boolean => kind.startsWith('recluta_') && AFFINITIES.includes(kind.slice('recluta_'.length) as Affinity);
/** El héroe de un PNJ recluta (o null si el PNJ es otro). */
export const recruitHeroOf = (kind: string): Affinity | null => (isRecruitKind(kind) ? (kind.slice('recluta_'.length) as Affinity) : null);

/** Enemigo del duelo (se crea al aceptar). */
export const rivalKind = (a: Affinity): string => `rival_${a}`;
export const isRivalKind = (kind: string): boolean => kind.startsWith('rival_') && AFFINITIES.includes(kind.slice('rival_'.length) as Affinity);
export const rivalHeroOf = (kind: string): Affinity | null => (isRivalKind(kind) ? (kind.slice('rival_'.length) as Affinity) : null);

/** Número global del sector donde espera el recluta (null si espera en la aldea). */
export function recruitFloor(def: RecruitDef): number | null {
  if (def.place.kind !== 'floor') return null;
  const zone = getZone(def.place.zone);
  return zone ? zone.first + def.place.at - 1 : null;
}

/**
 * Reclutas que esperan en un sector: los de ese piso cuyo héroe aún no se ha unido y que no es el que juegas. En una zona ya
 * completada vuelven a aparecer si no los conseguiste (así nunca se pierde ninguno).
 */
export function recruitsOnFloor(floor: number, unlocked: readonly Affinity[], own: Affinity): Affinity[] {
  return AFFINITIES.filter((a) => a !== own && !unlocked.includes(a) && recruitFloor(RECRUITS[a]) === floor);
}

/** Reclutas que esperan en la aldea ahora mismo (según las zonas completadas). */
export function recruitsInVillage(cleared: readonly string[], unlocked: readonly Affinity[], own: Affinity): Affinity[] {
  return AFFINITIES.filter((a) => {
    const p = RECRUITS[a].place;
    return a !== own && !unlocked.includes(a) && p.kind === 'village' && cleared.includes(p.after);
  });
}

const ORDINALS = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo'];

/** Dónde está, para la posada («el tercer piso del Bosque del Umbral»). */
export function recruitWhere(def: RecruitDef): string {
  const p = def.place;
  if (p.kind === 'village') return `en la aldea, cuando se despeje ${getZone(p.after)?.name ?? 'la zona'}`;
  const zone = ZONES.find((z) => z.id === p.zone);
  return `en el ${ORDINALS[p.at - 1] ?? `piso ${p.at}`} piso de ${zone?.name ?? p.zone}`;
}

/** Vida, poder y defensa del rival de un duelo según el piso donde espera (siempre un combate serio, nunca imposible). */
export function rivalStats(floor: number): { maxHp: number; power: number; defense: number } {
  const level = Math.max(1, Math.min(floor, 12));
  return { maxHp: 16 + 6 * level, power: 5 + Math.floor(level / 2), defense: 1 + Math.floor(level / 4) };
}
