import type { Affinity } from '../core/types';
import { BALANCE } from './balance';
import { TECHNIQUES, affinitiesOf } from './techniques';

/**
 * Personajes jugables. Antes la afinidad inicial se sorteaba con la semilla; ahora se ELIGE el shinobi antes de empezar. Cada
 * uno tiene su propio estilo de juego (rol, reparto de estadísticas, una pasiva que cambia las reglas y un KIT FIJO de tres
 * técnicas que va aprendiendo con los niveles). Son personajes originales del universo de Ecos del Shinobi; su aspecto está en
 * `heroes.ts` y su identidad (id) coincide con la afinidad con la que nacen, de ahí que `Player.affinity` sirva de id.
 */

export type PassiveId = 'piel_de_granito' | 'marea_viva' | 'brasa_callada' | 'relampago_blanco' | 'mil_sombras';

export interface PassiveDef {
  id: PassiveId;
  name: string;
  description: string;
}

export interface CharacterDef {
  id: Affinity;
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

export const CHARACTERS: Record<Affinity, CharacterDef> = {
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
};

/** Orden en que se muestran en la pantalla de selección. */
export const CHARACTER_ORDER: readonly Affinity[] = ['piedra', 'marea', 'ascua', 'rayo', 'vendaval'];

export const characterFor = (id: Affinity): CharacterDef => CHARACTERS[id];

/** Técnicas del kit que ya se han desbloqueado a un nivel dado (en el orden del kit). */
export function kitAt(id: Affinity, level: number): string[] {
  return CHARACTERS[id].kit.filter((k) => k.level <= level).map((k) => k.techniqueId);
}

/** ¿Tiene el jugador esta pasiva? */
export const hasPassive = (p: { passive: PassiveId | null }, passive: PassiveId): boolean => p.passive === passive;

/** Estadísticas de partida del personaje: las base más sus ajustes. */
export function startingStats(id: Affinity): { maxHp: number; maxKiro: number; power: number; defense: number; strength: number } {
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
export function teachableFor(p: { affinity: Affinity; affinity2: Affinity | null }): string[] {
  const kit = new Set(CHARACTERS[p.affinity].kit.map((k) => k.techniqueId));
  const mine = affinitiesOf(p);
  return Object.values(TECHNIQUES)
    .filter((t) => !t.fusion && !kit.has(t.id) && (t.affinity === null || mine.includes(t.affinity)) && (t.learnable || t.affinity === p.affinity))
    .map((t) => t.id);
}
