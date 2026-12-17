import type { HeroId } from '../core/types';
import { HERO_IDS } from './heroes';
import { ZONES, getZone } from './world';

/*
 * Reclutamiento de compañeros (Hito 7.4; ampliado a 16 personajes en el Hito 9.4). Con el mundo por zonas, los otros shinobi NO están disponibles desde el principio:
 * cada uno espera en un sitio concreto del mundo y se gana de una forma distinta (hablando con él, venciéndolo en un duelo,
 * liberándolo, entregándole algo o pagándole). Hasta entonces la posada no lo ofrece. Los datos son puros: la historia
 * (`story.ts`) y el motor leen esta tabla; ni uno ni otro tienen reclutas escritos a mano.
 *
 *   Bosque del Umbral   · piso 3: Mizuna (hablar)         · piso 5: Tōma (duelo)
 *   Aldea de Hotaru     · al despejar el Umbral: Ren (pagar)
 *   Raíces Hundidas     · piso 4: Jūrō (liberar)          · piso 6: Momoka (entregar)
 *   Santuario de Ceniza · piso 3: Gōdai (duelo)          · piso 5: Sōjirō (entregar)
 *   Canteras del Trueno · piso 2: Kōzan (hablar)          · Aldea, al despejarlas: Hanae (pagar)
 *   Santuario de Marea  · piso 4: Kaien (liberar)
 *   Observatorio Roto   · piso 3: Raizō (duelo)           · piso 6: Senri (hablar)
 *   Yermo de Campanas   · piso 3: Haruki (duelo)          · piso 6: Hisoka (entregar)
 *   Cumbre Sorda        · piso 4: Sōta (hablar)
 *   Campanario Hueco    · piso 4: Kagetora (duelo)
 *
 * Cada recluta que consigues se queda desbloqueado para siempre: la próxima expedición puedes elegirlo como protagonista.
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
  hero: HeroId;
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
  offers?: { label: string; description: string; cost: { coins?: number; shards?: number; item?: { id: string; count: number } } }[];
}

export const RECRUITS: Record<HeroId, RecruitDef> = {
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
  // ---------- Los once que se unen durante la expedición (Hito 9.4) ----------
  sojiro: {
    hero: 'sojiro',
    method: 'gift',
    place: { kind: 'floor', zone: 'ceniza', at: 5 },
    rumor: 'Un joven de pelo castaño duerme al sol en un claro quemado del Santuario de Ceniza, con brotes nuevos creciéndole en los hombros. Dicen que solo despierta por hierba fresca.',
    intro: [
      'En un claro entre la ceniza, un joven de melena castaña duerme boca arriba. De su manga asoma un brote verde que nadie ha plantado.',
      '«Sōjirō Hinoki. Perdona, estaba... arraigando.» Se incorpora despacio, con una sonrisa. «El bosque me cuenta que bajas a la cripta.»',
      '«La tierra de aquí lleva años quemada. Tráeme tres hierbas vitales —o unas monedas para comprarlas— y le devuelvo el verde. Luego iré contigo: el bosque sabe cuidar a quien lo cuida.»',
    ],
    ok: [
      'Sōjirō entierra las hierbas en el suelo negro y, poco a poco, la ceniza se ablanda y reverdece.',
      '«Ya respiran. Búscame en la posada de Hotaru: los bosques no se quedan quietos, pero este sí te esperará.»',
    ],
    offers: [
      { label: 'Entregar 3 hierbas vitales', description: 'Las hierbas devuelven el verde al claro quemado.', cost: { item: { id: 'ing:hierba_vital', count: 3 } } },
      { label: 'Entregar 45 monedas', description: 'Con monedas compra hierbas y semillas para el claro quemado.', cost: { coins: 45 } },
    ],
  },
  gondai: {
    hero: 'gondai',
    method: 'duel',
    place: { kind: 'floor', zone: 'ceniza', at: 3 },
    rumor: 'Un joven de pelo castaño corto y cejas imposibles golpea una columna del Santuario de Ceniza hasta hacerla polvo. Reta a todo el que pasa.',
    intro: [
      'Un joven de cejas espesas golpea una columna de basalto con los puños desnudos. La columna ya tiene una grieta. Los puños, sangre, y él sonríe.',
      '«¡Gōdai Tetsumaru, entrenando! ¡Cuatrocientos golpes más y mañana, cuatrocientos uno!» Se gira de golpe. «¡Tú! ¡Se te ve en la mirada que no te asusta nada!»',
      '«Un duelo. Un duelo limpio, de los que se ganan con cuerpo y corazón. Si me vences, te acompaño; si no, te enseño a entrenar. ¡Gano de todas formas!»',
    ],
    ok: [
      'Gōdai se queda tendido boca arriba, jadeando, y se echa a reír a carcajadas.',
      '«¡Qué bien me ha sentado! Nos vemos en la posada de Hotaru: ahora tengo que entrenar el doble para igualarte.»',
    ],
    accept: {
      label: 'Aceptar el duelo',
      description: 'Un combate de verdad contra Gōdai, con las habilidades de Ascua y mucha resistencia. Si lo vences, se une a ti. Prepárate antes: puedes volver cuando estés listo.',
    },
  },
  kozan: {
    hero: 'kozan',
    method: 'talk',
    place: { kind: 'floor', zone: 'canteras', at: 2 },
    rumor: 'Un viejo de pelo blanco y túnica remendada charla con un sapo del tamaño de un barril en las Canteras. Dicen que sabe más de lo que cuenta... y cuenta más de lo que sabe.',
    intro: [
      'Un viejo de melena blanca se sienta sobre un sapo de roca del tamaño de un barril. Los dos te miran con idéntica calma.',
      '«Kōzan Gamaoka, ermitaño de medio pelo y escritor de nada que valga la pena.» Se rasca la barba. «El sapo dice que traes buena cara. Yo, que traes mala conciencia.»',
      '«No acompaño a quien no sabe lo que protege. Dime, joven: ¿qué se defiende cuando uno baja a un sitio como este?»',
    ],
    ok: [
      '«Hm.» Kōzan se queda un momento callado y el sapo parpadea, lento. «Eso es una respuesta de alguien que volverá a casa.»',
      '«Nos vemos en la posada de Hotaru. Y no dejes que el sapo se coma tus provisiones.»',
    ],
    answers: [
      {
        label: '«Mi vida y lo que consiga llevarme.»',
        description: 'Tu respuesta de superviviente.',
        correct: false,
        reply: ['«Honrada... y corta. El sapo bosteza. Prueba otra vez.»'],
      },
      {
        label: '«El honor de los que cayeron antes.»',
        description: 'Una respuesta solemne.',
        correct: false,
        reply: ['«Los muertos no necesitan que nadie los defienda: necesitan que alguien viva. Más vivo, menos solemne.»'],
      },
      {
        label: '«A las personas que esperan arriba, en la aldea.»',
        description: 'Piensas en Hotaru y su gente.',
        correct: true,
      },
    ],
  },
  hanae: {
    hero: 'hanae',
    method: 'pay',
    place: { kind: 'village', after: 'canteras' },
    rumor: 'Una mujer rubia de aspecto joven tiene una deuda de juego en Hotaru y se esconde en la taberna. Dicen que cura cualquier herida... si antes le pagas.',
    intro: [
      'Una mujer rubia con un adorno verde en el pelo se esconde detrás de un menú de la taberna. Aparenta unos veinte años; sus ojos, no.',
      '«Hanae Tsukimizu. Y no, no te debo dinero. Aún.» Se acerca y baja la voz. «Debo a tres taberneros y a un tipo con muy mala cara.»',
      '«Págame la deuda —ciento veinte monedas— y soy tuya: curo huesos, cierro tajos y, si te portas mal, los rompo yo. Prometo no apostar tu paga.»',
    ],
    ok: [
      'Hanae besa las monedas, las reparte entre los acreedores con una sonrisa y vuelve a tu lado.',
      '«Un placer hacer negocios. Búscame en la posada de Hotaru: no te cobraré las curas... la primera semana.»',
    ],
    offers: [{ label: 'Pagar 120 monedas', description: 'Hanae salda su deuda de juego y se une a ti.', cost: { coins: 120 } }],
  },
  kaien: {
    hero: 'kaien',
    method: 'rescue',
    place: { kind: 'floor', zone: 'marea', at: 4 },
    rumor: 'Los Ecos del Santuario de la Marea Negra capturaron a un hombretón de piel azulada en una jaula de coral. Dicen que se ríe, y eso les da más miedo que si gritara.',
    intro: [
      'En una jaula de coral negro, un hombre enorme de pelo azul y dientes de más está sentado como si estuviera en una taberna.',
      '«¡Kaien Samegawa! Me capturaron hace tres noches, y todavía no se les ha ocurrido darme de comer.» Se ríe, con unos dientes que no es normal tener.',
      '«Si rompes la cerradura, te debo una. Y yo pago mis deudas con la misma facilidad con que trago agua.»',
    ],
    ok: [
      'Kaien rompe el último barrote con las manos, se estira y se queda mirando el mar.',
      '«Nos vemos en la posada de Hotaru. Voy a comerme medio pueblo.»',
    ],
    free: {
      label: 'Romper la jaula de coral',
      description: 'Kaien Samegawa queda libre y te esperará en la posada de la aldea.',
    },
  },
  raizo: {
    hero: 'raizo',
    method: 'duel',
    place: { kind: 'floor', zone: 'observatorio', at: 3 },
    rumor: 'Un gigante de pelo gris y cicatriz en la mejilla se ha instalado en el Observatorio Roto. Dice que solo acompaña a quien aguante un golpe suyo y le devuelva otro.',
    intro: [
      'Un hombretón con el pelo gris plateado y una cicatriz en la mejilla se sienta en medio del pasillo del Observatorio, con los brazos cruzados. El suelo cruje bajo su peso.',
      '«Raizō Ōtsuki.» Su voz retumba. «He visto a pocos bajar tan lejos con tan pocos músculos. Eso me interesa.»',
      '«No acompaño a quien no sabe encajar. Un duelo: tú me pegas, yo te pego. Quien se quede de pie, manda. Y no me insultes: mis puños son mis hijos y se ofenden.»',
    ],
    ok: [
      'Raizō se frota la mandíbula, mira sus puños y asiente, despacio.',
      '«No me lo esperaba. Búscame en la posada de Hotaru. Y trae algo que le dé de comer a un gigante.»',
    ],
    accept: {
      label: 'Aceptar el duelo',
      description: 'Un combate duro contra Raizō, con las habilidades de Rayo: pega muy fuerte y devuelve cada golpe. Si lo vences, se une a ti. Prepárate bien antes.',
    },
  },
  senri: {
    hero: 'senri',
    method: 'talk',
    place: { kind: 'floor', zone: 'observatorio', at: 6 },
    rumor: 'Un tirador de pelo oscuro y mirada violeta vigila el techo del Observatorio sin parpadear. Dicen que no responde a quien no sabe mirar lejos.',
    intro: [
      'En lo alto de una viga, un hombre de pelo azabache sigue con la mirada una luciérnaga a veinte metros. Te ha visto llegar y no se ha girado.',
      '«Senri Hibana.» Su voz es baja. «Hay once enemigos en esta sala y tú acabas de pasar por delante de siete sin verlos.»',
      '«No me voy con cualquiera. Dime una cosa: ¿qué se debe mirar antes de disparar... o de pelear?»',
    ],
    ok: [
      '«...Sí.» Senri baja de la viga sin hacer ruido. «Eso es lo que nadie recuerda.»',
      '«Nos vemos en la posada de Hotaru. Yo ya te he visto llegar.»',
    ],
    answers: [
      {
        label: '«Al enemigo: su postura y su punto débil.»',
        description: 'La respuesta de un combatiente.',
        correct: false,
        reply: ['«Eso es lo que miran todos. Y por eso se les escapa lo importante.»'],
      },
      {
        label: '«El camino de huida, por si sale mal.»',
        description: 'La respuesta prudente.',
        correct: false,
        reply: ['«Una buena respuesta para sobrevivir. No para ganar.»'],
      },
      {
        label: '«Lo que hay detrás del objetivo: lo que no quiero herir.»',
        description: 'Piensas en lo que queda al otro lado del blanco.',
        correct: true,
      },
    ],
  },
  haruki: {
    hero: 'haruki',
    method: 'duel',
    place: { kind: 'floor', zone: 'yermo', at: 3 },
    rumor: 'Un joven rubio y sereno atraviesa el Yermo de las Mil Campanas sin que ninguna suene a su paso. Dicen que nadie le ha visto cruzar un pasillo: solo aparecer al otro lado.',
    intro: [
      'Una voz tranquila te llama desde atrás. Te giras y no hay nadie; cuando vuelves a mirar adelante, un joven rubio ya está allí, sentado, con las manos en los bolsillos.',
      '«Haruki Sōma. Perdona el susto: es costumbre.» Sonríe sin ganas de presumir. «He oído que vences a las Campanas. Yo solo llevo mensajes... y nadie me ha atrapado nunca.»',
      '«Un duelo: si logras tocarme tres veces, voy contigo. Es más difícil de lo que suena.»',
    ],
    ok: [
      'Haruki se pasa la mano por el pelo, sorprendido, con una sonrisa auténtica por primera vez.',
      '«Vaya. Me has encontrado. Nos vemos en la posada de Hotaru; hoy llegaré antes que tú, como siempre.»',
    ],
    accept: {
      label: 'Aceptar el duelo',
      description: 'Un combate contra Haruki, con las habilidades de Vendaval: rápido y difícil de acertar. Si lo vences, se une a ti. Prepárate antes.',
    },
  },
  hisoka: {
    hero: 'hisoka',
    method: 'gift',
    place: { kind: 'floor', zone: 'yermo', at: 6 },
    rumor: 'Un joven de coleta mira las nubes desde una grieta del Yermo, aparentemente dormido. Tiene un tablero de juego a medio terminar y aburre a todo el que se le acerca con prisas.',
    intro: [
      'Un joven de coleta alta está tumbado entre dos pilares, mirando el cielo agrietado. A su lado, un tablero con fichas colocadas con precisión milimétrica.',
      '«Hisoka Kageyama.» Bosteza. «Qué pereza. Supongo que vas a pedirme que te acompañe.»',
      '«Si me traes dos motas de kiro para el té, o unas monedas para pagarlas, lo pienso. Y si no corres mientras me lo explicas, mejor.»',
    ],
    ok: [
      'Hisoka prepara el té con parsimonia, mueve una ficha y asiente.',
      '«Te gano en cuarenta jugadas. Mejor ir contigo que perderlo todo. Búscame en la posada de Hotaru. Sin prisas.»',
    ],
    offers: [
      { label: 'Entregar 2 motas de kiro', description: 'Hisoka las quiere para el té y para la jugada.', cost: { item: { id: 'ing:mota_de_kiro', count: 2 } } },
      { label: 'Entregar 60 monedas', description: 'Con monedas Hisoka compra lo que necesita para el té.', cost: { coins: 60 } },
    ],
  },
  sota: {
    hero: 'sota',
    method: 'talk',
    place: { kind: 'floor', zone: 'cumbre', at: 4 },
    rumor: 'Un joven pálido de coleta negra, con una pluma en el pelo, espera en un mirador de la Cumbre Sorda rodeado de cuervos. Responde a quien sepa escuchar lo que no dice.',
    intro: [
      'Un joven de rostro pálido y mirada rojiza espera en un mirador. Una docena de cuervos se posan a su alrededor sin hacer ruido.',
      '«Sōta Karasuba.» Habla bajo, con corrección. «Los cuervos dicen que has llegado lejos. Pero no dicen por qué.»',
      '«Tengo un hermano al que no he podido salvar. Antes de seguirte quiero saber una cosa: ¿cuándo se deja de perder?»',
    ],
    ok: [
      '«...Quizá tengas razón.» Los cuervos alzan el vuelo a la vez y vuelven a posarse. «No pido más.»',
      '«Nos vemos en la posada de Hotaru. Los cuervos ya conocen el camino.»',
    ],
    answers: [
      {
        label: '«Cuando ya no queda nadie a quien perder.»',
        description: 'Una respuesta amarga.',
        correct: false,
        reply: ['«Esa respuesta me la sé de memoria. No me sirve.»'],
      },
      {
        label: '«Nunca se deja: se aprende a perder mejor.»',
        description: 'Una respuesta resignada.',
        correct: false,
        reply: ['«Honesto, pero estoy cansado de aprender.»'],
      },
      {
        label: '«Cuando pides ayuda en vez de cargar con todo tú solo.»',
        description: 'Le ofreces algo que no esperaba.',
        correct: true,
      },
    ],
  },
  kagetora: {
    hero: 'kagetora',
    method: 'duel',
    place: { kind: 'floor', zone: 'campanario', at: 4 },
    rumor: 'En las profundidades del Campanario Hueco hay un hombre de melena negra al que las crónicas dan por muerto. No acompaña a nadie que no haya demostrado que puede mandar.',
    intro: [
      'En el centro de una sala circular, un hombre de melena negra y mirada roja está sentado sobre un trono hecho de bronce fundido. Parece que lleva allí muchísimo tiempo.',
      '«Kagetora Mugen.» Su voz pesa. «Todos creen que morí en la última guerra. Que sigan creyéndolo. Es más cómodo.»',
      '«He visto cómo bajas: con fuego, con aliados, con terquedad. Quiero comprobar si alcanza. Un duelo; si me superas, mi guerra es la tuya.»',
    ],
    ok: [
      'Kagetora baja la mano. Una sonrisa casi imperceptible le cruza la cara.',
      '«Bien. Búscame en la posada de Hotaru. Hace mucho que no seguía a nadie; no me hagas arrepentirme.»',
    ],
    accept: {
      label: 'Aceptar el duelo',
      description: 'El combate más duro de los reclutas: Kagetora domina el Ascua y resiste mucho. Si lo vences, se une a ti. Prepárate a fondo.',
    },
  },
};

// ---------- Consultas ----------

/** Tipo de PNJ del recluta de ese héroe. */
export const recruitKind = (a: HeroId): string => `recluta_${a}`;
const heroOfKind = (kind: string, prefix: string): HeroId | null => {
  const id = kind.startsWith(prefix) ? kind.slice(prefix.length) : '';
  return (HERO_IDS as readonly string[]).includes(id) ? (id as HeroId) : null;
};
export const isRecruitKind = (kind: string): boolean => heroOfKind(kind, 'recluta_') !== null;
/** El héroe de un PNJ recluta (o null si el PNJ es otro). */
export const recruitHeroOf = (kind: string): HeroId | null => heroOfKind(kind, 'recluta_');

/** Enemigo del duelo (se crea al aceptar). */
export const rivalKind = (a: HeroId): string => `rival_${a}`;
export const isRivalKind = (kind: string): boolean => heroOfKind(kind, 'rival_') !== null;
export const rivalHeroOf = (kind: string): HeroId | null => heroOfKind(kind, 'rival_');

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
export function recruitsOnFloor(floor: number, unlocked: readonly HeroId[], own: HeroId): HeroId[] {
  return HERO_IDS.filter((a) => a !== own && !unlocked.includes(a) && recruitFloor(RECRUITS[a]) === floor);
}

/** Reclutas que esperan en la aldea ahora mismo (según las zonas completadas). */
export function recruitsInVillage(cleared: readonly string[], unlocked: readonly HeroId[], own: HeroId): HeroId[] {
  return HERO_IDS.filter((a) => {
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
