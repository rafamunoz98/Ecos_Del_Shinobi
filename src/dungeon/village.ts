import type { GeneratedLevel } from './generator';
import { levelFromRoom } from './ascii';

/**
 * Aldea de Hotaru: el centro del mundo. Un único mapa pequeño y fijo, sin enemigos:
 * V santuario (checkpoint) · W cartel del mundo · P la Peregrina · m mercader · F mesa de forja · @ llegada.
 */
export const VILLAGE_ROWS: readonly string[] = [
  '##############################',
  '#..........########..........#',
  '#..####..b..........b.####...#',
  '#..####...............####...#',
  '#.............P..............#',
  '#...F...................m....#',
  '#..........b......b..........#',
  '#..........................b.#',
  '#.b...........V..............#',
  '#......................b.....#',
  '#.....b...................W..#',
  '#.............@..............#',
  '#.......b............b.......#',
  '#............................#',
  '#............................#',
  '##############################',
];

export function villageLevel(): GeneratedLevel {
  const l = levelFromRoom(VILLAGE_ROWS);
  return {
    map: l.map,
    playerStart: l.playerStart,
    exit: { ...l.playerStart },
    enemies: [],
    chests: [],
    npcs: l.npcs,
    scrolls: [],
    drops: [],
    vault: null,
    challenge: null,
    challengeNook: null,
    secret: null,
    secretKind: null,
    hazards: [],
    rooms: [],
    bossRoom: null,
  };
}
