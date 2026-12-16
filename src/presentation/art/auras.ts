import type { Affinity } from '../../core/types';
import { type Ctx, circle, ellipse, radial } from './draw';
import { makeRand } from './noise';

/*
 * Auras elementales de los enemigos. Cada afinidad se nota a simple vista aunque el cuerpo sea el mismo: el rayo chisporrotea con
 * arcos eléctricos, el fuego humea y echa lenguas y brasas, la marea gotea y suelta burbujas, la piedra levanta polvo y guijarros
 * en órbita, y el viento enrosca estelas y hojas. Se dibujan en dos capas (detrás y delante del cuerpo) en coordenadas de actor:
 * (0,0) es el centro de la casilla y los pies están en y ≈ +0.34.
 */

export type AuraLayer = 'back' | 'front';

const rgba = (rgb: readonly [number, number, number], a: number): string => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a))})`;

const COLORS: Record<Affinity, { glow: readonly [number, number, number]; core: readonly [number, number, number] }> = {
  ascua: { glow: [255, 122, 42], core: [255, 214, 90] },
  rayo: { glow: [255, 225, 74], core: [255, 252, 200] },
  marea: { glow: [74, 147, 240], core: [190, 230, 255] },
  piedra: { glow: [192, 168, 104], core: [225, 210, 170] },
  vendaval: { glow: [111, 214, 168], core: [225, 255, 240] },
};

/**
 * Dibuja una capa del aura de `affinity`. `t` = segundos, `seed` = número estable por enemigo (para que no latan todos a la vez),
 * `scale` = tamaño del cuerpo (1 = un shinobi normal; los jefes más), `power` = intensidad (0..1: los humanos, más discretos).
 */
export function drawAura(ctx: Ctx, affinity: Affinity, layer: AuraLayer, t: number, seed: number, scale = 1, power = 1): void {
  const col = COLORS[affinity];
  const s = Math.max(0.6, scale);
  ctx.save();
  // El centro del cuerpo queda un poco por encima del centro de la casilla; escalamos desde los pies.
  ctx.translate(0, 0.34 * (1 - s));
  ctx.scale(s, s);
  const ph = seed * 0.731;
  switch (affinity) {
    case 'ascua':
      fire(ctx, col, layer, t + ph, seed, power);
      break;
    case 'rayo':
      lightning(ctx, col, layer, t + ph, seed, power);
      break;
    case 'marea':
      water(ctx, col, layer, t + ph, seed, power);
      break;
    case 'piedra':
      stone(ctx, col, layer, t + ph, seed, power);
      break;
    case 'vendaval':
      wind(ctx, col, layer, t + ph, seed, power);
      break;
  }
  ctx.restore();
}

type Pal = (typeof COLORS)[Affinity];

function glowBlob(ctx: Ctx, col: Pal, a: number, r = 0.46, y = 0.02): void {
  ctx.fillStyle = radial(ctx, 0, y, 0.03, r, rgba(col.glow, a), rgba(col.glow, 0));
  circle(ctx, 0, y, r);
  ctx.fill();
}

// ---------- Fuego: humo, llamas y brasas ----------

function fire(ctx: Ctx, col: Pal, layer: AuraLayer, t: number, seed: number, power: number): void {
  if (layer === 'back') {
    glowBlob(ctx, col, (0.34 + Math.sin(t * 5) * 0.08) * power);
    // Humo que sube desde los hombros, gris y cada vez más difuso.
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.45 + i / 5) % 1;
      const x = Math.sin(t * 1.3 + i * 2.1) * 0.09 + (i - 2) * 0.05;
      const y = 0.0 - p * 0.62;
      const r = 0.045 + p * 0.1;
      ctx.fillStyle = `rgba(52,44,50,${(1 - p) * 0.5 * power})`;
      circle(ctx, x, y, r);
      ctx.fill();
    }
    return;
  }
  // Lenguas de fuego que lamen el cuerpo.
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.6;
    const bx = Math.cos(a) * 0.2;
    const by = 0.06 + Math.sin(a) * 0.12;
    const flick = 0.5 + 0.5 * Math.sin(t * (7 + i) + i * 1.7);
    const h = (0.17 + flick * 0.12) * power + 0.04;
    const w = 0.058;
    const g = ctx.createLinearGradient(0, by, 0, by - h);
    g.addColorStop(0, rgba(col.glow, 0.85 * power + 0.1));
    g.addColorStop(1, rgba(col.core, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - w, by);
    ctx.quadraticCurveTo(bx - w * 0.6, by - h * 0.55, bx + Math.sin(t * 9 + i) * 0.02, by - h);
    ctx.quadraticCurveTo(bx + w * 0.6, by - h * 0.55, bx + w, by);
    ctx.closePath();
    ctx.fill();
  }
  // Brasas que saltan.
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.8 + i * 0.17 + (seed % 7) * 0.05) % 1;
    const x = Math.sin(i * 3.1 + t * 1.5) * 0.2;
    const y = 0.12 - p * 0.5;
    ctx.fillStyle = rgba(col.core, (1 - p) * 0.9 * power);
    circle(ctx, x, y, 0.012 + (1 - p) * 0.012);
    ctx.fill();
  }
}

// ---------- Rayo: arcos y chispas ----------

function lightning(ctx: Ctx, col: Pal, layer: AuraLayer, t: number, seed: number, power: number): void {
  if (layer === 'back') {
    glowBlob(ctx, col, (0.26 + Math.sin(t * 9) * 0.1) * power, 0.46);
    return;
  }
  // Los arcos cambian de forma unas diez veces por segundo (cada tic con su semilla).
  const tick = Math.floor(t * 10);
  const r = makeRand(tick * 977 + seed * 131 + 5);
  const arcs = power > 0.7 ? 4 : 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < arcs; k++) {
    if (r() < 0.12) continue; // parpadeo: a veces no hay arco
    const a0 = r() * Math.PI * 2;
    const x0 = Math.cos(a0) * 0.1;
    const y0 = 0.02 + Math.sin(a0) * 0.12;
    const a1 = a0 + (r() - 0.5) * 1.6;
    const len = 0.26 + r() * 0.16;
    const x1 = Math.cos(a1) * (0.1 + len);
    const y1 = 0.02 + Math.sin(a1) * (0.12 + len * 0.8);
    const steps = 5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const jitter = (1 - Math.abs(f - 0.5) * 1.2) * 0.05;
      ctx.lineTo(x0 + (x1 - x0) * f + (r() - 0.5) * jitter * 2, y0 + (y1 - y0) * f + (r() - 0.5) * jitter * 2);
    }
    ctx.strokeStyle = rgba(col.glow, 0.6 * power + 0.2);
    ctx.lineWidth = 0.055;
    ctx.stroke();
    ctx.strokeStyle = rgba(col.core, 1);
    ctx.lineWidth = 0.022;
    ctx.stroke();
  }
  // Chispas sueltas.
  for (let i = 0; i < 4; i++) {
    if (r() < 0.4) continue;
    const x = (r() - 0.5) * 0.7;
    const y = (r() - 0.55) * 0.7;
    ctx.fillStyle = rgba(col.core, 0.95);
    circle(ctx, x, y, 0.02 + r() * 0.014);
    ctx.fill();
    ctx.strokeStyle = rgba(col.glow, 0.9);
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.moveTo(x - 0.03, y);
    ctx.lineTo(x + 0.03, y);
    ctx.moveTo(x, y - 0.03);
    ctx.lineTo(x, y + 0.03);
    ctx.stroke();
  }
}

// ---------- Marea: gotas, burbujas y brillo húmedo ----------

function water(ctx: Ctx, col: Pal, layer: AuraLayer, t: number, seed: number, power: number): void {
  if (layer === 'back') {
    glowBlob(ctx, col, (0.22 + Math.sin(t * 2.2) * 0.05) * power, 0.44);
    // Charquito que se extiende bajo los pies.
    ctx.fillStyle = rgba(col.glow, 0.22 * power);
    ellipse(ctx, 0, 0.36, 0.26 + Math.sin(t * 1.8) * 0.015, 0.06);
    ctx.fill();
    return;
  }
  // Gotas que resbalan del cuerpo.
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.7 + i * 0.25 + (seed % 5) * 0.07) % 1;
    const x = (i - 1.5) * 0.12 + Math.sin(i * 2.3) * 0.03;
    const y = -0.02 + p * 0.38;
    ctx.fillStyle = rgba(col.glow, (1 - p * 0.6) * 0.85 * power + 0.1);
    ctx.beginPath();
    ctx.moveTo(x, y - 0.05);
    ctx.quadraticCurveTo(x + 0.042, y + 0.012, x, y + 0.034);
    ctx.quadraticCurveTo(x - 0.042, y + 0.012, x, y - 0.05);
    ctx.fill();
  }
  // Burbujas que suben.
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.4 + i * 0.27) % 1;
    const x = Math.sin(i * 4.1 + t) * 0.18;
    const y = 0.25 - p * 0.55;
    ctx.strokeStyle = rgba(col.core, (1 - p) * 0.8 * power + 0.05);
    ctx.lineWidth = 0.014;
    circle(ctx, x, y, 0.03 + p * 0.02);
    ctx.stroke();
  }
  // Un destello que recorre el cuerpo mojado.
  const sweep = ((t * 0.5) % 1.6) - 0.3;
  ctx.fillStyle = rgba(col.core, 0.18 * power);
  ellipse(ctx, -0.25 + sweep * 0.5, -0.02, 0.025, 0.2, 0.4);
  ctx.fill();
}

// ---------- Piedra: polvo y guijarros en órbita ----------

function stone(ctx: Ctx, col: Pal, layer: AuraLayer, t: number, seed: number, power: number): void {
  if (layer === 'back') {
    // Nube de polvo a los pies.
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.25 + i / 4) % 1;
      const x = (i - 1.5) * 0.14 + Math.sin(t + i) * 0.02;
      ctx.fillStyle = rgba(col.glow, (1 - p) * 0.4 * power);
      ellipse(ctx, x, 0.33 - p * 0.1, 0.1 + p * 0.08, 0.045 + p * 0.035);
      ctx.fill();
    }
    return;
  }
  // Guijarros que giran alrededor del cuerpo (delante y detrás según la fase).
  const n = power > 0.7 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const a = t * 1.3 + (i / n) * Math.PI * 2 + (seed % 9);
    const x = Math.cos(a) * 0.34;
    const y = 0.0 + Math.sin(a) * 0.12 - 0.02;
    const r = 0.048 + ((i * 7 + seed) % 3) * 0.01;
    ctx.fillStyle = rgba([150, 138, 112], 0.95);
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.3);
    ctx.lineTo(x - r * 0.4, y - r);
    ctx.lineTo(x + r, y - r * 0.5);
    ctx.lineTo(x + r * 0.7, y + r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba(col.core, 0.5 * power);
    ctx.fillRect(x - r * 0.4, y - r * 0.9, r * 0.8, r * 0.3);
  }
  // Motas de polvo y musgo.
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.3 + i * 0.21) % 1;
    ctx.fillStyle = rgba(col.core, (1 - p) * 0.75 * power);
    circle(ctx, Math.sin(i * 2.7) * 0.28, 0.3 - p * 0.55, 0.018);
    ctx.fill();
  }
}

// ---------- Viento: estelas y hojas ----------

function wind(ctx: Ctx, col: Pal, layer: AuraLayer, t: number, seed: number, power: number): void {
  if (layer === 'back') {
    glowBlob(ctx, col, 0.18 * power, 0.44);
    return;
  }
  ctx.lineCap = 'round';
  // Estelas en espiral alrededor del cuerpo.
  for (let i = 0; i < 3; i++) {
    const base = t * 2.2 + i * 2.1;
    ctx.strokeStyle = rgba(col.core, (0.7 - i * 0.1) * power + 0.08);
    ctx.lineWidth = 0.024;
    ctx.beginPath();
    const ry = 0.06 + i * 0.07;
    for (let k = 0; k <= 14; k++) {
      const a = base + k * 0.16;
      const x = Math.cos(a) * (0.26 + i * 0.02);
      const y = -0.1 + i * 0.12 + Math.sin(a) * ry;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Hojitas arrastradas por el remolino.
  for (let i = 0; i < 4; i++) {
    const a = t * 1.9 + (i / 4) * Math.PI * 2 + (seed % 7);
    const x = Math.cos(a) * 0.3;
    const y = Math.sin(a * 1.3) * 0.14 - 0.02 - (i % 2) * 0.1;
    ctx.fillStyle = rgba(col.glow, 0.9 * power + 0.05);
    ellipse(ctx, x, y, 0.04, 0.02, a * 2);
    ctx.fill();
  }
}
