import type { GameState } from '../../core/types';
import { getZone } from '../../content/world';
/**
 * Paletas y ambientes. La estética depende de cuántos jefes has derrotado: todos los sectores de una zona se ven igual y el
 * aspecto cambia al caer su jefe (ver `themeFor`).
 */
export interface Theme {
  name: string;
  /** Losas del suelo (dos tonos entre los que se mezclan) y juntas. */
  floorA: string;
  floorB: string;
  grout: string;
  /** Roca de pared: cara frontal (ladrillos), cima, y masa interior. */
  faceLight: string;
  faceDark: string;
  mortar: string;
  roof: string;
  roofDark: string;
  lip: string;
  /** Acento de superficie: musgo, sal, ceniza. */
  accent: string;
  accent2: string;
  /** Color de la oscuridad (niebla) y de la luz cálida del jugador. */
  fog: string;
  glow: string;
  ambient: 'luciernagas' | 'sal' | 'brasas' | 'chispas' | 'nieve' | 'estrellas';
  ambientColor: string;
  /** Variante de decoración del suelo. */
  deco: 'hierba' | 'cristal' | 'grieta';
  /** Cómo son las paredes de la zona (piedra por defecto) y cómo se ve su salida (escalera por defecto). */
  wall?: WallStyle;
  gate?: GateStyle;
}

/** Material de las paredes: ladrillo de piedra, árboles apretados, tierra con raíces o bloques de hielo. */
export type WallStyle = 'piedra' | 'arboles' | 'raices' | 'hielo';
/** Aspecto de la salida del sector, tallada en un nicho de la pared (`escalera` es el aspecto clásico). */
export type GateStyle = 'escalera' | 'bosque' | 'madriguera' | 'arco' | 'mina' | 'sumidero' | 'portal' | 'huesos' | 'cueva' | 'bronce';

export const THEMES: readonly Theme[] = [
  {
    name: 'Bosque del Umbral',
    floorA: '#7a8769',
    floorB: '#8b9879',
    grout: '#3a4434',
    faceLight: '#7b7466',
    faceDark: '#4f4a42',
    mortar: '#2f2c27',
    roof: '#3d4a3a',
    roofDark: '#232c24',
    lip: '#a7a28d',
    accent: '#7bb15a',
    accent2: '#b8d96a',
    fog: '#05080a',
    glow: '#ffd9a0',
    ambient: 'luciernagas',
    ambientColor: '#e8f58a',
    deco: 'hierba',
  },
  {
    name: 'Catacumbas de Sal',
    floorA: '#7b869b',
    floorB: '#8d98ad',
    grout: '#394152',
    faceLight: '#7d869a',
    faceDark: '#505869',
    mortar: '#2b303c',
    roof: '#3a4152',
    roofDark: '#1f2430',
    lip: '#b6c0d6',
    accent: '#dfe9f5',
    accent2: '#8fb8ff',
    fog: '#04060d',
    glow: '#d8e6ff',
    ambient: 'sal',
    ambientColor: '#e6f0ff',
    deco: 'cristal',
  },
  {
    name: 'Santuario de Ceniza',
    floorA: '#6c607f',
    floorB: '#7d7194',
    grout: '#2f2640',
    faceLight: '#6e6078',
    faceDark: '#41364c',
    mortar: '#231c2a',
    roof: '#2f2539',
    roofDark: '#171120',
    lip: '#a592b8',
    accent: '#ff8a3d',
    accent2: '#ffd36a',
    fog: '#07040b',
    glow: '#ffb38a',
    ambient: 'brasas',
    ambientColor: '#ff9a4d',
    deco: 'grieta',
  },
];

/** Raíces Hundidas: la segunda zona, bajo la cripta (tierra parda, raíces y hongos luminosos: nada que ver con el bosque verde). */
const ROOTS: Theme = {
  name: 'Raíces Hundidas',
  floorA: '#8a6c4d',
  floorB: '#9b7b58',
  grout: '#3a2818',
  faceLight: '#6f4f38',
  faceDark: '#46301f',
  mortar: '#24160d',
  roof: '#3b2819',
  roofDark: '#1c110a',
  lip: '#c49a6a',
  accent: '#4fe0c0',
  accent2: '#c08cff',
  fog: '#080403',
  glow: '#ffcf9a',
  ambient: 'luciernagas',
  ambientColor: '#6ff0d4',
  deco: 'hierba',
};

const T = (t: Theme): Theme => t;

/** Canteras del Trueno Mudo: pizarra azulada, vetas amarillas que chispean y un aire cargado. */
const CANTERAS = T({
  name: 'Canteras del Trueno Mudo',
  floorA: '#6b7080', floorB: '#7b8091', grout: '#2e313d',
  faceLight: '#5d6272', faceDark: '#3a3e4c', mortar: '#1f222b', roof: '#2d303b', roofDark: '#15171e', lip: '#9aa0b4',
  accent: '#ffd84a', accent2: '#8fb8ff', fog: '#05060a', glow: '#ffe9a0', ambient: 'chispas', ambientColor: '#ffe46a', deco: 'cristal',
});

/** Santuario de la Marea Negra: piedra mojada verdinegra y agua que brilla en turquesa. */
const MAREA = T({
  name: 'Santuario de la Marea Negra',
  floorA: '#4a6670', floorB: '#587681', grout: '#1c2d34',
  faceLight: '#44606a', faceDark: '#2a3f48', mortar: '#14232a', roof: '#1f3640', roofDark: '#0e1b21', lip: '#7fb2bd',
  accent: '#2fe0d0', accent2: '#5a8cff', fog: '#02080b', glow: '#b8f0ff', ambient: 'sal', ambientColor: '#9ff5ee', deco: 'cristal',
});

/** Observatorio Roto: ruinas índigo bajo un cielo de estrellas que titilan. */
const OBSERVATORIO = T({
  name: 'Observatorio Roto',
  floorA: '#5a5a86', floorB: '#6a6a98', grout: '#23233f',
  faceLight: '#52527c', faceDark: '#34345a', mortar: '#1a1a30', roof: '#2a2a4a', roofDark: '#12122a', lip: '#a5a5e0',
  accent: '#ffe9a8', accent2: '#c79cff', fog: '#04040f', glow: '#e0d8ff', ambient: 'estrellas', ambientColor: '#fff2b8', deco: 'cristal',
});

/** Yermo de las Mil Campanas: hueso y ceniza gris, grietas y copos de ceniza que caen sin ruido. */
const YERMO = T({
  name: 'Yermo de las Mil Campanas',
  floorA: '#8a867a', floorB: '#9a968a', grout: '#3b3830',
  faceLight: '#8a8578', faceDark: '#5a574d', mortar: '#2a2822', roof: '#4a473e', roofDark: '#22201b', lip: '#c9c4b0',
  accent: '#c9d4c0', accent2: '#e8e2d0', fog: '#07070a', glow: '#f2ead0', ambient: 'nieve', ambientColor: '#b8b4a8', deco: 'grieta',
});

/** Cumbre Sorda: hielo azul pálido, cristales blancos y ventisca. */
const CUMBRE = T({
  name: 'Cumbre Sorda',
  floorA: '#9db4c8', floorB: '#adc4d8', grout: '#46586a',
  faceLight: '#8fa8bf', faceDark: '#5e7890', mortar: '#2f4052', roof: '#5b7186', roofDark: '#2a3a4a', lip: '#e8f4ff',
  accent: '#e8f6ff', accent2: '#8fd0ff', fog: '#050a10', glow: '#e6f6ff', ambient: 'nieve', ambientColor: '#ffffff', deco: 'cristal',
});

/** Campanario Hueco: bronce oscuro y oro viejo, grietas incandescentes y brasas que suben. */
const CAMPANARIO = T({
  name: 'Campanario Hueco',
  floorA: '#7a6244', floorB: '#8b7050', grout: '#35271a',
  faceLight: '#6e5638', faceDark: '#43331f', mortar: '#241a10', roof: '#3a2b19', roofDark: '#1a120a', lip: '#d4af6a',
  accent: '#ffd36a', accent2: '#ff8a3d', fog: '#080503', glow: '#ffe0a0', ambient: 'brasas', ambientColor: '#ffcf6a', deco: 'grieta',
});

/** Estética por zona (índice `ZoneDef.theme`); en el modo lineal, por jefes derrotados (0 = Umbral, 1 = Raíces, 2 = Ceniza). */
export const ZONE_THEMES: readonly Theme[] = [
  { ...THEMES[0], wall: 'arboles', gate: 'bosque' },
  { ...ROOTS, wall: 'raices', gate: 'madriguera' },
  { ...THEMES[2], gate: 'arco' },
  { ...CANTERAS, gate: 'mina' },
  { ...MAREA, gate: 'sumidero' },
  { ...OBSERVATORIO, gate: 'portal' },
  { ...YERMO, gate: 'huesos' },
  { ...CUMBRE, wall: 'hielo', gate: 'cueva' },
  { ...CAMPANARIO, gate: 'bronce' },
];
export const themeFor = (bossesDefeated: number): Theme => ZONE_THEMES[Math.min(Math.max(0, bossesDefeated), 2)];

/** Aldea de Hotaru: tierra apisonada cálida, hierba y luciérnagas doradas (el único sitio seguro del mundo). */
const VILLAGE: Theme = {
  name: 'Aldea de Hotaru',
  floorA: '#a39368',
  floorB: '#b3a27a',
  grout: '#54482c',
  faceLight: '#8f6e4c',
  faceDark: '#5c4430',
  mortar: '#30241a',
  roof: '#54402b',
  roofDark: '#2a1e13',
  lip: '#dbbd7c',
  accent: '#8fca6c',
  accent2: '#ffe27a',
  fog: '#0b0906',
  glow: '#ffdca8',
  ambient: 'luciernagas',
  ambientColor: '#ffe27a',
  deco: 'hierba',
};

/**
 * Estética de lo que se está viendo: con mundo, la de la zona (o la aldea); en el modo lineal, la que corresponde
 * a los jefes derrotados.
 */
export function themeForState(s: Pick<GameState, 'world' | 'bossesDefeated'>): Theme {
  if (!s.world) return themeFor(s.bossesDefeated);
  const zone = s.world.zone ? getZone(s.world.zone) : undefined;
  return zone ? ZONE_THEMES[Math.min(Math.max(0, zone.theme), ZONE_THEMES.length - 1)] : VILLAGE;
}
