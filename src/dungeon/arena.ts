import { ENEMIES } from '../content/enemies';
import type { GameMap, TerrainKind, Vec } from '../core/types';
import type { GeneratedLevel, Room } from './generator';
import { createBoss } from './spawn';

/*
 * Piso propio del jefe (mundo por zonas). No es un sector procedural: es una arena fija, pensada para el combate.
 *   · una antesala donde llegas (con una poción de sanación y un respiro),
 *   · una puerta doble, y tras ella la arena: un salón con pilares para cubrirse,
 *   · al fondo, la salida (sellada mientras el jefe viva) y el jefe delante de ella.
 * No hay más enemigos, cofres ni desafíos: el sector es solo del jefe.
 */

const W = 42;
const H = 22;

const ANTE: Room = { x: 2, y: 8, w: 8, h: 6 };
const ARENA: Room = { x: 13, y: 2, w: 26, h: 18 };

/** Pilares de 2×2 repartidos por la arena (dejan libre el pasillo central y los bordes). */
const PILLARS: readonly Vec[] = [
  { x: 18, y: 5 },
  { x: 18, y: 15 },
  { x: 25, y: 8 },
  { x: 25, y: 12 },
  { x: 32, y: 5 },
  { x: 32, y: 15 },
];

export function arenaLevel(bossId: string, _floor: number): GeneratedLevel {
  const tiles: TerrainKind[] = new Array<TerrainKind>(W * H).fill('wall');
  const set = (x: number, y: number, t: TerrainKind): void => {
    tiles[y * W + x] = t;
  };
  const carve = (r: Room): void => {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) set(x, y, 'floor');
  };
  carve(ANTE);
  carve(ARENA);
  carve({ x: 10, y: 10, w: 3, h: 2 }); // pasillo entre la antesala y la arena
  set(12, 10, 'door');
  set(12, 11, 'door');
  for (const p of PILLARS) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) set(p.x + dx, p.y + dy, 'wall');
  const exit: Vec = { x: 39, y: 10 };
  set(exit.x, exit.y, 'exit');
  set(exit.x, exit.y + 1, 'floor');

  const map: GameMap = { width: W, height: H, tiles };
  const playerStart: Vec = { x: 3, y: 10 };
  const bossSpot: Vec = { x: 35, y: 10 };
  const boss = createBoss(ENEMIES[bossId], 'enemy-0', bossSpot);
  return {
    map,
    playerStart,
    exit,
    enemies: [boss],
    chests: [],
    npcs: [],
    scrolls: [],
    // Un respiro antes del combate: la sanación está en la antesala (nada de explorar para encontrarla).
    drops: [{ pos: { x: 7, y: 9 }, itemId: 'pocion:sanacion', count: 1 }],
    vault: null,
    challenge: null,
    challengeNook: null,
    secret: null,
    secretKind: null,
    hazards: [],
    rooms: [ANTE, ARENA],
    bossRoom: ARENA,
  };
}
