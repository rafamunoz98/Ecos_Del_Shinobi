import type { Affinity, HeroId } from '../core/types';
import { BALANCE } from './balance';
import { HERO_IDS, STARTING_HEROES } from './heroes';
import { TECHNIQUES, affinitiesOf } from './techniques';

/**
 * Personajes jugables. Antes la afinidad inicial se sorteaba con la semilla; ahora se ELIGE el shinobi antes de empezar. Cada
 * uno tiene su propio estilo de juego (rol, reparto de estadísticas, una pasiva que cambia las reglas y un KIT FIJO de tres
 * técnicas que va aprendiendo con los niveles). Son personajes originales del universo de Ecos del Shinobi; su aspecto está en
 * `heroes.ts` y su identidad es `Player.hero` (los cinco originales se llaman como su afinidad; los once nuevos tienen id propio y una afinidad `Hero.affinity`).
 */

export type PassiveId =
  | 'piel_de_granito' | 'marea_viva' | 'brasa_callada' | 'relampago_blanco' | 'mil_sombras'
  // Hito 9.4: las pasivas de los once personajes que se desbloquean durante la expedición.
  | 'corazon_desbocado' | 'armadura_de_trueno' | 'sello_de_vida' | 'modo_ermitano' | 'marca_del_instante' | 'voluntad_de_hierro'
  | 'bosque_vivo' | 'ojo_del_cuervo' | 'mente_fria' | 'sed_de_marea' | 'mira_fulgurante';

export interface PassiveDef {
  id: PassiveId;
  name: string;
  description: string;
}

export interface CharacterDef {
  id: HeroId;
  /** Rol de combate en una palabra («Tanque»). */
  role: string;
  /** Cómo se juega, en una frase. */
  playstyle: string;
  /** Ajustes sobre las estadísticas de partida (BALANCE.player). */
  mods: { maxHp: number; maxKiro: number; power: number; defense: number; strength: number };
  passive: PassiveDef;
  /** Las tres técnicas del personaje y el nivel en que las aprende (la primera, desde el nivel 1; la 2.ª al 4 y la 3.ª al 8). */
  kit: readonly { techniqueId: string; level: number }[];
}

export const CHARACTERS: Record<HeroId, CharacterDef> = {
  piedra: {
    id: 'piedra',
    role: 'Tanque',
    playstyle: 'Aguanta en primera línea: mucha vida, Fuerza para armaduras pesadas desde el principio y muros que cierran el paso.',
    mods: { maxHp: 10, maxKiro: -3, power: 0, defense: 1, strength: 1 },
    passive: { id: 'piel_de_granito', name: 'Piel de Granito', description: 'Cada golpe que recibes te hace 1 de daño menos (nunca baja de 1).' },
    kit: [
      { techniqueId: 'muro_de_pizarra', level: 1 },
      { techniqueId: 'piel_de_roca', level: 4 },
      { techniqueId: 'golpe_sismico', level: 8 },
    ],
  },
  marea: {
    id: 'marea',
    role: 'Apoyo defensivo',
    playstyle: 'Resiste curándose y protegiéndose: se regenera sola, sus curas rinden más y frena al enemigo para ganar tiempo.',
    mods: { maxHp: 2, maxKiro: 4, power: -1, defense: 0, strength: 0 },
    passive: { id: 'marea_viva', name: 'Marea Viva', description: 'Recuperas 1 de vida cada 4 rondas y toda curación (técnicas y Poción de Sanación) rinde un 50 % más.' },
    kit: [
      { techniqueId: 'velo_de_corriente', level: 1 },
      { techniqueId: 'rocio_restaurador', level: 4 },
      { techniqueId: 'aguja_de_agua', level: 8 },
    ],
  },
  ascua: {
    id: 'ascua',
    role: 'Hechicero',
    playstyle: 'Cañón de cristal: poca vida y defensa, pero mucho kiro y técnicas de fuego que pegan con +2 de daño.',
    mods: { maxHp: -4, maxKiro: 6, power: 0, defense: -1, strength: 0 },
    passive: { id: 'brasa_callada', name: 'Brasa Callada', description: 'Todas tus técnicas de daño hacen +2 de daño.' },
    kit: [
      { techniqueId: 'brasa_circular', level: 1 },
      { techniqueId: 'lengua_de_fuego', level: 4 },
      { techniqueId: 'pulso_del_crater', level: 8 },
    ],
  },
  rayo: {
    id: 'rayo',
    role: 'Asesino',
    playstyle: 'Golpea primero y desde las sombras: sus ataques por sorpresa hacen el triple, y se lanza sobre el enemigo con rayos de corto alcance.',
    mods: { maxHp: -2, maxKiro: 0, power: 1, defense: 0, strength: 0 },
    passive: { id: 'relampago_blanco', name: 'Relámpago Blanco', description: 'Tus golpes furtivos (a un enemigo que no te ha visto) hacen ×3 de daño en vez de ×2.' },
    kit: [
      { techniqueId: 'aguja_resonante', level: 1 },
      { techniqueId: 'garra_de_relampago', level: 4 },
      { techniqueId: 'paso_relampago', level: 8 },
    ],
  },
  vendaval: {
    id: 'vendaval',
    role: 'Invocador',
    playstyle: 'Pelea con dobles: clones y troncos señuelo duran un 50 % más y golpean más fuerte; él mismo corta a distancia.',
    mods: { maxHp: 0, maxKiro: 2, power: -1, defense: 0, strength: 0 },
    passive: { id: 'mil_sombras', name: 'Mil Sombras', description: 'Tus aliados invocados (clones, cuervos, sapo, tronco) duran un 50 % más y golpean con +1 de poder.' },
    kit: [
      { techniqueId: 'clon_de_sombra', level: 1 },
      { techniqueId: 'sustitucion', level: 4 },
      { techniqueId: 'corte_de_aire', level: 8 },
    ],
  },
  // ---------- Los once que se desbloquean durante la expedición (Hito 9.4) ----------
  gondai: {
    id: 'gondai',
    role: 'Peleador',
    playstyle: 'Cuanto más herido, más peligroso: por debajo de la mitad de vida golpea y lanza técnicas con furia, a puñetazos de fuego.',
    mods: { maxHp: 6, maxKiro: -4, power: 1, defense: 0, strength: 1 },
    passive: { id: 'corazon_desbocado', name: 'Corazón Desbocado', description: 'Con menos de la mitad de tu vida, tus golpes hacen un 50 % más y tus técnicas un 30 % más.' },
    kit: [
      { techniqueId: 'puno_ardiente', level: 1 },
      { techniqueId: 'embestida_de_llamas', level: 4 },
      { techniqueId: 'ultimo_aliento', level: 8 },
    ],
  },
  raizo: {
    id: 'raizo',
    role: 'Coloso',
    playstyle: 'Muralla eléctrica: muchísima vida y Fuerza, y quien le pega de cerca se lleva una descarga de vuelta.',
    mods: { maxHp: 10, maxKiro: -3, power: 1, defense: 1, strength: 2 },
    passive: { id: 'armadura_de_trueno', name: 'Armadura de Trueno', description: 'Los enemigos que te golpean cuerpo a cuerpo reciben una descarga (2 de daño, más 1 cada 3 niveles).' },
    kit: [
      { techniqueId: 'golpe_de_trueno', level: 1 },
      { techniqueId: 'garra_de_relampago', level: 4 },
      { techniqueId: 'tormenta_cercana', level: 8 },
    ],
  },
  hanae: {
    id: 'hanae',
    role: 'Sanadora',
    playstyle: 'Se cura de casi todo: cura un 50 % más y, una vez por sector, el primer golpe que la deja al borde de la muerte la recompone. Y pega con una fuerza que no se espera.',
    mods: { maxHp: 4, maxKiro: 4, power: 0, defense: 0, strength: 1 },
    passive: { id: 'sello_de_vida', name: 'Sello de Vida', description: 'Toda curación rinde un 50 % más. Una vez por sector, si caes por debajo del 30 % de vida, recuperas el 40 % de tu vida máxima.' },
    kit: [
      { techniqueId: 'rocio_restaurador', level: 1 },
      { techniqueId: 'puno_de_la_sanadora', level: 4 },
      { techniqueId: 'mil_curaciones', level: 8 },
    ],
  },
  kozan: {
    id: 'kozan',
    role: 'Ermitaño',
    playstyle: 'Reúne la energía de la tierra: recupera kiro solo y sus invocaciones (el sapo de piedra) duran mucho más.',
    mods: { maxHp: 0, maxKiro: 6, power: -1, defense: 0, strength: 0 },
    passive: { id: 'modo_ermitano', name: 'Modo Ermitaño', description: 'Recuperas 1 de kiro cada 3 rondas y tus invocaciones duran un 50 % más.' },
    kit: [
      { techniqueId: 'invocar_sapo', level: 1 },
      { techniqueId: 'lanzar_roca', level: 4 },
      { techniqueId: 'temblor_profundo', level: 8 },
    ],
  },
  haruki: {
    id: 'haruki',
    role: 'Duelista veloz',
    playstyle: 'Frágil pero casi imposible de tocar: esquiva uno de cada cuatro golpes y se lanza sobre el enemigo desde lejos.',
    mods: { maxHp: -2, maxKiro: 2, power: 1, defense: -1, strength: 0 },
    passive: { id: 'marca_del_instante', name: 'Marca del Instante', description: 'Un 25 % de los golpes que recibes los esquivas del todo.' },
    kit: [
      { techniqueId: 'corte_de_aire', level: 1 },
      { techniqueId: 'destello_fugaz', level: 4 },
      { techniqueId: 'estocada_de_destello', level: 8 },
    ],
  },
  kagetora: {
    id: 'kagetora',
    role: 'Señor de la guerra',
    playstyle: 'El más completo de todos: fuego potente, vida de sobra y una voluntad que se alimenta de cada enemigo que cae.',
    mods: { maxHp: 4, maxKiro: 4, power: 1, defense: 1, strength: 1 },
    passive: { id: 'voluntad_de_hierro', name: 'Voluntad de Hierro', description: 'Tus técnicas de daño hacen un 20 % más y cada enemigo que derrotas te da +2 de vida y +1 de kiro.' },
    kit: [
      { techniqueId: 'lengua_de_fuego', level: 1 },
      { techniqueId: 'ola_de_fuego_negro', level: 4 },
      { techniqueId: 'llama_del_abismo', level: 8 },
    ],
  },
  sojiro: {
    id: 'sojiro',
    role: 'Guardián del bosque',
    playstyle: 'Piedra que echa raíces: se regenera solo, sus curas rinden más y ata a los enemigos con ramas y raíces.',
    mods: { maxHp: 6, maxKiro: 4, power: -1, defense: 0, strength: 0 },
    passive: { id: 'bosque_vivo', name: 'Bosque Vivo', description: 'Recuperas 1 de vida cada 3 rondas y toda curación rinde un 25 % más.' },
    kit: [
      { techniqueId: 'raices_vivas', level: 1 },
      { techniqueId: 'rocio_restaurador', level: 4 },
      { techniqueId: 'gran_bosque', level: 8 },
    ],
  },
  sota: {
    id: 'sota',
    role: 'Ilusionista',
    playstyle: 'Pelea con la mirada y con cuervos: cega y aturde durante más tiempo, esquiva y llena el campo de aves.',
    mods: { maxHp: -4, maxKiro: 6, power: 0, defense: -1, strength: 0 },
    passive: { id: 'ojo_del_cuervo', name: 'Ojo del Cuervo', description: 'Esquivas un 15 % de los golpes y la ceguera y el aturdimiento que provocas duran 2 rondas más.' },
    kit: [
      { techniqueId: 'plumas_de_cuervo', level: 1 },
      { techniqueId: 'aliento_ardiente', level: 4 },
      { techniqueId: 'bandada_de_ceniza', level: 8 },
    ],
  },
  hisoka: {
    id: 'hisoka',
    role: 'Estratega',
    playstyle: 'Gana la partida antes de empezarla: ata y frena a los enemigos más tiempo y a los inmovilizados les hace mucho más daño.',
    mods: { maxHp: -2, maxKiro: 6, power: -1, defense: 0, strength: 0 },
    passive: { id: 'mente_fria', name: 'Mente Fría', description: 'Atar y frenar dura 2 rondas más; los enemigos atados, frenados o aturdidos reciben un 30 % más de daño.' },
    kit: [
      { techniqueId: 'sombra_atadora', level: 1 },
      { techniqueId: 'muro_de_pizarra', level: 4 },
      { techniqueId: 'jaque_mate', level: 8 },
    ],
  },
  kaien: {
    id: 'kaien',
    role: 'Bestia marina',
    playstyle: 'Pega con todo y no se cansa: mucha vida y defensa, y cada golpe que da le devuelve vida y kiro.',
    mods: { maxHp: 8, maxKiro: -2, power: 1, defense: 1, strength: 1 },
    passive: { id: 'sed_de_marea', name: 'Sed de Marea', description: 'Cada golpe cuerpo a cuerpo que das te cura 1 de vida y te devuelve 1 de kiro.' },
    kit: [
      { techniqueId: 'corriente_del_tiburon', level: 1 },
      { techniqueId: 'torrente', level: 4 },
      { techniqueId: 'mar_embravecido', level: 8 },
    ],
  },
  senri: {
    id: 'senri',
    role: 'Tirador',
    playstyle: 'Mata de lejos: todo lo que impacta a tres o más casillas de distancia hace un 30 % más de daño.',
    mods: { maxHp: -4, maxKiro: 4, power: 1, defense: -1, strength: 0 },
    passive: { id: 'mira_fulgurante', name: 'Mira Fulgurante', description: 'Tus técnicas, tus golpes a distancia y tus arrojadizas hacen un 30 % más contra enemigos a 3 o más casillas.' },
    kit: [
      { techniqueId: 'disparo_fulgurante', level: 1 },
      { techniqueId: 'relampago', level: 4 },
      { techniqueId: 'lluvia_de_agujas', level: 8 },
    ],
  },
};

/** Orden en que se muestran en la pantalla de selección. */
export const CHARACTER_ORDER: readonly HeroId[] = HERO_IDS;

/** Con quién se puede empezar desde la primera partida; los demás se desbloquean al reclutarlos durante la expedición. */
export const STARTING_ROSTER: readonly HeroId[] = STARTING_HEROES;

export const characterFor = (id: HeroId): CharacterDef => CHARACTERS[id];

/** Técnicas del kit que ya se han desbloqueado a un nivel dado (en el orden del kit). */
export function kitAt(id: HeroId, level: number): string[] {
  return CHARACTERS[id].kit.filter((k) => k.level <= level).map((k) => k.techniqueId);
}

/** ¿Tiene el jugador esta pasiva? */
export const hasPassive = (p: { passive: PassiveId | null }, passive: PassiveId): boolean => p.passive === passive;

/** Estadísticas de partida del personaje: las base más sus ajustes. */
export function startingStats(id: HeroId): { maxHp: number; maxKiro: number; power: number; defense: number; strength: number } {
  const m = CHARACTERS[id].mods;
  const b = BALANCE.player;
  return {
    maxHp: Math.max(1, b.maxHp + m.maxHp),
    maxKiro: Math.max(0, b.maxKiro + m.maxKiro),
    power: Math.max(1, b.power + m.power),
    defense: Math.max(0, b.defense + m.defense),
    strength: Math.max(0, b.strength + m.strength),
  };
}

/**
 * Técnicas que NO te da el nivel y que se consiguen con manuales, maestros o jefes: las «aprendibles» de tus afinidades y
 * las comunes, más las de tu afinidad de nacimiento que no están en tu kit (antes salían por nivel). Las de fusión van aparte.
 */
export function teachableFor(p: { hero: HeroId; affinity: Affinity; affinity2: Affinity | null }): string[] {
  const kit = new Set(CHARACTERS[p.hero].kit.map((k) => k.techniqueId));
  const mine = affinitiesOf(p);
  return Object.values(TECHNIQUES)
    .filter((t) => !t.fusion && !t.heroOnly && !kit.has(t.id) && (t.affinity === null || mine.includes(t.affinity)) && (t.learnable || t.affinity === p.affinity))
    .map((t) => t.id);
}
