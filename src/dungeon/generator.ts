import { BALANCE } from '../content/balance';
import { PERMANENT_HAZARD } from '../core/terrain';
import { DIRS, fromIdx, idx, inBounds, isStandable, isWalkable, manhattan } from '../core/grid';
import { mixSeed, Rng } from '../core/rng';
import { BOSS_BY_FLOOR, BOSS_FLOORS, BOSS_ID, ENEMIES } from '../content/enemies';
import { GROUND_LOOT, MANUAL_FUSION, MANUAL_ITEM, VAULT_EXTRAS, VAULT_GEAR, coinAmount, lootTableFor, type LootEntry } from '../content/items';
import { echoKind, echoStats, ECHO_FLOORS, type EchoRecord } from '../content/echo';
import { RECRUITS, recruitKind } from '../content/recruits';
import { ALTAR_KIND, NPC_BY_FLOOR, altarOffer, captiveKind, notesForFloor } from '../content/story';
import type { Affinity, ChallengeKind, HeroId, Chest, Drop, Enemy, GameMap, Hazard, Npc, Scroll, TerrainKind, Vec } from '../core/types';
import { arenaLevel } from './arena';
import { createBoss, createEnemy, pickEnemyDef } from './spawn';

export interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Cámara sellada: sala pequeña cerrada por una puerta con candado (terreno 'locked'). */
export interface Vault {
  door: Vec;
  /** Casillas interiores (3×3). */
  cells: Vec[];
}

/** Minidesafío de un sector: una recompensa tras un obstáculo que se resuelve con un objeto asegurado en el propio sector. */
export type Challenge = ChallengeKind;

/** Objeto asegurado (sin identificar, en pila de 2) que resuelve cada minidesafío. */
export const CHALLENGE_ITEM: Record<Challenge, string> = {
  zarzal: 'pocion:ignea',
  grieta: 'pergamino:explosivo',
  isla: 'pocion:levitacion',
};

/** Identificador de la mesa de forja entre los PNJ. */
export const FORGE_KIND = 'mesa_forja';

/** Sectores de mazmorra con mesa de forja. Desde el Hito 9.6 ninguno: la forja, el taller y la botica están en la aldea (el baúl también). */
export function isForgeFloor(floor: number): boolean {
  return (BALANCE.forgeFloors as readonly number[]).includes(floor);
}

export interface GeneratedLevel {
  map: GameMap;
  playerStart: Vec;
  exit: Vec;
  enemies: Enemy[];
  chests: Chest[];
  npcs: Npc[];
  scrolls: Scroll[];
  /** Objetos sueltos (monedas, consumibles, llaves, el tesoro de la cámara sellada...). */
  drops: Drop[];
  vault: Vault | null;
  /** Minidesafío del sector (null en los sectores de jefe) y su recompensa. */
  challenge: Challenge | null;
  challengeNook: Vault | null;
  /** Cámara oculta (puerta 'secret') y qué esconde. */
  secret: Vault | null;
  secretKind: string | null;
  /** Charcos naturales del sector (permanentes: solo el fuego los evapora). */
  hazards: Hazard[];
  rooms: Room[];
  /** Sala del jefe (la de la salida) en el último sector. */
  bossRoom: Room | null;
}

export interface LevelParams {
  seed: number;
  floor: number;
  width?: number;
  height?: number;
  /** Sectores de jefe (3 y 6): la sala de la salida se convierte en la arena del jefe shinobi del sector. */
  boss?: boolean;
  /** Afinidad del compañero cautivo que debe esperar en este sector (solo se pasa donde toca: el sector 2). */
  companion?: Affinity;
  /** Eco de la expedición anterior que espera en este sector (solo se pasa donde toca: ver `echoFloorOf`). */
  echo?: EchoRecord;
  /** Shinobi que esperan en este sector para unirse a ti (mundo por zonas; ver `recruitsOnFloor`). */
  recruits?: readonly HeroId[];
  /** Repetición de una zona ya completada: sin los objetos garantizados de la primera vez (sanación, Fuerza, cámara oculta). */
  revisit?: boolean;
  /** Piso propio del jefe (mundo por zonas): una arena fija con el jefe `bossId` y nada más. Sin esto, el jefe vive en un sector normal. */
  arena?: boolean;
  /** Jefe del sector (por defecto, el de `BOSS_BY_FLOOR`). */
  bossId?: string;
  /** Zona natural (bosque, raíces, marea, cumbre): la salida siempre es un hueco en la pared, nunca una escalera en medio de la sala. */
  wallExit?: boolean;
  /** Sectores que son arena de jefe: delimitan las «fases» para los objetos garantizados (por defecto, los del modo lineal). */
  bossFloors?: readonly number[];
}

const MAX_ATTEMPTS = 50;

/**
 * Cada fase (los sectores previos a un jefe) tiene asegurada una poción de sanación en el suelo, en un sector sin jefe de esa fase
 * que se sortea con la semilla (misma semilla = mismo sector).
 */
export function healFloorOfPhase(seed: number, floor: number, bossFloors: readonly number[] = BOSS_FLOORS): number {
  return phaseFloor(seed, floor, 4242, bossFloors);
}

/**
 * Cada fase tiene además asegurada UNA Poción de Fuerza (la de ese jefe) en otro sector sin jefe de la fase, para tenerla antes
 * de llegar a él. Misma semilla = mismo sector.
 */
export function strengthFloorOfPhase(seed: number, floor: number, bossFloors: readonly number[] = BOSS_FLOORS): number {
  return phaseFloor(seed, floor, 7373, bossFloors);
}

/**
 * Cada fase (los sectores previos a un jefe) esconde UNA cámara oculta en un sector sin jefe de esa fase (misma semilla = mismo sector).
 */
export function secretFloorOfPhase(seed: number, floor: number, bossFloors: readonly number[] = BOSS_FLOORS): number {
  return phaseFloor(seed, floor, 5151, bossFloors);
}

/** Probabilidad (por cien) de que un sector corriente más allá del primero guarde, además, una cámara oculta. */
export const EXTRA_SECRET_PERCENT = 40;

/**
 * ¿Este sector guarda una cámara oculta? Siempre la del sector sorteado de la fase, y además, desde el segundo sector, uno de cada
 * dos o tres (según la semilla). Las cámaras solo se descubren buscando (H); al entrar se avisa de un «aura misteriosa».
 */
export function hasSecretFloor(seed: number, floor: number, bossFloors: readonly number[] = BOSS_FLOORS): boolean {
  if (bossFloors.includes(floor)) return false;
  if (secretFloorOfPhase(seed, floor, bossFloors) === floor) return true;
  return floor >= 2 && mixSeed(seed, floor, 6161) % 100 < EXTRA_SECRET_PERCENT;
}

function phaseFloor(seed: number, floor: number, salt: number, bossFloors: readonly number[]): number {
  const bossFloor = bossFloors.find((b) => b >= floor);
  const start = Math.max(0, ...bossFloors.filter((b) => b < floor)) + 1;
  const end = bossFloor ?? Math.max(floor, start);
  const candidates: number[] = [];
  for (let f = start; f < end; f++) candidates.push(f);
  if (candidates.length === 0) candidates.push(start);
  return candidates[mixSeed(seed, start, salt) % candidates.length];
}

/** Probabilidad de que la salida de un sector corriente sea un nicho en la pared (si no, una escalera en medio de la sala). */
export const EXIT_IN_WALL_CHANCE = 0.65;

/**
 * Un hueco en la pared norte de la sala para la salida: debe ser pared rodeada de pared (nada de pasillos pegados) y con suelo de la
 * sala justo debajo. Se prefiere el más cercano al centro. Devuelve `null` si no hay ninguno.
 */
export function exitNiche(map: GameMap, r: Room): Vec | null {
  const y = r.y - 1;
  if (y < 2) return null;
  const cx = r.x + Math.floor(r.w / 2);
  const wall = (x: number, yy: number): boolean => x >= 0 && yy >= 0 && x < map.width && yy < map.height && map.tiles[yy * map.width + x] === 'wall';
  let best: Vec | null = null;
  for (let x = r.x; x <= r.x + r.w - 1; x++) {
    if (!wall(x, y) || !wall(x - 1, y) || !wall(x + 1, y) || !wall(x, y - 1)) continue;
    if (map.tiles[(y + 1) * map.width + x] !== 'floor') continue;
    if (!best || Math.abs(x - cx) < Math.abs(best.x - cx)) best = { x, y };
  }
  return best;
}

const center = (r: Room): Vec => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) });

/**
 * Casillas del interior de una sala (sin su anillo exterior, así que nunca pegadas a una pared ni a la boca de un pasillo), de la más cercana
 * al centro a la más lejana. Los cofres y demás bultos van ahí: centrados y sin estorbar el paso. El orden entre empates sale del generador.
 */
export function innerCells(r: Room, rng: Rng): Vec[] {
  const out: Vec[] = [];
  for (let y = r.y + 1; y <= r.y + r.h - 2; y++) for (let x = r.x + 1; x <= r.x + r.w - 2; x++) out.push({ x, y });
  const c = center(r);
  return rng.shuffle(out).sort((a, b) => Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y)) - Math.max(Math.abs(b.x - c.x), Math.abs(b.y - c.y)));
}

/** Dos salas "se tocan" si les falta al menos una casilla de pared entre ellas. */
const touches = (a: Room, b: Room): boolean =>
  a.x - 1 < b.x + b.w && a.x + a.w + 1 > b.x && a.y - 1 < b.y + b.h && a.y + a.h + 1 > b.y;

/** Distancia de camino (BFS ortogonal) desde `from`; -1 = inalcanzable. `blocked` son índices intransitables. */
export function distancesFrom(map: GameMap, from: Vec, blocked?: ReadonlySet<number>, standOnly = false): Int32Array {
  const dist = new Int32Array(map.width * map.height).fill(-1);
  const start = idx(map, from);
  const ok = standOnly ? isStandable : isWalkable;
  if (!inBounds(map, from) || !ok(map, from) || blocked?.has(start)) return dist;
  dist[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const c = fromIdx(map, cur);
    for (const d of DIRS) {
      const n = { x: c.x + d.x, y: c.y + d.y };
      if (!inBounds(map, n) || !ok(map, n)) continue;
      const ni = idx(map, n);
      if (dist[ni] !== -1 || blocked?.has(ni)) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

/** Casillas donde se puede estar de pie y que se alcanzan a pie desde `from` (el vacío no cuenta). */
function reachableStand(map: GameMap, from: Vec): number {
  let n = 0;
  for (const d of distancesFrom(map, from, undefined, true)) if (d >= 0) n++;
  return n;
}

export function reachableCount(map: GameMap, from: Vec, blocked?: ReadonlySet<number>): number {
  let n = 0;
  for (const d of distancesFrom(map, from, blocked)) if (d >= 0) n++;
  return n;
}

function carveCorridor(tiles: TerrainKind[], width: number, a: Vec, b: Vec, horizontalFirst: boolean): void {
  const carve = (x: number, y: number): void => {
    tiles[y * width + x] = 'floor';
  };
  const hLine = (y: number, x0: number, x1: number): void => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) carve(x, y);
  };
  const vLine = (x: number, y0: number, y1: number): void => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) carve(x, y);
  };
  if (horizontalFirst) {
    hLine(a.y, a.x, b.x);
    vLine(b.x, a.y, b.y);
  } else {
    vLine(a.x, a.y, b.y);
    hLine(b.y, a.x, b.x);
  }
}

function buildLevel(rng: Rng, width: number, height: number, floor: number, withBoss: boolean, guaranteeHeal: boolean, extra: Rng, guaranteeStrength: boolean, wantSecret: boolean, bossId?: string, wallExit = false): GeneratedLevel | null {
  const tiles: TerrainKind[] = new Array<TerrainKind>(width * height).fill('wall');
  const rooms: Room[] = [];

  // 1. Salas sin solaparse.
  for (let attempt = 0; attempt < 400 && rooms.length < BALANCE.level.targetRooms; attempt++) {
    const w = rng.int(4, 11);
    const h = rng.int(4, 8);
    if (w > width - 2 || h > height - 2) continue;
    const cand: Room = { w, h, x: rng.int(1, width - w - 1), y: rng.int(1, height - h - 1) };
    if (rooms.some((r) => touches(r, cand))) continue;
    rooms.push(cand);
  }
  if (rooms.length < 4) return null;
  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tiles[y * width + x] = 'floor';
  }

  // 2. Conexión: cada sala nueva se une a la más cercana ya conectada (garantiza un único componente).
  const key = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const linked = new Set<string>();
  const link = (a: number, b: number): void => {
    linked.add(key(a, b));
    carveCorridor(tiles, width, center(rooms[a]), center(rooms[b]), rng.chance(0.5));
  };
  const inTree = [0];
  const rest = rooms.map((_, i) => i).slice(1);
  while (rest.length > 0) {
    let best = { a: 0, ri: 0, d: Infinity };
    for (const a of inTree) {
      rest.forEach((b, ri) => {
        const d = manhattan(center(rooms[a]), center(rooms[b]));
        if (d < best.d) best = { a, ri, d };
      });
    }
    const [b] = rest.splice(best.ri, 1);
    link(best.a, b);
    inTree.push(b);
  }
  // Bucles extra para que no sea un árbol puro (más rutas, más decisiones).
  for (let k = 0; k < 3; k++) {
    const a = rng.int(0, rooms.length - 1);
    let bestB = -1;
    let bestD = Infinity;
    rooms.forEach((_, b) => {
      if (b === a || linked.has(key(a, b))) return;
      const d = manhattan(center(rooms[a]), center(rooms[b]));
      if (d < bestD) {
        bestD = d;
        bestB = b;
      }
    });
    if (bestB >= 0) link(a, bestB);
  }

  const map: GameMap = { width, height, tiles };

  // 3. Entrada y salida: la salida es la sala más lejana por camino.
  const startRoom = rng.int(0, rooms.length - 1);
  const playerStart = center(rooms[startRoom]);
  const dist = distancesFrom(map, playerStart);
  let exitRoom = -1;
  let farthest = 0;
  rooms.forEach((r, i) => {
    if (i === startRoom) return;
    const d = dist[idx(map, center(r))];
    if (d > farthest) {
      farthest = d;
      exitRoom = i;
    }
  });
  if (exitRoom < 0) return null;
  // La salida suele tallarse en la pared norte de su sala (un nicho: arco, puerta de árboles, cueva...), y otras veces es una escalera
  // en medio de la sala (`EXIT_IN_WALL_CHANCE`). La arena de un jefe siempre tiene el nicho. Si no cabe un nicho limpio, queda en el centro.
  const nicheRoll = rng.chance(EXIT_IN_WALL_CHANCE); // siempre se consume: el resto del mapa no cambia según la zona
  const wantNiche = nicheRoll || withBoss || wallExit;
  const niche = wantNiche ? exitNiche(map, rooms[exitRoom]) : null;
  if (wallExit && !niche) return null; // en un bosque no se acepta una escalera en medio de la sala: otro intento
  const exit = niche ?? center(rooms[exitRoom]);
  tiles[idx(map, exit)] = 'exit';

  const used = new Set<number>([idx(map, playerStart), idx(map, exit)]);
  const others = rooms.map((_, i) => i).filter((i) => i !== startRoom);
  const bossRoom = withBoss ? rooms[exitRoom] : null;
  // En el último sector la sala de la salida es la arena: sin enemigos ni arbustos aparte del jefe.
  const spawnRooms = others.filter((i) => !withBoss || i !== exitRoom);
  const order = rng.shuffle([...spawnRooms]);
  const randomCell = (r: Room): Vec => ({ x: rng.int(r.x, r.x + r.w - 1), y: rng.int(r.y, r.y + r.h - 1) });

  // 4. Enemigos: lejos de la entrada, repartidos por salas.
  const enemies: Enemy[] = [];
  const enemyCap = Math.min(BALANCE.level.maxEnemies, BALANCE.level.maxEnemiesByFloor[floor - 1] ?? BALANCE.level.maxEnemies);
  const tryPlaceEnemy = (room: Room): boolean => {
    for (let t = 0; t < 20; t++) {
      const c = randomCell(room);
      const i = idx(map, c);
      if (used.has(i) || manhattan(c, playerStart) < 6) continue;
      used.add(i);
      enemies.push(createEnemy(pickEnemyDef(floor, rng), `enemy-${enemies.length}`, c, floor));
      return true;
    }
    return false;
  };
  for (const ri of order) {
    if (enemies.length >= enemyCap) break;
    const room = rooms[ri];
    const roomMax = Math.min(3, 1 + Math.floor((room.w * room.h) / 24));
    const n = rng.int(0, roomMax);
    for (let k = 0; k < n && enemies.length < enemyCap; k++) tryPlaceEnemy(room);
  }
  for (let guard = 0; enemies.length < Math.min(enemyCap, BALANCE.level.minEnemies) && guard < 60; guard++) {
    tryPlaceEnemy(rooms[rng.pick(spawnRooms)]);
  }

  // 5. Cofres: nunca deben cortar el camino (se comprueba que el resto del suelo siga conectado).
  const chests: Chest[] = [];
  const chestCells = new Set<number>();
  const floorCount = tiles.filter((t) => t !== 'wall').length;
  const tryPlaceChest = (room: Room): boolean => {
    for (const c of innerCells(room, rng)) {
      const i = idx(map, c);
      if (used.has(i)) continue;
      const trial = new Set(chestCells).add(i);
      if (reachableCount(map, playerStart, trial) !== floorCount - trial.size) continue;
      chestCells.add(i);
      used.add(i);
      chests.push({ id: `chest-${chests.length}`, pos: c, opened: false });
      return true;
    }
    return false;
  };
  for (const ri of order) {
    if (chests.length >= BALANCE.level.maxChests) break;
    if (rng.chance(0.4)) tryPlaceChest(rooms[ri]);
  }
  for (let guard = 0; chests.length === 0 && guard < 20; guard++) tryPlaceChest(rooms[rng.pick(spawnRooms)]);

  // 6. Decoración con efecto en el juego: arbustos (esconden y tapan la vista) y puertas (tapan la vista).
  const inRoom = (c: Vec): boolean => rooms.some((r) => c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h);
  const clusters = BALANCE.level.bushClusters + (floor >= 2 ? 1 : 0);
  for (let k = 0; k < clusters; k++) {
    const room = rooms[rng.int(0, rooms.length - 1)];
    if (room === bossRoom) continue;
    const centerCell = randomCell(room);
    const radius = rng.int(1, 2);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const c = { x: centerCell.x + dx, y: centerCell.y + dy };
        if (Math.abs(dx) + Math.abs(dy) > radius || !inBounds(map, c) || !inRoom(c)) continue;
        const i = idx(map, c);
        if (tiles[i] !== 'floor' || used.has(i) || !rng.chance(0.8)) continue;
        if (manhattan(c, playerStart) <= 1) continue;
        tiles[i] = 'bush';
      }
    }
  }
  const wallAt = (c: Vec): boolean => !inBounds(map, c) || tiles[idx(map, c)] === 'wall';
  const doorCandidates: Vec[] = [];
  for (const r of rooms) {
    const ring: Vec[] = [];
    for (let x = r.x; x < r.x + r.w; x++) ring.push({ x, y: r.y - 1 }, { x, y: r.y + r.h });
    for (let y = r.y; y < r.y + r.h; y++) ring.push({ x: r.x - 1, y }, { x: r.x + r.w, y });
    for (const c of ring) {
      if (!inBounds(map, c) || tiles[idx(map, c)] !== 'floor' || inRoom(c)) continue;
      const sideWalls = wallAt({ x: c.x - 1, y: c.y }) && wallAt({ x: c.x + 1, y: c.y });
      const endWalls = wallAt({ x: c.x, y: c.y - 1 }) && wallAt({ x: c.x, y: c.y + 1 });
      if (sideWalls !== endWalls) doorCandidates.push(c); // un pasillo de una casilla, no un cruce
    }
  }
  let doors = 0;
  for (const c of rng.shuffle(doorCandidates)) {
    if (doors >= BALANCE.level.maxDoors) break;
    const i = idx(map, c);
    if (tiles[i] !== 'floor' || !rng.chance(0.6)) continue;
    if (DIRS.some((d) => tiles[idx(map, { x: c.x + d.x, y: c.y + d.y })] === 'door')) continue;
    tiles[i] = 'door';
    doors++;
  }

  // 7. Jefe, evento/maestro y pergaminos de lore (al final: no alteran los mapas de los sectores anteriores).
  if (bossRoom) {
    let spot: Vec | null = null;
    for (let t = 0; t < 40 && !spot; t++) {
      const c = randomCell(bossRoom);
      if (used.has(idx(map, c)) || manhattan(c, exit) < 2) continue;
      spot = c;
    }
    spot ??= { x: exit.x + 1, y: exit.y };
    used.add(idx(map, spot));
    enemies.push(createBoss(ENEMIES[bossId ?? BOSS_BY_FLOOR[floor] ?? BOSS_ID], `enemy-${enemies.length}`, spot));
  }

  const npcs: Npc[] = [];
  const npcKind = NPC_BY_FLOOR[floor];
  if (npcKind) {
    const blocked = new Set<number>([...chestCells]);
    for (let t = 0; t < 60 && npcs.length === 0; t++) {
      const room = rooms[rng.pick(spawnRooms)];
      const c = randomCell(room);
      const i = idx(map, c);
      if (used.has(i) || tiles[i] !== 'floor' || manhattan(c, playerStart) < 4) continue;
      const trial = new Set(blocked).add(i);
      if (reachableCount(map, playerStart, trial) !== floorCount - trial.size) continue;
      used.add(i);
      npcs.push({ id: `npc-${npcs.length}`, kind: npcKind, pos: c, used: false });
    }
  }

  const scrolls: Scroll[] = [];
  const pool = rng.shuffle([...notesForFloor(floor)]);
  const wanted = Math.min(pool.length, rng.int(1, 2));
  for (let t = 0; t < 80 && scrolls.length < wanted; t++) {
    const room = rooms[rng.int(0, rooms.length - 1)];
    const c = randomCell(room);
    const i = idx(map, c);
    if (used.has(i) || tiles[i] !== 'floor') continue;
    used.add(i);
    scrolls.push({ id: `scroll-${scrolls.length}`, pos: c, noteId: pool[scrolls.length].id });
  }

  // 8. Forja, cofre lacado, cámara sellada con sus llaves y objetos sueltos (al final: no alteran lo anterior).
  const solid = new Set<number>([...chestCells, ...npcs.map((n) => idx(map, n.pos))]);
  const placeSolid = (room: Room, minFromStart: number): Vec | null => {
    for (const c of innerCells(room, rng)) {
      const i = idx(map, c);
      if (used.has(i) || tiles[i] !== 'floor' || manhattan(c, playerStart) < minFromStart) continue;
      const trial = new Set(solid).add(i);
      if (reachableCount(map, playerStart, trial) !== floorCount - trial.size) continue;
      solid.add(i);
      used.add(i);
      return c;
    }
    return null;
  };

  if (isForgeFloor(floor)) {
    for (let t = 0; t < 30; t++) {
      const c = placeSolid(rooms[rng.pick(spawnRooms)], 4);
      if (c) {
        npcs.push({ id: `npc-${npcs.length}`, kind: FORGE_KIND, pos: c, used: false });
        break;
      }
    }
  }

  let lacquerChest: Chest | null = null;
  if (rng.chance(BALANCE.level.lacquerChance)) {
    for (let t = 0; t < 30 && !lacquerChest; t++) {
      const c = placeSolid(rooms[rng.pick(spawnRooms)], 4);
      if (c) {
        lacquerChest = { id: `chest-${chests.length}`, pos: c, opened: false, locked: true };
        chests.push(lacquerChest);
      }
    }
  }

  // Cámara sellada: un cuarto de 3×3 pegado a la pared de una sala, con la puerta con candado en medio.
  const vault = rng.chance(BALANCE.level.vaultChance) ? carveVault(rng, map, rooms, bossRoom, used) : null;

  const drops: Drop[] = [];
  const dropRooms = rooms.filter((r) => r !== bossRoom);
  const dropFrom = (e: LootEntry, pos: Vec): Drop => {
    let count = e.amount ?? 1;
    if (e.kind === 'coins') count = coinAmount(count, floor) + rng.int(0, Math.max(1, Math.floor(count / 2)));
    return { pos, itemId: e.id, count };
  };
  const looseCell = (room: Room): Vec | null => {
    for (let t = 0; t < 30; t++) {
      const c = randomCell(room);
      const i = idx(map, c);
      if (used.has(i) || (tiles[i] !== 'floor' && tiles[i] !== 'bush')) continue;
      used.add(i);
      return c;
    }
    return null;
  };
  const groundTable = lootTableFor(floor, GROUND_LOOT);
  const wantedDrops = rng.int(BALANCE.level.groundItems.min, BALANCE.level.groundItems.max);
  for (let guard = 0; drops.length < wantedDrops && guard < wantedDrops * 6; guard++) {
    const c = looseCell(rng.pick(dropRooms));
    if (c) drops.push(dropFrom(rng.weighted(groundTable), c));
  }

  // Tesoro de la cámara sellada: una pieza de equipo y dos reservas, repartidas por sus casillas.
  if (vault) {
    const cells = rng.shuffle([...vault.cells]);
    const extras = lootTableFor(floor, VAULT_EXTRAS);
    drops.push(dropFrom(rng.weighted(lootTableFor(floor, VAULT_GEAR)), cells[0]));
    drops.push(dropFrom(rng.weighted(extras), cells[1]));
    drops.push(dropFrom(rng.weighted(extras), cells[2]));
    for (const c of cells.slice(0, 3)) used.add(idx(map, c));
  }

  // Llaves: siempre sobre suelo despejado (nunca entre arbustos) para poder verlas. La de hierro, en una sala con enemigos que
  // la guarden; la de laca, en la sala más alejada de la entrada (hay que explorar para encontrarla).
  const inRoomRect = (r: Room, c: Vec): boolean => c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h;
  const keyRooms = dropRooms.filter((r) => !inRoomRect(r, playerStart));
  const placeKey = (itemId: string, how: 'guarded' | 'far'): void => {
    let pool = keyRooms.length > 0 ? keyRooms : dropRooms;
    if (how === 'guarded') {
      const guarded = pool.filter((r) => enemies.some((e) => inRoomRect(r, e.pos)));
      if (guarded.length > 0) pool = guarded;
    } else {
      const far = [...pool].sort((a, b) => dist[idx(map, center(b))] - dist[idx(map, center(a))]);
      pool = far.slice(0, Math.max(1, Math.ceil(far.length / 3)));
    }
    for (let t = 0; t < 120; t++) {
      const c = randomCell(rng.pick(pool));
      const i = idx(map, c);
      if (used.has(i) || tiles[i] !== 'floor') continue;
      used.add(i);
      drops.push({ pos: c, itemId, count: 1 });
      return;
    }
  };
  if (vault) placeKey('llave_hierro', 'guarded');
  if (lacquerChest) placeKey('llave_laca', 'far');

  // 9. Poción de sanación asegurada de la fase (sobre suelo despejado, nunca entre arbustos ni en la arena del jefe).
  if (guaranteeHeal) {
    const roomsForHeal = rooms.filter((r) => r !== bossRoom);
    for (let t = 0; t < 200; t++) {
      const c = randomCell(rng.pick(roomsForHeal));
      const i = idx(map, c);
      if (used.has(i) || tiles[i] !== 'floor') continue;
      used.add(i);
      drops.push({ pos: c, itemId: 'pocion:sanacion', count: 1 });
      break;
    }
  }

  // 10. Arbustos también en los pasillos rectos (esconden a quien pasa y tapan la vista). Siempre al final: no alteran lo anterior.
  const vaultCells = new Set<number>((vault?.cells ?? []).map((c) => idx(map, c)));
  const straight = (c: Vec): boolean => {
    const sides = wallAt({ x: c.x - 1, y: c.y }) && wallAt({ x: c.x + 1, y: c.y });
    const ends = wallAt({ x: c.x, y: c.y - 1 }) && wallAt({ x: c.x, y: c.y + 1 });
    return sides !== ends;
  };
  const corridor: Vec[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = { x, y };
      const i = idx(map, c);
      if (tiles[i] !== 'floor' || used.has(i) || vaultCells.has(i) || inRoom(c) || manhattan(c, playerStart) <= 3 || !straight(c)) continue;
      if (DIRS.some((d) => ['door', 'locked', 'exit'].includes(tiles[idx(map, { x: c.x + d.x, y: c.y + d.y })]))) continue;
      corridor.push(c);
    }
  }
  let thickets = 0;
  for (const c of rng.shuffle(corridor)) {
    if (thickets >= BALANCE.level.corridorBushes) break;
    if (!rng.chance(0.5)) continue;
    tiles[idx(map, c)] = 'bush';
    thickets++;
  }

  // 11. Extras con su propio generador (no alteran los mapas ya conocidos): la Poción de Fuerza asegurada de la fase.
  if (guaranteeStrength) {
    const roomsForStrength = rooms.filter((r) => r !== bossRoom);
    for (let t = 0; t < 300; t++) {
      const r = roomsForStrength[extra.int(0, roomsForStrength.length - 1)];
      const c = { x: extra.int(r.x, r.x + r.w - 1), y: extra.int(r.y, r.y + r.h - 1) };
      const i = idx(map, c);
      if (used.has(i) || tiles[i] !== 'floor' || manhattan(c, playerStart) < 3) continue;
      used.add(i);
      drops.push({ pos: c, itemId: 'pocion:fuerza', count: 1 });
      break;
    }
  }

  // 12. Desafío del sector, precipicios y cámara oculta (todo con el generador extra: los mapas conocidos no cambian).
  const extras = addExtras({ extra, map, rooms, bossRoom, used, playerStart, exit, floor, chests, drops, enemies, chasmOk: !withBoss && !guaranteeStrength, wantSecret });

  return { map, playerStart, exit, enemies, chests, npcs, scrolls, drops, vault, ...extras, rooms, bossRoom };
}

interface ExtrasInput {
  extra: Rng;
  map: GameMap;
  rooms: Room[];
  bossRoom: Room | null;
  used: Set<number>;
  playerStart: Vec;
  exit: Vec;
  floor: number;
  chests: Chest[];
  drops: Drop[];
  enemies: Enemy[];
  chasmOk: boolean;
  wantSecret: boolean;
}

interface ExtrasOutput {
  challenge: Challenge | null;
  challengeNook: Vault | null;
  secret: Vault | null;
  secretKind: string | null;
  hazards: Hazard[];
}

/** Pociones y pergaminos de una cámara oculta que NO perjudican (las malas no se esconden: se encuentran por ahí). */
const SECRET_POTIONS = ['pocion:sanacion', 'pocion:kiro_mayor', 'pocion:regeneracion', 'pocion:piel_roca', 'pocion:sombra'] as const;
const SECRET_SCROLLS = ['pergamino:cartografia', 'pergamino:clones', 'pergamino:explosivo', 'pergamino:invocacion_cuervos'] as const;

function addExtras(a: ExtrasInput): ExtrasOutput {
  const { extra, map, rooms, bossRoom, used, playerStart, exit, floor, chests, drops, enemies } = a;
  const out: ExtrasOutput = { challenge: null, challengeNook: null, secret: null, secretKind: null, hazards: [] };
  if (bossRoom) return out; // la arena del jefe no lleva desafíos, escondites ni charcos
  const free = (c: Vec): boolean => inBounds(map, c) && map.tiles[idx(map, c)] === 'floor' && !used.has(idx(map, c));
  const roomsOpen = rooms.filter((r) => r !== bossRoom);
  const spot = (): Vec | null => {
    for (let t = 0; t < 300; t++) {
      const r = roomsOpen[extra.int(0, roomsOpen.length - 1)];
      const c = { x: extra.int(r.x, r.x + r.w - 1), y: extra.int(r.y, r.y + r.h - 1) };
      if (free(c) && manhattan(c, playerStart) >= 3) return c;
    }
    return null;
  };
  const lootDrop = (e: LootEntry, pos: Vec): Drop => ({ pos, itemId: e.id, count: e.kind === 'coins' ? coinAmount(e.amount ?? 4, floor) : (e.amount ?? 1) });
  const chestAt = (pos: Vec): void => {
    chests.push({ id: `chest-${chests.length}`, pos, opened: false });
  };

  // Precipicios sueltos: parches de 2-3 casillas en las salas, sin cortar el camino a ninguna casilla ni a la salida.
  if (a.chasmOk && extra.chance(BALANCE.chasmChance)) {
    const patches = extra.chance(0.5) ? 2 : 1;
    for (let k = 0; k < patches; k++) {
      const reachedBefore = reachableStand(map, playerStart);
      for (let t = 0; t < 200; t++) {
        const r = roomsOpen[extra.int(0, roomsOpen.length - 1)];
        const w = extra.int(2, 3);
        const h = extra.int(2, 3);
        if (r.w < w + 2 || r.h < h + 2) continue;
        const x0 = extra.int(r.x + 1, r.x + r.w - w - 1);
        const y0 = extra.int(r.y + 1, r.y + r.h - h - 1);
        const cells: Vec[] = [];
        for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) cells.push({ x, y });
        if (cells.some((c) => !free(c) || manhattan(c, playerStart) < 4 || manhattan(c, exit) < 3)) continue;
        for (const c of cells) map.tiles[idx(map, c)] = 'chasm';
        // El parche no debe aislar nada que antes se alcanzara a pie (las cámaras selladas ya lo estaban: se compara con lo de antes).
        if (reachableStand(map, playerStart) === reachedBefore - cells.length) {
          for (const c of cells) used.add(idx(map, c));
          break;
        }
        for (const c of cells) map.tiles[idx(map, c)] = 'floor';
      }
    }
  }

  // Minidesafío: recompensa tras un obstáculo + el objeto asegurado que lo resuelve, en otro rincón accesible.
  const kinds: Challenge[] = a.chasmOk ? ['zarzal', 'grieta', 'isla'] : ['zarzal', 'grieta'];
  for (const kind of extra.shuffle(kinds)) {
    const nook = kind === 'isla' ? carveNook(extra, map, rooms, bossRoom, used, { depth: 6, door: 'floor' }) : carveNook(extra, map, rooms, bossRoom, used, { depth: 3, door: kind === 'zarzal' ? 'thorns' : 'cracked' });
    if (!nook) continue;
    const item = spot();
    if (!item) {
      for (const c of nook.cells) map.tiles[idx(map, c)] = 'wall';
      map.tiles[idx(map, nook.door)] = 'wall';
      continue;
    }
    used.add(idx(map, item));
    // Sin revelar qué es (hay que probarlo) y UNO solo: hay que probarlo junto al obstáculo, no se puede malgastar.
    drops.push({ pos: item, itemId: CHALLENGE_ITEM[kind], count: 1 });
    const treasure = kind === 'isla' ? nook.cells.slice(9) : nook.cells;
    if (kind === 'isla') for (const c of nook.cells.slice(0, 9)) map.tiles[idx(map, c)] = 'chasm';
    chestAt(treasure[4]);
    drops.push(lootDrop(extra.weighted(lootTableFor(floor, VAULT_EXTRAS)), treasure[1]));
    for (const c of nook.cells) used.add(idx(map, c));
    out.challenge = kind;
    out.challengeNook = nook;
    break;
  }

  // Cámara oculta: tras una pared que solo se descubre buscando. Casi siempre guarda algo bueno.
  if (a.wantSecret) {
    let nook: Vault | null = null;
    for (let k = 0; k < 4 && !nook; k++) nook = carveNook(extra, map, rooms, bossRoom, used, { depth: 3, door: 'secret' });
    if (nook) {
      const cells = nook.cells;
      let roll = extra.int(0, 99);
      // Las emboscadas (dos guardianes que ya vivían en el sector, ahora al acecho en la cámara) solo desde el sector 2.
      if (roll >= 92 && (floor < 2 || enemies.length < 5)) roll = 80;
      let kind = 'cofre';
      if (roll < 35) {
        kind = 'cofre';
        chestAt(cells[4]);
        drops.push({ pos: cells[1], itemId: 'moneda', count: coinAmount(8, floor) });
      } else if (roll < 60) {
        kind = 'alijo';
        const picks = extra.shuffle([...SECRET_POTIONS]).slice(0, 3);
        picks.forEach((id, i) => drops.push({ pos: cells[[1, 4, 7][i]], itemId: id, count: 1 }));
      } else if (roll < 75) {
        kind = 'santuario';
        drops.push({ pos: cells[4], itemId: 'pocion:sanacion', count: 1 }, { pos: cells[3], itemId: 'pocion:kiro_mayor', count: 1 }, { pos: cells[5], itemId: 'moneda', count: coinAmount(4, floor) });
      } else if (roll < 85) {
        kind = 'tesoro';
        drops.push(lootDrop(extra.weighted(lootTableFor(floor, VAULT_GEAR)), cells[4]));
        drops.push(lootDrop(extra.weighted(lootTableFor(floor, VAULT_EXTRAS)), cells[1]));
      } else if (roll < 92) {
        kind = 'biblioteca';
        drops.push({ pos: cells[4], itemId: floor >= 2 ? MANUAL_ITEM : 'esquirla', count: floor >= 2 ? 1 : 3 }, { pos: cells[1], itemId: extra.pick(SECRET_SCROLLS), count: 1 });
        // Pasado el primer jefe, las bibliotecas guardan además un manual de fusión (solo sirve a quien domine la pareja de afinidades).
        if (floor >= 4) drops.push({ pos: cells[7], itemId: MANUAL_FUSION, count: 1 });
      } else {
        kind = 'emboscada';
        chestAt(cells[4]);
        drops.push(lootDrop(extra.weighted(lootTableFor(floor, VAULT_GEAR)), cells[7]));
        [cells[0], cells[2]].forEach((c, k) => {
          enemies[enemies.length - 1 - k].pos = c;
        });
      }
      for (const c of cells) used.add(idx(map, c));
      out.secret = nook;
      out.secretKind = kind;
    }
  }

  // Charcos naturales: parches de agua sobre el suelo de las salas (apagan el fuego y conducen el rayo).
  const [minPatches, maxPatches] = BALANCE.puddles.patches;
  const [minSize, maxSize] = BALANCE.puddles.size;
  const patches = extra.int(minPatches, maxPatches);
  for (let k = 0; k < patches; k++) {
    for (let t = 0; t < 30; t++) {
      const r = roomsOpen[extra.int(0, roomsOpen.length - 1)];
      const start = { x: extra.int(r.x, r.x + r.w - 1), y: extra.int(r.y, r.y + r.h - 1) };
      if (map.tiles[idx(map, start)] !== 'floor' || manhattan(start, playerStart) < 3 || manhattan(start, exit) < 3) continue;
      const size = extra.int(minSize, maxSize);
      const cells: Vec[] = [start];
      for (let g = 0; g < size * 6 && cells.length < size; g++) {
        const base = cells[extra.int(0, cells.length - 1)];
        const d = DIRS[extra.int(0, DIRS.length - 1)];
        const n = { x: base.x + d.x, y: base.y + d.y };
        if (n.x < r.x || n.x >= r.x + r.w || n.y < r.y || n.y >= r.y + r.h || map.tiles[idx(map, n)] !== 'floor') continue;
        if (manhattan(n, playerStart) < 2 || manhattan(n, exit) < 2) continue; // ni en la casilla de entrada ni pegado a ella o a la escalera
        if (cells.some((c) => c.x === n.x && c.y === n.y) || out.hazards.some((h) => h.pos.x === n.x && h.pos.y === n.y)) continue;
        cells.push(n);
      }
      for (const c of cells) out.hazards.push({ pos: c, kind: 'water', turns: PERMANENT_HAZARD });
      break;
    }
  }
  return out;
}

/**
 * Busca un hueco de pared para una cámara 3×3 contigua a una sala. La región 5×5 (puerta, interior y su borde)
 * debe ser toda pared para no abrir otro acceso. La casilla de la sala junto a la puerta debe estar libre.
 */
function carveVault(rng: Rng, map: GameMap, rooms: Room[], bossRoom: Room | null, used: ReadonlySet<number>): Vault | null {
  return carveNook(rng, map, rooms, bossRoom, used, { depth: 3, door: 'locked' });
}

/**
 * Lo mismo con profundidad y tipo de puerta a elegir (`depth` filas de 3 casillas tras la puerta; la puerta puede ser 'floor' = hueco abierto).
 * Las casillas interiores se devuelven fila a fila (de la puerta hacia el fondo, de izquierda a derecha).
 */
function carveNook(rng: Rng, map: GameMap, rooms: Room[], bossRoom: Room | null, used: ReadonlySet<number>, spec: { depth: number; door: TerrainKind }): Vault | null {
  interface Cand {
    door: Vec;
    dir: Vec;
    perp: Vec;
  }
  const cands: Cand[] = [];
  for (const r of rooms) {
    if (r === bossRoom) continue;
    for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
      cands.push({ door: { x, y: r.y - 1 }, dir: { x: 0, y: -1 }, perp: { x: 1, y: 0 } });
      cands.push({ door: { x, y: r.y + r.h }, dir: { x: 0, y: 1 }, perp: { x: 1, y: 0 } });
    }
    for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
      cands.push({ door: { x: r.x - 1, y }, dir: { x: -1, y: 0 }, perp: { x: 0, y: 1 } });
      cands.push({ door: { x: r.x + r.w, y }, dir: { x: 1, y: 0 }, perp: { x: 0, y: 1 } });
    }
  }
  for (const { door, dir, perp } of rng.shuffle(cands)) {
    const approach = { x: door.x - dir.x, y: door.y - dir.y };
    if (used.has(idx(map, approach))) continue;
    let ok = true;
    const cells: Vec[] = [];
    for (let b = 0; b <= spec.depth + 1 && ok; b++) {
      for (let a = -2; a <= 2 && ok; a++) {
        const c = { x: door.x + dir.x * b + perp.x * a, y: door.y + dir.y * b + perp.y * a };
        if (!inBounds(map, c) || map.tiles[idx(map, c)] !== 'wall') ok = false;
        else if (b >= 1 && b <= spec.depth && Math.abs(a) <= 1) cells.push(c);
      }
    }
    if (!ok) continue;
    for (const c of cells) map.tiles[idx(map, c)] = 'floor';
    map.tiles[idx(map, door)] = spec.door;
    return { door, cells };
  }
  return null;
}

/**
 * Genera un sector completo. Determinista: misma semilla + mismo sector = mismo mapa.
 * Si un intento sale degenerado se reintenta con otra variante derivada de la misma semilla.
 */
/**
 * Deja al prisionero (el futuro compañero) atado en la sala más custodiada que no sea la de salida: sin tocar el
 * resto del sector ni su aleatoriedad (usa su propia semilla). Nunca corta el camino: se comprueba la conectividad.
 */
function placeCaptive(level: GeneratedLevel, rng: Rng, affinity: Affinity): void {
  placeNpcInRoom(level, rng, captiveKind(affinity), true);
}

/**
 * Deja un PNJ en una sala que no sea la de entrada ni la de salida, sin cortar ningún paso. Con `guarded` elige la sala con más
 * enemigos (un prisionero); si no, la más tranquila (alguien con quien hablar, un duelo a solas).
 */
function placeNpcInRoom(level: GeneratedLevel, rng: Rng, kind: string, guarded: boolean): void {
  const map = level.map;
  const taken = new Set<number>();
  for (const e of level.enemies) taken.add(idx(map, e.pos));
  for (const c of level.chests) taken.add(idx(map, c.pos));
  for (const n of level.npcs) taken.add(idx(map, n.pos));
  for (const d of level.drops) taken.add(idx(map, d.pos));
  for (const s of level.scrolls) taken.add(idx(map, s.pos));
  taken.add(idx(map, level.exit));
  taken.add(idx(map, level.playerStart));
  const inRoom = (r: { x: number; y: number; w: number; h: number }, p: Vec): boolean => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
  const rooms = level.rooms
    .filter((r) => !inRoom(r, level.playerStart) && !inRoom(r, level.exit) && !inRoom(r, { x: level.exit.x, y: level.exit.y + 1 }) && r.w >= 3 && r.h >= 3)
    .map((r) => ({ r, guards: level.enemies.filter((e) => inRoom(r, e.pos)).length, tie: rng.next() }))
    .sort((a, b) => (guarded ? b.guards - a.guards : a.guards - b.guards) || a.tie - b.tie);
  const total = reachableCount(map, level.playerStart);
  for (const { r } of rooms) {
    const cells: Vec[] = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) cells.push({ x, y });
    for (const c of rng.shuffle(cells)) {
      const i = idx(map, c);
      if (taken.has(i) || map.tiles[i] !== 'floor') continue;
      if (reachableCount(map, level.playerStart, new Set([i])) !== total - 1) continue; // taparía un paso
      level.npcs.push({ id: `npc-${kind.replace('_', '-')}-${level.npcs.length}`, kind, pos: c, used: false });
      return;
    }
  }
}

/** Sector sin jefe donde espera el eco de la expedición anterior (misma semilla = mismo sector). */
export function echoFloorOf(seed: number): number {
  return ECHO_FLOORS[mixSeed(seed, 31, 5151) % ECHO_FLOORS.length];
}

/** Deja al eco dormido en la sala más grande que no sea la de entrada ni la de salida, con su propia semilla (no toca el resto). */
function placeEcho(level: GeneratedLevel, rng: Rng, rec: EchoRecord, floor: number): void {
  const def = ENEMIES[echoKind(rec.hero)];
  if (!def) return;
  const inRoom = (r: Room, p: Vec): boolean => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
  const map = level.map;
  const taken = new Set<number>();
  for (const e of level.enemies) taken.add(idx(map, e.pos));
  for (const c of level.chests) taken.add(idx(map, c.pos));
  for (const n of level.npcs) taken.add(idx(map, n.pos));
  for (const d of level.drops) taken.add(idx(map, d.pos));
  taken.add(idx(map, level.exit));
  taken.add(idx(map, level.playerStart));
  const rooms = level.rooms
    .filter((r) => !inRoom(r, level.playerStart) && !inRoom(r, level.exit) && !inRoom(r, { x: level.exit.x, y: level.exit.y + 1 }) && r.w >= 3 && r.h >= 3)
    .map((r) => ({ r, tie: rng.next() }))
    .sort((a, b) => b.r.w * b.r.h - a.r.w * a.r.h || a.tie - b.tie);
  for (const { r } of rooms) {
    const cells: Vec[] = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) cells.push({ x, y });
    for (const c of rng.shuffle(cells)) {
      const i = idx(map, c);
      if (taken.has(i) || map.tiles[i] !== 'floor') continue;
      const st = echoStats({ ...rec, level: Math.min(rec.level, floor + 1) }); // nunca más fuerte de lo que tú puedes ser en este sector
      const echo = { ...createEnemy(def, 'enemy-eco', c, floor), maxHp: st.maxHp, hp: st.maxHp, power: st.power, defense: st.defense };
      level.enemies.push(echo);
      return;
    }
  }
}

export function generateLevel(params: LevelParams): GeneratedLevel {
  const width = params.width ?? BALANCE.level.width;
  const height = params.height ?? BALANCE.level.height;
  if (params.arena) return arenaLevel(params.bossId ?? BOSS_BY_FLOOR[params.floor] ?? BOSS_ID);
  const bf = params.bossFloors ?? BOSS_FLOORS;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const plain = !(params.boss ?? false) && !params.revisit;
    const heal = healFloorOfPhase(params.seed, params.floor, bf) === params.floor && plain;
    const strength = strengthFloorOfPhase(params.seed, params.floor, bf) === params.floor && plain;
    const secret = hasSecretFloor(params.seed, params.floor, bf) && plain;
    const level = buildLevel(new Rng(mixSeed(params.seed, params.floor, attempt)), width, height, params.floor, params.boss ?? false, heal, new Rng(mixSeed(params.seed, params.floor, attempt + 9001)), strength, secret, params.bossId, Boolean(params.wallExit));
    if (level) {
      // Qué ofrece cada altar (3 de las 9 opciones): se sortea con su propio generador, sin tocar el resto del sector.
      const altarRng = new Rng(mixSeed(params.seed, params.floor, attempt + 9301));
      for (const n of level.npcs) if (n.kind === ALTAR_KIND) n.offer = altarOffer(altarRng);
      if (params.echo && !(params.boss ?? false)) placeEcho(level, new Rng(mixSeed(params.seed, params.floor, attempt + 9201)), params.echo, params.floor);
      if (params.companion && !(params.boss ?? false)) placeCaptive(level, new Rng(mixSeed(params.seed, params.floor, attempt + 9101)), params.companion);
      // Los shinobi que esperan para unirse a ti: cada uno con su propia semilla, después de todo lo demás.
      if (params.recruits && !(params.boss ?? false)) {
        params.recruits.forEach((a, i) => placeNpcInRoom(level, new Rng(mixSeed(params.seed, params.floor, attempt + 9401 + i)), recruitKind(a), RECRUITS[a].method === 'rescue'));
      }
      return level;
    }
  }
  throw new Error(`No se pudo generar el sector ${params.floor} con la semilla ${params.seed}.`);
}
