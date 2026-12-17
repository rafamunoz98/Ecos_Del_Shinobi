/*
 * El mundo (Hito 7): una aldea que hace de centro y un mapa de zonas entre las que se elige destino, al estilo de
 * «Pokémon Mundo Misterioso». Cada zona son sectores consecutivos (los dos primeros normales y el último con jefe).
 * Los datos son puros: ni el motor ni la interfaz tienen zonas escritas a mano.
 */

import { ECOS } from './ecos';

export interface ZoneDef {
  id: string;
  name: string;
  /** Una línea para el cartel del mundo. */
  blurb: string;
  /** Sectores normales de la zona (sin contar el del jefe). */
  levels: number;
  /** Número (global) del primer sector de la zona y del último: el último es la ARENA del jefe, un piso propio. */
  first: number;
  last: number;
  /** Estética (índice en `ZONE_THEMES`): 0 bosque, 1 raíces, 2 ceniza, 3 canteras, 4 marea, 5 observatorio, 6 yermo, 7 cumbre, 8 campanario. */
  theme: number;
  /** Nivel recomendado para entrar (orientativo: el cartel lo muestra). */
  recommended: number;
  /** Zona final de la historia: al completarla empieza el desenlace. */
  final?: boolean;
  /** Cámara opcional (no cuenta para la historia ni para el recuento de zonas): la de un Eco Primordial. */
  optional?: boolean;
  /** Eco Primordial que duerme en esta cámara (ver content/ecos). */
  eco?: string;
  /** Zona que hay que completar antes (null = abierta desde el principio). */
  requires: string | null;
  /** Enemigo jefe de la arena y su nombre para mostrar. */
  bossId: string;
  bossName: string;
}

/** Estéticas naturales (bosque, raíces, marea, cumbre): su salida es siempre un hueco en la pared (arco de árboles, madriguera, sumidero, cueva). */
export const NATURAL_THEMES: readonly number[] = [0, 1, 4, 7];
export const hasWallExit = (z: Pick<ZoneDef, 'theme'> | undefined | null): boolean => !!z && NATURAL_THEMES.includes(z.theme);

type ZoneSpec = Omit<ZoneDef, 'first' | 'last'>;

/** Cada zona es más larga que la anterior: `levels` sectores normales y, tras ellos, el piso del jefe. */
const ZONE_SPECS: readonly ZoneSpec[] = [
  {
    id: 'umbral',
    name: 'Bosque del Umbral',
    blurb: 'Un bosque oscuro donde las campanas aún suenan entre los árboles. Aquí empieza el rastro del Círculo.',
    levels: 5,
    theme: 0,
    recommended: 1,
    requires: null,
    bossId: 'sokan_predicador',
    bossName: 'Sōkan, Predicador Hueco',
  },
  {
    id: 'raices',
    name: 'Raíces Hundidas',
    blurb: 'Cuevas de raíces vivas y esporas. Un titiritero de hilos rotos guarda el paso.',
    levels: 6,
    theme: 1,
    recommended: 5,
    requires: 'umbral',
    bossId: 'yugiri_hilo_roto',
    bossName: 'Yūgiri, el Hilo Roto',
  },
  {
    id: 'ceniza',
    name: 'Santuario de Ceniza',
    blurb: 'Un santuario quemado donde las brasas no se apagan. Quien lo guarda calló a su aldea con fuego.',
    levels: 6,
    theme: 2,
    recommended: 10,
    requires: 'raices',
    bossId: 'kagaribi_pira_muda',
    bossName: 'Kagaribi, la Pira Muda',
  },
  {
    id: 'canteras',
    name: 'Canteras del Trueno Mudo',
    blurb: 'Minas de veta conductora donde la tormenta vive bajo tierra y nadie oye el trueno.',
    levels: 6,
    theme: 3,
    recommended: 15,
    requires: 'ceniza',
    bossId: 'raiko_el_sordo',
    bossName: 'Raikō, el Sordo',
  },
  {
    id: 'marea',
    name: 'Santuario de la Marea Negra',
    blurb: 'Canales y compuertas inundados de una marea que no refleja el cielo. Una espada bebe allí.',
    levels: 7,
    theme: 4,
    recommended: 20,
    requires: 'canteras',
    bossId: 'gyoko_marea_negra',
    bossName: 'Gyōkō, Espada de la Marea Negra',
  },
  {
    id: 'observatorio',
    name: 'Observatorio Roto',
    blurb: 'Torres astrales con las lentes agrietadas. Desde ellas alguien lo vigila todo, incluido tu paso.',
    levels: 7,
    theme: 5,
    recommended: 25,
    requires: 'marea',
    bossId: 'hoshi_la_observadora',
    bossName: 'Hōshi, la Observadora',
  },
  {
    id: 'yermo',
    name: 'Yermo de las Mil Campanas',
    blurb: 'El campo donde sonaron las mil campanas de la Noche. Allí no suena nada, y eso es lo peor.',
    levels: 7,
    theme: 6,
    recommended: 30,
    requires: 'observatorio',
    bossId: 'kukyo_tanido_ausente',
    bossName: 'Kūkyo, el Tañido Ausente',
  },
  {
    id: 'cumbre',
    name: 'Cumbre Sorda',
    blurb: 'Un pico tan alto que el viento arrancó hasta su nombre. Sube quien aún quiere oír la campana mayor.',
    levels: 8,
    theme: 7,
    recommended: 35,
    requires: 'yermo',
    bossId: 'kogarashi_viento_desnudo',
    bossName: 'Kogarashi, el Viento Desnudo',
  },
  {
    id: 'campanario',
    name: 'Campanario Hueco',
    blurb: 'La gran torre del Círculo, con la campana mayor suspendida en lo alto. Aquí acaba el rastro.',
    levels: 8,
    theme: 8,
    recommended: 40,
    requires: 'cumbre',
    bossId: 'okane_badajo_mayor',
    bossName: 'Ōkane, el Badajo Mayor',
    final: true,
  },
];

/**
 * Las cámaras de los Ecos Primordiales (Hito 8.4): una por Eco, opcionales, con un solo piso (la arena del Eco). Se abren al completar
 * la zona de la que cuelgan y se numeran después de la campaña (70 en adelante).
 */
const ECO_SPECS: readonly ZoneSpec[] = ECOS.map((e): ZoneSpec => {
  const parent = ZONE_SPECS.find((z) => z.id === e.after) as ZoneSpec;
  return {
    id: e.zoneId,
    name: `Cámara de ${e.name}`,
    blurb: `${e.name}, ${e.epithet}, duerme aquí desde antes de las campanas. Vencerlo es opcional: después decides qué hacer con su Eco.`,
    levels: 0,
    theme: parent.theme,
    recommended: parent.recommended + 4,
    requires: e.after,
    bossId: e.bossId,
    bossName: `${e.name}, ${e.epithet}`,
    optional: true,
    eco: e.id,
  };
});

/** Las zonas con sus sectores numerados seguidos: la primera ocupa 1..6, la siguiente 7..13... */
export const ZONES: readonly ZoneDef[] = (() => {
  let cursor = 1;
  return [...ZONE_SPECS, ...ECO_SPECS].map((z) => {
    const first = cursor;
    const last = first + z.levels;
    cursor = last + 1;
    return { ...z, first, last };
  });
})();

/** Las zonas de la campaña (sin las cámaras opcionales de los Ecos). */
export const MAIN_ZONES: readonly ZoneDef[] = ZONES.filter((z) => !z.optional);

/** Números de sector que son arena de jefe (una por zona). */
export const ZONE_BOSS_FLOORS: readonly number[] = ZONES.map((z) => z.last);

export const VILLAGE_NAME = 'Aldea de Hotaru';

export function getZone(id: string): ZoneDef | undefined {
  return ZONES.find((z) => z.id === id);
}

/** Zona a la que pertenece un sector (null en la aldea, que es el sector 0). */
export function zoneOfFloor(floor: number): ZoneDef | undefined {
  return ZONES.find((z) => floor >= z.first && floor <= z.last);
}

/** Zonas que se abren al completar `id`. */
export function zonesUnlockedBy(id: string): ZoneDef[] {
  return ZONES.filter((z) => z.requires === id);
}

/** Id de la opción del cartel del mundo para viajar a una zona. */
export const travelOptionId = (zone: string): string => `ir_${zone}`;
