import type { TechniqueDef } from './techniques';

/*
 * Técnicas propias de los once personajes que se desbloquean durante la expedición (Hito 9.4). Salen solo de su kit
 * (`heroOnly`): no hay manuales, maestros ni jefes que las enseñen y no cuentan como técnicas «de nivel» de su afinidad.
 * Los kits mezclan a propósito: un personaje de piedra puede llevar una cura de marea, uno de viento un soplo de fuego...
 */
const L = 99;

export const HERO_TECHNIQUES: TechniqueDef[] = [
  // ---------- Gōdai (ascua · peleador) ----------
  {
    id: 'puno_ardiente', name: 'Puño Ardiente', affinity: 'ascua', heroOnly: true, minLevel: L, kiroCost: 2,
    target: { kind: 'burst', radius: 1, shape: 'square' },
    damage: { power: 5 }, inflict: { status: 'quemadura', turns: 2 },
    description: 'Un puñetazo envuelto en llamas que alcanza a todo el que tienes pegado, diagonales incluidas.',
  },
  {
    id: 'embestida_de_llamas', name: 'Embestida de Llamas', affinity: 'ascua', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'dash', length: 4 },
    damage: { power: 8 }, inflict: { status: 'quemadura', turns: 2 },
    description: 'Una carrera en línea recta de hasta 4 casillas que termina en un golpe ardiente contra el primero que encuentra.',
  },
  {
    id: 'ultimo_aliento', name: 'Último Aliento', affinity: 'ascua', heroOnly: true, minLevel: L, kiroCost: 5, breaksWalls: true,
    target: { kind: 'burst', radius: 2, shape: 'square' },
    damage: { power: 12 }, inflict: { status: 'aturdido', turns: 1 }, selfDamage: 4,
    description: 'Lo da todo en un solo golpe devastador a su alrededor: muchísimo daño y aturde, pero te cuesta 4 de vida.',
  },

  // ---------- Raizō (rayo · coloso) ----------
  {
    id: 'golpe_de_trueno', name: 'Golpe de Trueno', affinity: 'rayo', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'burst', radius: 1, shape: 'square' },
    damage: { power: 6, ignoreDefense: true }, inflict: { status: 'aturdido', turns: 1 },
    description: 'Un puñetazo cargado de electricidad que ignora la armadura y deja aturdidos a los que tienes al lado.',
  },

  // ---------- Hanae (marea · sanadora) ----------
  {
    id: 'puno_de_la_sanadora', name: 'Puño de la Sanadora', affinity: 'marea', heroOnly: true, minLevel: L, kiroCost: 4,
    target: { kind: 'burst', radius: 1, shape: 'square' },
    damage: { power: 8 }, push: 2,
    description: 'Las manos que cierran heridas también rompen huesos: un golpe seco que lanza hacia atrás a todos los de alrededor.',
  },
  {
    id: 'mil_curaciones', name: 'Mil Curaciones', affinity: 'marea', heroOnly: true, minLevel: L, kiroCost: 7,
    target: { kind: 'self' },
    heal: 16, selfStatus: { status: 'regeneracion', turns: 6 },
    description: 'Libera toda su reserva de energía vital: cura 16 de vida de golpe y sigue regenerándote durante 6 rondas.',
  },

  // ---------- Kōzan (piedra · ermitaño) ----------
  {
    id: 'invocar_sapo', name: 'Invocar al Sapo', affinity: 'piedra', heroOnly: true, minLevel: L, kiroCost: 5,
    target: { kind: 'place', range: 5 },
    summon: { kind: 'sapo_de_piedra', count: 1, turns: 10 },
    description: 'Un sapo enorme y duro como la roca sale de la tierra en la casilla elegida y pelea a tu lado.',
  },

  // ---------- Haruki (vendaval · duelista veloz) ----------
  {
    id: 'destello_fugaz', name: 'Destello Fugaz', affinity: 'vendaval', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'blink', range: 6 },
    selfStatus: { status: 'potenciado', turns: 4 },
    description: 'Desapareces y reapareces en cualquier casilla visible a 6 de distancia, con el siguiente golpe potenciado.',
  },
  {
    id: 'estocada_de_destello', name: 'Estocada de Destello', affinity: 'vendaval', heroOnly: true, minLevel: L, kiroCost: 5,
    target: { kind: 'dash', length: 6 },
    damage: { power: 10 },
    description: 'Cruzas hasta 6 casillas en un parpadeo y atraviesas al primer enemigo que encuentras.',
  },

  // ---------- Kagetora (ascua · señor de la guerra) ----------
  {
    id: 'ola_de_fuego_negro', name: 'Ola de Fuego Negro', affinity: 'ascua', heroOnly: true, minLevel: L, kiroCost: 6,
    target: { kind: 'area', range: 5, areaRadius: 2, lineOfSight: true },
    damage: { power: 9 }, inflict: { status: 'quemadura', turns: 3 },
    description: 'Un fuego oscuro que no se apaga cae sobre un área de radio 2 y prende a todo lo que alcanza.',
  },
  {
    id: 'llama_del_abismo', name: 'Llama del Abismo', affinity: 'ascua', heroOnly: true, minLevel: L, kiroCost: 9, breaksWalls: true,
    target: { kind: 'burst', radius: 3 },
    damage: { power: 13 }, inflict: { status: 'quemadura', turns: 3 },
    description: 'Un incendio negro que brota a tu alrededor hasta 3 casillas: la mayor de las técnicas de fuego.',
  },

  // ---------- Sōjirō (piedra · guardián del bosque) ----------
  {
    id: 'raices_vivas', name: 'Raíces Vivas', affinity: 'piedra', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'area', range: 5, areaRadius: 1, lineOfSight: true },
    damage: { power: 3 }, inflict: { status: 'atado', turns: 3 },
    description: 'Raíces y ramas brotan del suelo, hieren y atan a los enemigos del área.',
  },
  {
    id: 'gran_bosque', name: 'Gran Bosque', affinity: 'piedra', heroOnly: true, minLevel: L, kiroCost: 8,
    target: { kind: 'burst', radius: 2, shape: 'square' },
    damage: { power: 10 }, inflict: { status: 'atado', turns: 2 }, selfStatus: { status: 'protegido', turns: 6 },
    description: 'Un bosque entero brota a tu alrededor: daña y ata a todo el que está cerca mientras sus troncos te protegen.',
  },

  // ---------- Sōta (vendaval · ilusionista) ----------
  {
    id: 'plumas_de_cuervo', name: 'Plumas de Cuervo', affinity: 'vendaval', heroOnly: true, minLevel: L, kiroCost: 2,
    target: { kind: 'line', length: 6 },
    damage: { power: 4 }, inflict: { status: 'ceguera', turns: 2 },
    description: 'Una ráfaga de plumas negras recorre una línea de 6 casillas y ciega a los alcanzados.',
  },
  {
    id: 'bandada_de_ceniza', name: 'Bandada de Ceniza', affinity: 'vendaval', heroOnly: true, minLevel: L, kiroCost: 7,
    target: { kind: 'place', range: 5 },
    summon: { kind: 'cuervo_aliado', count: 3, turns: 10 },
    description: 'Una bandada de tres cuervos veloces surge de la nada y ataca por ti durante 10 rondas.',
  },

  // ---------- Hisoka (piedra · estratega) ----------
  {
    id: 'sombra_atadora', name: 'Sombra Atadora', affinity: 'piedra', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'area', range: 5, areaRadius: 1, lineOfSight: true },
    damage: { power: 2, ignoreDefense: true }, inflict: { status: 'atado', turns: 3 },
    description: 'Tu sombra se alarga hasta la casilla elegida, hiere un poco y deja inmóviles a los enemigos del área.',
  },
  {
    id: 'jaque_mate', name: 'Jaque Mate', affinity: 'piedra', heroOnly: true, minLevel: L, kiroCost: 6,
    target: { kind: 'area', range: 6, areaRadius: 2, lineOfSight: true },
    damage: { power: 8 }, inflict: { status: 'atado', turns: 3 },
    description: 'La jugada que llevaba preparada: daña y deja atados a todos los enemigos del área.',
  },

  // ---------- Kaien (marea · bestia marina) ----------
  {
    id: 'corriente_del_tiburon', name: 'Corriente del Tiburón', affinity: 'marea', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'dash', length: 4 },
    damage: { power: 7 }, inflict: { status: 'ralentizado', turns: 2 },
    description: 'Te lanzas como un tiburón hasta 4 casillas y muerdes al primero que encuentras; queda frenado.',
  },
  {
    id: 'mar_embravecido', name: 'Mar Embravecido', affinity: 'marea', heroOnly: true, minLevel: L, kiroCost: 7,
    target: { kind: 'burst', radius: 2, shape: 'square' },
    damage: { power: 11 }, push: 2, inflict: { status: 'ralentizado', turns: 2 },
    description: 'Un oleaje te rodea y arrastra a todos hacia fuera, con mucho daño.',
  },

  // ---------- Senri (rayo · tirador) ----------
  {
    id: 'disparo_fulgurante', name: 'Disparo Fulgurante', affinity: 'rayo', heroOnly: true, minLevel: L, kiroCost: 3,
    target: { kind: 'area', range: 7, areaRadius: 0, lineOfSight: true },
    damage: { power: 7, ignoreDefense: true },
    description: 'Un rayo certero a una sola casilla, hasta 7 de distancia: atraviesa cualquier armadura.',
  },
  {
    id: 'lluvia_de_agujas', name: 'Lluvia de Agujas', affinity: 'rayo', heroOnly: true, minLevel: L, kiroCost: 7,
    target: { kind: 'area', range: 7, areaRadius: 2, lineOfSight: true },
    damage: { power: 9, ignoreDefense: true },
    description: 'Cientos de agujas eléctricas caen sobre un área de radio 2 a gran distancia.',
  },
];
