import { type Ctx, INK, circle, ellipse, makeCanvas, radial, roundRectPath, vGrad } from './draw';
import { hash2, makeRand, mix, rgba } from './noise';
import { E, N, S, T, W } from './tileart';

/*
 * Arte de la Aldea de Hotaru. El plano (dungeon/village.ts) usa letras de «decorado»; aquí se dibuja cada una:
 * hierba, camino de tierra, estanque, casas (tejado + fachada), árboles, farolillos de piedra, pozo, vallas, rocas y el toldo del mercader.
 * Las baldosas altas (árbol, farolillo, pozo) llevan su propio lienzo más alto y se dibujan sobre la fila de arriba.
 */

export interface VillageTileArt {
  img: HTMLCanvasElement;
  /** Alto del lienzo en casillas (1 = baldosa normal; las altas sobresalen hacia arriba). */
  tall: number;
}

const cache = new Map<string, VillageTileArt>();
function cached(key: string, tall: number, build: (ctx: Ctx) => void): VillageTileArt {
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, ctx] = makeCanvas(T, Math.round(T * tall));
  build(ctx);
  const art = { img: c, tall };
  cache.set(key, art);
  return art;
}

// ---------- Clasificación de casillas ----------

/** Qué «material» es cada letra: sirve para unir bordes con los vecinos del mismo material. */
export function villageClass(ch: string): string {
  switch (ch) {
    case '=':
    case '@':
    case 'V':
    case 'W':
    case 'P':
    case 'm':
    case 'F':
    case 'K':
    case 'I':
    case 'Q':
    case 'S':
      return 'path';
    case 'w':
      return 'water';
    case 'R':
      return 'roof';
    case 'H':
    case 'D':
      return 'wall';
    case 'f':
      return 'fence';
    default:
      return 'grass';
  }
}

/** Máscara de vecinos del mismo material (bits N, E, S, W). */
export function villageMask(rows: readonly string[], x: number, y: number): number {
  const ch = rows[y][x];
  const cls = villageClass(ch);
  const at = (xx: number, yy: number): string => rows[yy]?.[xx] ?? '#';
  const same = (xx: number, yy: number): boolean => {
    const o = at(xx, yy);
    if (cls === 'wall') return villageClass(o) === 'wall';
    return villageClass(o) === cls;
  };
  return (same(x, y - 1) ? N : 0) | (same(x + 1, y) ? E : 0) | (same(x, y + 1) ? S : 0) | (same(x - 1, y) ? W : 0);
}

// ---------- Suelo ----------

const GRASS_A = '#6d9f4d';
const GRASS_B = '#78a955';

function grass(ctx: Ctx, seed: number): void {
  const r = makeRand(seed * 7919 + 11);
  ctx.fillStyle = mix(GRASS_A, GRASS_B, r() * 0.45);
  ctx.fillRect(0, 0, T, T);
  for (let i = 0; i < 4; i++) {
    const x = r() * T;
    const y = r() * T;
    ctx.fillStyle = r() < 0.5 ? 'rgba(40,90,40,0.08)' : 'rgba(190,230,120,0.07)';
    circle(ctx, x, y, 12 + r() * 16);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = r() * T;
    const y = r() * T;
    const len = 6 + r() * 7;
    ctx.strokeStyle = r() < 0.55 ? '#4f8a3b' : '#a6d474';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (r() - 0.5) * 4, y - len * 0.5, x + (r() - 0.5) * 8, y - len);
    ctx.stroke();
  }
}

const PETALS = ['#ffffff', '#ffe27a', '#f7a6c8', '#b9a0ff', '#ff9a8a'];
function flowers(ctx: Ctx, seed: number): void {
  const r = makeRand(seed * 131 + 5);
  for (let i = 0; i < 7; i++) {
    const x = 8 + r() * (T - 16);
    const y = 12 + r() * (T - 20);
    const c = PETALS[Math.floor(r() * PETALS.length)];
    ctx.strokeStyle = '#3f7a33';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 7);
    ctx.stroke();
    ctx.fillStyle = c;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      circle(ctx, x + Math.cos(a) * 3.1, y + Math.sin(a) * 3.1, 2.4);
      ctx.fill();
    }
    ctx.fillStyle = '#f4b73a';
    circle(ctx, x, y, 1.9);
    ctx.fill();
  }
}

/** Dibuja `fn` de forma que «arriba» sea el lado `side` de la baldosa (para repetir un borde en los cuatro lados). */
function onSide(ctx: Ctx, side: number, fn: () => void): void {
  ctx.save();
  if (side === E) {
    ctx.translate(T, 0);
    ctx.rotate(Math.PI / 2);
  } else if (side === S) {
    ctx.translate(T, T);
    ctx.rotate(Math.PI);
  } else if (side === W) {
    ctx.translate(0, T);
    ctx.rotate(-Math.PI / 2);
  }
  fn();
  ctx.restore();
}

function earth(ctx: Ctx, seed: number, mask: number): void {
  const r = makeRand(seed * 6151 + 29);
  ctx.fillStyle = mix('#b8a06f', '#c0a877', r() * 0.5);
  ctx.fillRect(0, 0, T, T);
  for (let i = 0; i < 14; i++) {
    const x = r() * T;
    const y = r() * T;
    ctx.fillStyle = r() < 0.5 ? 'rgba(110,86,52,0.45)' : 'rgba(228,212,166,0.5)';
    ellipse(ctx, x, y, 2 + r() * 3, 1.4 + r() * 2, r() * 3);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,92,56,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const y = 14 + r() * (T - 28);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(T * 0.3, y + (r() - 0.5) * 8, T * 0.7, y + (r() - 0.5) * 8, T, y);
    ctx.stroke();
  }
  // Orillas: donde el vecino no es camino, la hierba se come el borde.
  for (const side of [N, E, S, W]) {
    if (mask & side) continue;
    onSide(ctx, side, () => {
      const rr = makeRand(seed * 17 + side);
      ctx.fillStyle = 'rgba(80,58,32,0.35)';
      ctx.fillRect(0, 8, T, 4);
      for (let x = -4; x <= T + 4; x += 7) {
        ctx.fillStyle = mix(GRASS_A, GRASS_B, rr());
        circle(ctx, x + (rr() - 0.5) * 4, 2 + rr() * 3, 7 + rr() * 5);
        ctx.fill();
      }
      ctx.lineWidth = 1.6;
      for (let x = 0; x < T; x += 5) {
        ctx.strokeStyle = rr() < 0.5 ? '#4f8a3b' : '#a6d474';
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x + (rr() - 0.5) * 4, 12 + 5 + rr() * 4);
        ctx.stroke();
      }
    });
  }
}

function water(ctx: Ctx, seed: number, mask: number): void {
  const r = makeRand(seed * 977 + 41);
  ctx.fillStyle = mix('#3f94b8', '#4a9fc0', r() * 0.5);
  ctx.fillRect(0, 0, T, T);
  ctx.strokeStyle = 'rgba(214,244,255,0.32)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const x = r() * (T - 30);
    const y = 10 + r() * (T - 20);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 14, y - 4, x + 28, y);
    ctx.stroke();
  }
  if (r() < 0.35) {
    // Nenúfar.
    const x = 20 + r() * (T - 40);
    const y = 20 + r() * (T - 40);
    ctx.fillStyle = '#4f9a4a';
    ellipse(ctx, x, y, 10, 7);
    ctx.fill();
    ctx.fillStyle = '#f7b8d2';
    circle(ctx, x + 2, y - 2, 3.5);
    ctx.fill();
  }
  // Orilla arenosa con espuma donde no hay más agua.
  for (const side of [N, E, S, W]) {
    if (mask & side) continue;
    onSide(ctx, side, () => {
      ctx.fillStyle = 'rgba(196,176,120,0.95)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= T; x += 8) ctx.lineTo(x, 7 + Math.sin(x * 0.2 + seed) * 2.5);
      ctx.lineTo(T, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= T; x += 8) ctx.lineTo(x, 10 + Math.sin(x * 0.2 + seed) * 2.5);
      ctx.stroke();
    });
  }
}

// ---------- Casas ----------

const ROOFS: readonly { main: string; dark: string; light: string }[] = [
  { main: '#566b8c', dark: '#364560', light: '#7b92b4' },
  { main: '#a8573b', dark: '#7c3a26', light: '#d27f58' },
  { main: '#5d7a4c', dark: '#3d5433', light: '#86a66c' },
];

function roof(ctx: Ctx, pal: (typeof ROOFS)[number], mask: number): void {
  ctx.fillStyle = pal.main;
  ctx.fillRect(0, 0, T, T);
  // Hileras de tejas curvas (el patrón se repite cada baldosa, así que casa con las vecinas).
  for (let row = 0; row < 4; row++) {
    const y = row * 24 + 14;
    const off = row % 2 === 0 ? 0 : 12;
    for (let x = -12; x <= T + 12; x += 24) {
      ctx.beginPath();
      ctx.arc(x + off + 12, y, 12, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, y - 10, y + 12, pal.light, pal.main);
      ctx.fill();
      ctx.strokeStyle = pal.dark;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  if (!(mask & N)) {
    // Cumbrera.
    ctx.fillStyle = pal.dark;
    ctx.fillRect(0, 0, T, 13);
    ctx.fillStyle = pal.light;
    ctx.fillRect(0, 2, T, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 13, T, 3);
  }
  if (!(mask & S)) {
    // Alero: sombra sobre la fachada y labio oscuro.
    ctx.fillStyle = vGrad(ctx, T - 20, T, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.55)');
    ctx.fillRect(0, T - 20, T, 20);
    ctx.fillStyle = pal.dark;
    ctx.fillRect(0, T - 7, T, 7);
    ctx.fillStyle = pal.light;
    ctx.fillRect(0, T - 8, T, 2);
  }
  if (!(mask & W)) {
    ctx.fillStyle = pal.dark;
    ctx.fillRect(0, 0, 8, T);
  }
  if (!(mask & E)) {
    ctx.fillStyle = pal.dark;
    ctx.fillRect(T - 8, 0, 8, T);
  }
}

function facade(ctx: Ctx, door: boolean, mask: number, seed: number): void {
  ctx.fillStyle = vGrad(ctx, 0, T, '#efe4c8', '#dccfae');
  ctx.fillRect(0, 0, T, T);
  // Entramado de madera.
  ctx.fillStyle = '#5b3f29';
  ctx.fillRect(0, 0, T, 7);
  if (!(mask & W)) ctx.fillRect(0, 0, 9, T);
  if (!(mask & E)) ctx.fillRect(T - 9, 0, 9, T);
  // Zócalo de piedra.
  const r = makeRand(seed + 3);
  for (let x = 0; x < T; x += 16) {
    ctx.fillStyle = mix('#8d8a80', '#a5a196', r());
    roundRectPath(ctx, x + 1, T - 15, 14, 13, 3);
    ctx.fill();
  }
  if (door) {
    ctx.fillStyle = '#3a2a1c';
    roundRectPath(ctx, 24, 16, 48, T - 30, 8);
    ctx.fill();
    ctx.fillStyle = vGrad(ctx, 18, T, '#8a5b34', '#6a4223');
    roundRectPath(ctx, 28, 20, 40, T - 36, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,24,12,0.6)';
    ctx.lineWidth = 1.5;
    for (let x = 38; x < 68; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, T - 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2c14e';
    circle(ctx, 62, 56, 2.6);
    ctx.fill();
    // Noren: la cortina de tela sobre la puerta.
    ctx.fillStyle = '#2f3f77';
    ctx.fillRect(28, 8, 40, 20);
    ctx.fillStyle = '#e9e3d0';
    circle(ctx, 48, 17, 4);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(47, 9, 2, 16);
    ctx.fillStyle = '#c9c1aa';
    ctx.fillRect(22, T - 14, 52, 8); // escalón
  } else {
    // Ventana de papel (shoji).
    const wx = 24 + (seed % 3) * 6;
    ctx.fillStyle = '#4a3322';
    roundRectPath(ctx, wx - 3, 20, 46, 40, 4);
    ctx.fill();
    ctx.fillStyle = '#fff4cf';
    ctx.fillRect(wx, 23, 40, 34);
    ctx.strokeStyle = '#6a4a30';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx + 20, 23);
    ctx.lineTo(wx + 20, 57);
    ctx.moveTo(wx, 40);
    ctx.lineTo(wx + 40, 40);
    ctx.stroke();
    ctx.fillStyle = radial(ctx, wx + 20, 40, 0, 28, 'rgba(255,214,120,0.45)', 'rgba(255,214,120,0)');
    ctx.fillRect(wx - 10, 14, 60, 56);
  }
  ctx.fillStyle = vGrad(ctx, 0, 24, 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0)'); // sombra del alero
  ctx.fillRect(0, 0, T, 24);
}

// ---------- Objetos altos ----------

function treeAt(ctx: Ctx, cx: number, baseY: number, scale: number, kind: number): void {
  const pal = [
    { a: '#3f8240', b: '#2c6330', c: '#69b04e' },
    { a: '#35703a', b: '#245a2e', c: '#5d9f47' },
    { a: '#ec9bbd', b: '#c8678f', c: '#ffd0e2' },
  ][kind];
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, cx, baseY, 30 * scale, 9 * scale);
  ctx.fill();
  ctx.fillStyle = '#5a3d27';
  roundRectPath(ctx, cx - 6 * scale, baseY - 34 * scale, 12 * scale, 36 * scale, 3);
  ctx.fill();
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(cx - 2 * scale, baseY - 32 * scale, 3 * scale, 30 * scale);
  const blobs: [number, number, number][] = [
    [-20, -50, 25],
    [20, -50, 25],
    [0, -72, 29],
    [-12, -38, 24],
    [14, -38, 24],
  ];
  for (const [dx, dy, rad] of blobs) {
    const x = cx + dx * scale;
    const y = baseY + dy * scale;
    ctx.fillStyle = radial(ctx, x - rad * 0.3 * scale, y - rad * 0.4 * scale, 2, rad * scale, pal.c, pal.a);
    circle(ctx, x, y, rad * scale);
    ctx.fill();
    ctx.strokeStyle = rgba(pal.b, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function tree(ctx: Ctx, seed: number): void {
  const r = hash2(seed, 7, 1);
  const kind = r < 0.14 ? 2 : r < 0.55 ? 0 : 1;
  const h = ctx.canvas.height;
  // Suelo de hierba en la baldosa inferior.
  ctx.save();
  ctx.translate(0, h - T);
  grass(ctx, seed);
  ctx.restore();
  treeAt(ctx, T / 2, h - 18, 0.9 + hash2(seed, 3, 2) * 0.18, kind);
}

/** Linde del bosque: copas apretadas y oscuras que cierran el mapa. */
function forestEdge(ctx: Ctx, seed: number): void {
  const h = ctx.canvas.height;
  ctx.fillStyle = '#1f4a2c';
  ctx.fillRect(0, 0, T, h);
  const r = makeRand(seed * 31 + 9);
  for (let k = 0; k < 7; k++) {
    const x = r() * T;
    const y = 30 + r() * (h - 36);
    const rad = 22 + r() * 14;
    ctx.fillStyle = radial(ctx, x - rad * 0.3, y - rad * 0.4, 2, rad, mix('#3d7d3f', '#2b6431', r()), '#1d4b2b');
    circle(ctx, x, y, rad);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,30,16,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function lantern(ctx: Ctx, seed: number): void {
  const h = ctx.canvas.height;
  ctx.save();
  ctx.translate(0, h - T);
  grass(ctx, seed);
  ctx.restore();
  const cx = T / 2;
  const by = h - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, cx, by + 2, 20, 6);
  ctx.fill();
  // Pedestal, fuste, caja de luz y tejadillo (tōrō de piedra).
  const stone = (x: number, y: number, w: number, hh: number): void => {
    ctx.fillStyle = vGrad(ctx, y, y + hh, '#b9b6ac', '#85827a');
    roundRectPath(ctx, x, y, w, hh, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,28,24,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  stone(cx - 17, by - 10, 34, 12);
  stone(cx - 6, by - 42, 12, 34);
  stone(cx - 20, by - 50, 40, 9);
  ctx.fillStyle = '#2d2518';
  ctx.fillRect(cx - 14, by - 80, 28, 30);
  ctx.fillStyle = '#ffd86e';
  ctx.fillRect(cx - 10, by - 76, 20, 22);
  ctx.fillStyle = '#c98a2a';
  ctx.fillRect(cx - 1, by - 76, 2, 22);
  stone(cx - 24, by - 90, 48, 12);
  stone(cx - 9, by - 98, 18, 9);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = radial(ctx, cx, by - 65, 2, 48, 'rgba(255,200,110,0.5)', 'rgba(255,200,110,0)');
  ctx.fillRect(cx - 50, by - 115, 100, 100);
  ctx.restore();
}

function well(ctx: Ctx, seed: number): void {
  const h = ctx.canvas.height;
  ctx.save();
  ctx.translate(0, h - T);
  grass(ctx, seed);
  ctx.restore();
  const cx = T / 2;
  const by = h - 14;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, cx, by + 2, 34, 9);
  ctx.fill();
  // Brocal de piedra.
  ctx.fillStyle = vGrad(ctx, by - 40, by, '#aeaba0', '#7d7a70');
  roundRectPath(ctx, cx - 30, by - 40, 60, 40, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,28,24,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#17323f';
  ellipse(ctx, cx, by - 40, 25, 8);
  ctx.fill();
  ctx.strokeStyle = '#c3c0b5';
  ctx.lineWidth = 5;
  ellipse(ctx, cx, by - 40, 27, 9);
  ctx.stroke();
  // Postes y tejadillo.
  ctx.fillStyle = '#5b3f29';
  ctx.fillRect(cx - 28, by - 86, 6, 50);
  ctx.fillRect(cx + 22, by - 86, 6, 50);
  ctx.fillStyle = '#d9d1b8';
  ctx.fillRect(cx - 2, by - 70, 3, 24); // cuerda
  ctx.fillStyle = '#8a5b34';
  roundRectPath(ctx, cx - 7, by - 48, 14, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#7b4a38';
  ctx.beginPath();
  ctx.moveTo(cx - 40, by - 82);
  ctx.lineTo(cx, by - 108);
  ctx.lineTo(cx + 40, by - 82);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a2a20';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function rock(ctx: Ctx, seed: number): void {
  grass(ctx, seed);
  const r = makeRand(seed * 53 + 2);
  const x = 30 + r() * 36;
  const y = 52 + r() * 18;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, x, y + 10, 26, 7);
  ctx.fill();
  ctx.fillStyle = radial(ctx, x - 8, y - 10, 2, 32, '#b9b8b0', '#6f6e68');
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 8);
  ctx.quadraticCurveTo(x - 26, y - 14, x - 6, y - 20);
  ctx.quadraticCurveTo(x + 18, y - 24, x + 25, y + 2);
  ctx.quadraticCurveTo(x + 24, y + 12, x + 8, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,28,24,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(70,120,60,0.5)'; // musgo
  ellipse(ctx, x - 8, y - 12, 9, 4);
  ctx.fill();
}

function fence(ctx: Ctx, seed: number, mask: number): void {
  grass(ctx, seed);
  const post = (x: number): void => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ellipse(ctx, x, 70, 9, 3);
    ctx.fill();
    ctx.fillStyle = vGrad(ctx, 26, 70, '#a47a4c', '#6e4c2c');
    roundRectPath(ctx, x - 5, 26, 10, 44, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,24,12,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  const l = mask & W ? 0 : 14;
  const rr = mask & E ? T : T - 14;
  ctx.fillStyle = '#8b6439';
  ctx.fillRect(l, 36, rr - l, 7);
  ctx.fillRect(l, 54, rr - l, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(l, 36, rr - l, 2);
  ctx.fillRect(l, 54, rr - l, 2);
  post(mask & W ? 4 : 18);
  post(mask & E ? T - 4 : T - 18);
  if (!(mask & W) && !(mask & E)) post(T / 2);
}

function stall(ctx: Ctx, seed: number, mask: number): void {
  earth(ctx, seed, N | E | S | W);
  // Mostrador y mercancía.
  ctx.fillStyle = '#7a5532';
  ctx.fillRect(0, 62, T, 24);
  ctx.fillStyle = '#9a6e41';
  ctx.fillRect(0, 62, T, 6);
  const goods = ['#d4584a', '#e8b84a', '#6fae58', '#8a6fd1'];
  const r = makeRand(seed + 9);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = goods[Math.floor(r() * goods.length)];
    circle(ctx, 14 + i * 22, 58, 8);
    ctx.fill();
  }
  // Toldo a rayas con volante festoneado.
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c9403b' : '#f0e6cf';
    ctx.beginPath();
    ctx.moveTo((i * T) / stripes, 0);
    ctx.lineTo(((i + 1) * T) / stripes, 0);
    ctx.lineTo(((i + 1) * T) / stripes, 40);
    ctx.arc(((i + 0.5) * T) / stripes, 40, T / stripes / 2, 0, Math.PI);
    ctx.lineTo((i * T) / stripes, 40);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = vGrad(ctx, 0, 40, 'rgba(255,255,255,0.18)', 'rgba(0,0,0,0.2)');
  ctx.fillRect(0, 0, T, 40);
  ctx.fillStyle = '#5b3f29';
  if (!(mask & W)) ctx.fillRect(2, 0, 7, T - 8);
  if (!(mask & E)) ctx.fillRect(T - 9, 0, 7, T - 8);
}

// ---------- Acceso desde el renderizador ----------

/** Arte de la letra `ch` (variante `variant`, vecinos `mask`). Las letras de personajes se dibujan sobre camino. */
export function villageTile(ch: string, variant: number, mask: number): VillageTileArt {
  const v = variant % 6;
  switch (ch) {
    case '=':
    case '@':
    case 'V':
    case 'W':
    case 'P':
    case 'm':
    case 'F':
    case 'K':
    case 'I':
    case 'Q':
      return cached(`path|${v}|${mask}`, 1, (c) => earth(c, v, mask));
    case ',':
      return cached(`flor|${v}`, 1, (c) => {
        grass(c, v);
        flowers(c, v);
      });
    case 'w':
      return cached(`agua|${v}|${mask}`, 1, (c) => water(c, v, mask));
    case 'R': {
      // Cada casa tiene su color de tejado, que no cambia al moverse dentro de ella.
      const pal = ROOFS[variant % ROOFS.length];
      return cached(`tejado|${variant % ROOFS.length}|${mask}`, 1, (c) => roof(c, pal, mask));
    }
    case 'H':
      return cached(`fachada|${v % 3}|${mask}`, 1, (c) => facade(c, false, mask, v % 3));
    case 'D':
      return cached(`puerta|${mask}`, 1, (c) => facade(c, true, mask, 0));
    case 'T':
      return cached(`arbol|${v}`, 1.75, (c) => tree(c, v));
    case '#':
      return cached(`linde|${v}`, 1.75, (c) => forestEdge(c, v));
    case 'l':
      return cached(`farol|${v}`, 1.7, (c) => lantern(c, v));
    case 'g':
      return cached(`pozo|${v}`, 1.7, (c) => well(c, v));
    case 'r':
      return cached(`roca|${v}`, 1, (c) => rock(c, v));
    case 'f':
      return cached(`valla|${v}|${mask}`, 1, (c) => fence(c, v, mask));
    case 'S':
      return cached(`toldo|${mask}`, 1, (c) => stall(c, 2, mask));
    default:
      return cached(`hierba|${v}`, 1, (c) => grass(c, v));
  }
}

/** Reflejos que se mueven sobre el agua (se dibujan cada fotograma encima de la baldosa). */
export function waterShimmer(ctx: Ctx, x: number, y: number, now: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(235,250,255,0.5)';
  ctx.lineWidth = 0.035;
  ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    const ph = now * 0.9 + hash2(x, y, k) * 6.28;
    const a = 0.5 + 0.5 * Math.sin(ph);
    const px = x + 0.2 + hash2(x, y, k + 5) * 0.4;
    const py = y + 0.25 + hash2(x, y, k + 9) * 0.5;
    ctx.globalAlpha = a * 0.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 0.16 + 0.05 * Math.sin(ph), py);
    ctx.stroke();
  }
  ctx.restore();
}
