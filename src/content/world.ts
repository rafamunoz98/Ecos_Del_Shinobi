/*
 * El mundo (Hito 7): una aldea que hace de centro y un mapa de zonas entre las que se elige destino, al estilo de
 * «Pokémon Mundo Misterioso». Cada zona son sectores consecutivos (los dos primeros normales y el último con jefe).
 * Los datos son puros: ni el motor ni la interfaz tienen zonas escritas a mano.
 */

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
  /** Estética (índice en `ZONE_THEMES`): 0 bosque, 1 raíces, 2 ceniza. */
  theme: number;
  /** Zona que hay que completar antes (null = abierta desde el principio). */
  requires: string | null;
  /** Enemigo jefe de la arena y su nombre para mostrar. */
  bossId: string;
  bossName: string;
}

type ZoneSpec = Omit<ZoneDef, 'first' | 'last'>;

/** Cada zona es más larga que la anterior: `levels` sectores normales y, tras ellos, el piso del jefe. */
const ZONE_SPECS: readonly ZoneSpec[] = [
  {
    id: 'umbral',
    name: 'Bosque del Umbral',
    blurb: 'Un bosque oscuro donde las campanas aún suenan entre los árboles. Aquí empieza el rastro del Círculo.',
    levels: 5,
    theme: 0,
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
    requires: 'umbral',
    bossId: 'yugiri_hilo_roto',
    bossName: 'Yūgiri, el Hilo Roto',
  },
];

/** Las zonas con sus sectores numerados seguidos: la primera ocupa 1..6, la siguiente 7..13... */
export const ZONES: readonly ZoneDef[] = (() => {
  let cursor = 1;
  return ZONE_SPECS.map((z) => {
    const first = cursor;
    const last = first + z.levels;
    cursor = last + 1;
    return { ...z, first, last };
  });
})();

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
