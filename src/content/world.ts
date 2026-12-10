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
  /** Profundidad (número de sector) del primer y del último sector de la zona: el último tiene al jefe. */
  first: number;
  last: number;
  /** Estética (índice en `ZONE_THEMES`): 0 bosque, 1 raíces, 2 ceniza. */
  theme: number;
  /** Zona que hay que completar antes (null = abierta desde el principio). */
  requires: string | null;
  /** Jefe del último sector (nombre para mostrar; el enemigo real lo da `BOSS_BY_FLOOR`). */
  bossName: string;
}

export const ZONES: readonly ZoneDef[] = [
  {
    id: 'umbral',
    name: 'Bosque del Umbral',
    blurb: 'Un bosque oscuro donde las campanas aún suenan entre los árboles. Aquí empieza el rastro del Círculo.',
    first: 1,
    last: 3,
    theme: 0,
    requires: null,
    bossName: 'Sōkan, Predicador Hueco',
  },
  {
    id: 'raices',
    name: 'Raíces Hundidas',
    blurb: 'Cuevas de raíces vivas y esporas. Un titiritero de hilos rotos guarda el paso.',
    first: 4,
    last: 6,
    theme: 1,
    requires: 'umbral',
    bossName: 'Yūgiri, el Hilo Roto',
  },
];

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
