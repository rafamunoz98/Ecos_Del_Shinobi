import type { GeneratedLevel } from './generator';
import { levelFromRoom } from './ascii';

/**
 * Aldea de Hotaru: el centro del mundo. Un único mapa fijo, sin enemigos. El plano usa un alfabeto de «decorado»: la presentación
 * dibuja cada letra con su arte (hierba, camino, tejados, árboles, estanque...) y el motor solo ve si la casilla se pisa o no.
 *
 *   transitables:  .  hierba · ,  hierba con flores · =  camino · b  arbusto
 *   obstáculos:    #  linde del bosque · T  árbol · r  roca · w  estanque · f  valla · l  farolillo de piedra · g  pozo
 *                  R  tejado · H  fachada · D  fachada con puerta · S  toldo del puesto
 *   personajes:    @ llegada · V santuario (checkpoint) · W cartel del mundo · P la Peregrina · m mercader · F mesa de forja
 *                  K baúl de la aldea · I posada de los compañeros · Q tablón de encargos · Y Kohaku, la tallista de cristales · Z Ginjirō, el boticario
 */
const W = 40;
const H = 26;

const hash = (x: number, y: number, salt = 0): number => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function buildVillage(): string[] {
  const g: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const set = (x: number, y: number, c: string): void => {
    if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c;
  };
  const get = (x: number, y: number): string => g[y]?.[x] ?? '#';
  const rect = (x0: number, y0: number, x1: number, y1: number, c: string): void => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  // Una casa de 4×3: dos filas de tejado y una de fachada con la puerta en la segunda casilla.
  const house = (x: number, y: number): void => {
    rect(x, y, x + 3, y + 1, 'R');
    rect(x, y + 2, x + 3, y + 2, 'H');
    set(x + 1, y + 2, 'D');
  };

  // Caminos: la calle principal baja hasta la entrada, la plaza en el centro y una calle de lado a lado.
  rect(20, 14, 21, 24, '=');
  rect(5, 15, 35, 16, '=');
  rect(15, 9, 26, 13, '=');
  rect(4, 6, 4, 14, '=');
  rect(11, 5, 11, 14, '=');
  rect(29, 6, 29, 14, '=');
  set(34, 16, '=');
  house(3, 3);
  house(10, 2);
  house(28, 3); // la herrería
  house(33, 13); // la posada
  // Estanque al suroeste.
  for (let y = 18; y <= 23; y++) {
    for (let x = 5; x <= 14; x++) {
      const dx = (x - 9.5) / 5.2;
      const dy = (y - 20.5) / 3.2;
      if (dx * dx + dy * dy <= 1) set(x, y, 'w');
    }
  }
  // Puesto del mercader con su toldo.
  rect(25, 18, 27, 18, 'S');
  rect(25, 19, 27, 19, '=');
  set(26, 19, 'm');
  set(30, 8, 'F');
  set(20, 11, 'V');
  set(16, 10, 'g');
  for (const [x, y] of [[15, 9], [26, 9], [15, 13], [26, 13], [19, 17], [22, 17], [4, 7], [11, 6]] as const) set(x, y, 'l');
  set(14, 12, 'P');
  set(23, 22, 'W');
  set(23, 10, 'Q'); // tablón de encargos
  set(30, 10, 'Y'); // Kohaku, la tallista (encantamientos), junto a la herrería
  set(17, 14, 'Z'); // Ginjirō, el boticario (alquimia), entre la plaza y la calle
  set(6, 6, 'K');
  set(34, 17, 'I');
  set(20, 22, '@');
  for (let x = 17; x <= 19; x++) set(x, 22, 'f');
  for (let x = 22; x <= 24; x++) set(x, 24, 'f');
  for (let x = 5; x <= 8; x++) set(x, 17, 'f');
  // Arbolado, matorrales, flores y rocas: deterministas (la aldea es siempre la misma).
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (get(x, y) !== '.') continue;
      const edge = Math.min(x - 1, y - 1, W - 2 - x, H - 2 - y);
      const r = hash(x, y, 3);
      if (edge <= 1 && r < 0.55) set(x, y, 'T');
      else if (edge <= 3 && r < 0.18) set(x, y, 'T');
      else if (r < 0.04) set(x, y, 'b');
      else if (r < 0.14) set(x, y, ',');
      else if (r < 0.15 && edge > 3) set(x, y, 'r');
    }
  }
  for (let x = 0; x < W; x++) {
    set(x, 0, '#');
    set(x, H - 1, '#');
  }
  for (let y = 0; y < H; y++) {
    set(0, y, '#');
    set(W - 1, y, '#');
  }
  return g.map((r) => r.join(''));
}

/** El plano con su alfabeto de decorado (lo lee la presentación). */
export const VILLAGE_ROWS: readonly string[] = buildVillage();

const BLOCKING = new Set(['#', 'T', 'r', 'w', 'f', 'l', 'g', 'R', 'H', 'D', 'S']);
/** Letras que el analizador de salas entiende tal cual; el resto del decorado se reduce a pared o suelo. */
const KEEP = new Set(['@', 'V', 'W', 'P', 'm', 'F', 'b', 'K', 'I', 'Q', 'Y', 'Z']);

/** El mismo plano reducido a lo que ve el motor: pared, suelo, arbustos y personajes. */
export const VILLAGE_TERRAIN_ROWS: readonly string[] = VILLAGE_ROWS.map((row) => [...row].map((ch) => (KEEP.has(ch) ? ch : BLOCKING.has(ch) ? '#' : '.')).join(''));

/** Casilla de la plaza donde espera el visitante que se puede contratar en la aldea (ver content/recruits). */
export const VISITOR_SPOT = { x: 24, y: 12 } as const;

export function villageLevel(): GeneratedLevel {
  const l = levelFromRoom(VILLAGE_TERRAIN_ROWS);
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
