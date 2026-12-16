import { type Ctx, INK, circle, ellipse, radial, vGrad } from './draw';
import { makeRand, mix, rgba } from './noise';
import type { GateStyle, Theme, WallStyle } from './themes';
import { E, N, S, T, W, cached, stairsTile, wallTile } from './tileart';

/*
 * Paredes y salidas con carácter de zona. El bosque no tiene muros de ladrillo sino árboles apretados, las raíces tienen tierra y
 * raíces gruesas, la cumbre tiene hielo; y la salida de cada sector es un hueco en esa misma pared (un arco de ramas, una madriguera,
 * una boca de mina, un sumidero...) en lugar de una escalera en medio del suelo.
 */

export const wallStyleOf = (th: Theme): WallStyle => th.wall ?? 'piedra';
export const gateStyleOf = (th: Theme): GateStyle => th.gate ?? 'escalera';

/** Color del resplandor de la salida (se anima en el renderizador). */
export const GATE_GLOW: Record<GateStyle, readonly [number, number, number]> = {
  escalera: [150, 100, 255],
  bosque: [255, 233, 160],
  madriguera: [79, 224, 192],
  arco: [255, 138, 61],
  mina: [255, 216, 74],
  sumidero: [47, 224, 208],
  portal: [160, 112, 255],
  huesos: [242, 234, 208],
  cueva: [159, 224, 255],
  bronce: [255, 211, 106],
};

/** Pared según el estilo de la zona. `mask`: bits N/E/S/W de huecos abiertos (como `wallTile`). */
export function themedWall(th: Theme, variant: number, mask: number): HTMLCanvasElement {
  switch (wallStyleOf(th)) {
    case 'arboles':
      return treeWall(th, variant, mask);
    case 'raices':
      return rootWall(th, variant, mask);
    case 'hielo':
      return iceWall(th, variant, mask);
    default:
      return wallTile(th, variant, mask);
  }
}

const WALLISH = new Set(['wall', 'cracked', 'secret']);

/** ¿La salida está tallada en una pared (pared al norte y suelo al sur) o es una escalera en medio de la sala? */
export function isWallExit(map: { width: number; height: number; tiles: readonly string[] }, x: number, y: number): boolean {
  const at = (xx: number, yy: number): boolean => xx >= 0 && yy >= 0 && xx < map.width && yy < map.height && WALLISH.has(map.tiles[yy * map.width + xx]);
  return at(x, y - 1) && !at(x, y + 1);
}

/** Salida según el estilo de la zona. */
export function themedGate(th: Theme): HTMLCanvasElement {
  const style = gateStyleOf(th);
  return style === 'escalera' ? stairsTile(th) : gateTile(th, style);
}

const FACE_Y = T * 0.4;

function blob(ctx: Ctx, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ellipse(ctx, x, y, r, r * 0.82, 0);
  ctx.fill();
}

// ---------- Árboles ----------

function treeColors(th: Theme): { deep: string; base: string; light: string; bark: string; barkDark: string } {
  const base = mix(th.roof, th.accent, 0.28);
  return {
    deep: mix(th.roofDark, '#000000', 0.2),
    base,
    light: mix(base, th.accent2, 0.5),
    bark: mix(th.faceLight, '#7a5a3a', 0.45),
    barkDark: mix(th.faceDark, '#2a1c10', 0.5),
  };
}

function treeWall(th: Theme, variant: number, mask: number): HTMLCanvasElement {
  return cached(`${th.name}|tree|${variant}|${mask}`, (ctx) => {
    const c = treeColors(th);
    const r = makeRand(variant * 7919 + 11);
    // Copas vistas desde arriba: manchas de tres tonos que se solapan.
    ctx.fillStyle = vGrad(ctx, 0, T, c.base, c.deep);
    ctx.fillRect(0, 0, T, T);
    for (let pass = 0; pass < 3; pass++) {
      const fill = [rgba(c.deep, 0.55), rgba(c.base, 0.7), rgba(c.light, 0.5)][pass];
      for (let i = 0; i < 9; i++) blob(ctx, r() * T, r() * T, 9 + r() * 12, fill);
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = r() < 0.5 ? rgba(c.light, 0.55) : 'rgba(0,0,0,0.18)';
      ellipse(ctx, r() * T, r() * T, 1.6 + r() * 2.2, 1 + r() * 1.4, r() * 3);
      ctx.fill();
    }
    if (mask & S) {
      // Cara frontal: sotobosque oscuro con troncos.
      ctx.fillStyle = vGrad(ctx, FACE_Y, T, '#0b120c', mix(c.deep, '#000000', 0.5));
      ctx.fillRect(0, FACE_Y, T, T - FACE_Y);
      const count = 3;
      for (let k = 0; k < count; k++) {
        const w = 17 + r() * 9;
        const cx = 8 + (k + 0.5) * (T / count) - 8 + r() * 14;
        const top = FACE_Y - 2;
        // Tronco con degradado horizontal (luz a la izquierda).
        const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
        g.addColorStop(0, c.bark);
        g.addColorStop(0.55, mix(c.bark, c.barkDark, 0.5));
        g.addColorStop(1, c.barkDark);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + 2, top);
        ctx.lineTo(cx + w / 2 - 2, top);
        ctx.lineTo(cx + w / 2 + 1, T - 20);
        ctx.quadraticCurveTo(cx + w / 2 + 5, T - 6, cx + w / 2 + 11, T);
        ctx.lineTo(cx - w / 2 - 11, T);
        ctx.quadraticCurveTo(cx - w / 2 - 5, T - 6, cx - w / 2 - 1, T - 20);
        ctx.closePath();
        ctx.fill();
        // Surcos de corteza.
        ctx.strokeStyle = rgba(c.barkDark, 0.8);
        ctx.lineWidth = 1.6;
        for (let j = 0; j < 4; j++) {
          const x = cx - w / 2 + 3 + r() * (w - 6);
          ctx.beginPath();
          ctx.moveTo(x, top + 4 + r() * 8);
          ctx.lineTo(x + (r() - 0.5) * 4, T - 8 - r() * 10);
          ctx.stroke();
        }
        // Nudo y musgo.
        if (r() < 0.6) {
          ctx.fillStyle = rgba(c.barkDark, 0.9);
          ellipse(ctx, cx + (r() - 0.5) * 6, FACE_Y + 16 + r() * 18, 3.2, 4.6, 0);
          ctx.fill();
        }
        ctx.fillStyle = rgba(th.accent, 0.35);
        ellipse(ctx, cx - w / 2 + 4, FACE_Y + 12 + r() * 16, 4, 8, 0.2);
        ctx.fill();
      }
      // Alero de hojas sobre los troncos y enredaderas colgando.
      for (let i = 0; i < 9; i++) blob(ctx, 4 + i * 11 + r() * 4, FACE_Y + (r() - 0.35) * 6, 10 + r() * 6, i % 2 ? c.base : c.deep);
      for (let i = 0; i < 6; i++) blob(ctx, 6 + i * 16 + r() * 5, FACE_Y + 2 + r() * 4, 6 + r() * 4, rgba(c.light, 0.85));
      ctx.strokeStyle = rgba(c.base, 0.9);
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const x = 6 + r() * (T - 12);
        const len = 8 + r() * 18;
        ctx.beginPath();
        ctx.moveTo(x, FACE_Y + 4);
        ctx.lineTo(x + (r() - 0.5) * 3, FACE_Y + 4 + len);
        ctx.stroke();
        blob(ctx, x, FACE_Y + 4 + len, 2.6, c.light);
      }
      ctx.fillStyle = rgba(th.lip, 0.5);
      ctx.fillRect(0, FACE_Y - 1, T, 1.4);
      // Sombra de contacto.
      ctx.fillStyle = vGrad(ctx, T - 14, T, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)');
      ctx.fillRect(0, T - 14, T, 14);
    }
    // Bordes abiertos: el follaje desborda un poco hacia los lados despejados.
    const bottom = mask & S ? FACE_Y : T;
    if (mask & N) {
      for (let i = 0; i < 8; i++) blob(ctx, i * 13 + r() * 5, 2 + r() * 5, 8 + r() * 5, rgba(c.light, 0.75));
      ctx.fillStyle = INK;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, 0, T, 2);
      ctx.globalAlpha = 1;
    }
    if (mask & W) {
      for (let i = 0; i * 12 < bottom; i++) blob(ctx, 1 + r() * 4, 6 + i * 12 + r() * 4, 6 + r() * 4, rgba(c.light, 0.7));
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(0, 0, 2, T);
    }
    if (mask & E) {
      for (let i = 0; i * 12 < bottom; i++) blob(ctx, T - 1 - r() * 4, 6 + i * 12 + r() * 4, 6 + r() * 4, rgba(c.light, 0.6));
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(T - 2, 0, 2, T);
    }
  });
}

// ---------- Raíces ----------

function rootStroke(ctx: Ctx, pts: [number, number, number, number, number, number, number, number], w: number, light: string, dark: string): void {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = pts;
  for (const [dy, col, lw] of [
    [2.5, dark, w + 2],
    [0, light, w],
    [-w * 0.22, rgba('#ffffff', 0.14), Math.max(1.2, w * 0.28)],
  ] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0 + dy);
    ctx.bezierCurveTo(x1, y1 + dy, x2, y2 + dy, x3, y3 + dy);
    ctx.stroke();
  }
}

function rootWall(th: Theme, variant: number, mask: number): HTMLCanvasElement {
  return cached(`${th.name}|root|${variant}|${mask}`, (ctx) => {
    const r = makeRand(variant * 6151 + 29);
    const rootLight = mix(th.faceLight, '#c49a6a', 0.35);
    const rootDark = mix(th.faceDark, '#000000', 0.35);
    ctx.fillStyle = vGrad(ctx, 0, T, th.roof, th.roofDark);
    ctx.fillRect(0, 0, T, T);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = r() < 0.5 ? rgba(th.roofDark, 0.5) : 'rgba(255,230,190,0.06)';
      ellipse(ctx, r() * T, r() * T, 3 + r() * 7, 2 + r() * 4, r() * 3);
      ctx.fill();
    }
    // Raíces gruesas que serpentean por la cima.
    for (let i = 0; i < 3; i++) {
      const y = 12 + i * 28 + r() * 8;
      rootStroke(ctx, [-6, y + r() * 14, 24, y - 18 + r() * 14, 60, y + 18 - r() * 14, T + 6, y + (r() - 0.5) * 16], 6 + r() * 5, rootLight, rootDark);
    }
    // Hongos que alumbran.
    for (let i = 0; i < 3; i++) {
      const x = 8 + r() * (T - 16);
      const y = 8 + r() * (FACE_Y - 14);
      ctx.fillStyle = radial(ctx, x, y, 0.5, 11, rgba(th.accent, 0.55), rgba(th.accent, 0));
      ctx.fillRect(x - 12, y - 12, 24, 24);
      ctx.fillStyle = th.accent;
      ellipse(ctx, x, y, 2.4, 1.6, 0);
      ctx.fill();
    }
    if (mask & S) {
      // Cara de tierra por estratos, atravesada por raíces que cuelgan.
      ctx.fillStyle = vGrad(ctx, FACE_Y, T, th.faceLight, th.faceDark);
      ctx.fillRect(0, FACE_Y, T, T - FACE_Y);
      for (let k = 0; k < 4; k++) {
        const y = FACE_Y + 8 + k * 13 + r() * 4;
        ctx.fillStyle = k % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(255,220,170,0.08)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(24, y - 4 + r() * 8, 60, y - 4 + r() * 8, T, y + r() * 4);
        ctx.lineTo(T, y + 7);
        ctx.lineTo(0, y + 7);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        circle(ctx, r() * T, FACE_Y + 4 + r() * (T - FACE_Y - 8), 0.8 + r() * 1.8);
        ctx.fill();
      }
      for (let i = 0; i < 3; i++) {
        const x = 8 + i * 30 + r() * 12;
        rootStroke(ctx, [x, FACE_Y - 2, x + (r() - 0.5) * 22, FACE_Y + 18, x + (r() - 0.5) * 24, T - 30, x + (r() - 0.5) * 26, T + 2], 5 + r() * 4, rootLight, rootDark);
      }
      for (let i = 0; i < 2; i++) {
        const x = 12 + r() * (T - 24);
        const y = FACE_Y + 14 + r() * (T - FACE_Y - 30);
        ctx.fillStyle = radial(ctx, x, y, 0.5, 9, rgba(th.accent2, 0.55), rgba(th.accent2, 0));
        ctx.fillRect(x - 10, y - 10, 20, 20);
        ctx.fillStyle = th.accent2;
        circle(ctx, x, y, 1.6);
        ctx.fill();
      }
      ctx.fillStyle = rgba(th.lip, 0.55);
      ctx.fillRect(0, FACE_Y - 2, T, 2.6);
      ctx.fillStyle = vGrad(ctx, FACE_Y, FACE_Y + 10, 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0)');
      ctx.fillRect(0, FACE_Y + 0.5, T, 10);
      ctx.fillStyle = vGrad(ctx, T - 14, T, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)');
      ctx.fillRect(0, T - 14, T, 14);
    }
    const bottom = mask & S ? FACE_Y : T;
    if (mask & N) {
      ctx.fillStyle = vGrad(ctx, 0, 14, rgba(th.lip, 0.5), rgba(th.lip, 0));
      ctx.fillRect(0, 0, T, 14);
    }
    if (mask & W) {
      ctx.fillStyle = rgba(th.lip, 0.35);
      ctx.fillRect(0, 0, 5, bottom);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, 0, 2, T);
    }
    if (mask & E) {
      ctx.fillStyle = rgba(th.lip, 0.25);
      ctx.fillRect(T - 5, 0, 5, bottom);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(T - 2, 0, 2, T);
    }
  });
}

// ---------- Hielo ----------

function iceWall(th: Theme, variant: number, mask: number): HTMLCanvasElement {
  return cached(`${th.name}|ice|${variant}|${mask}`, (ctx) => {
    const r = makeRand(variant * 5171 + 7);
    const snow = mix(th.roof, '#ffffff', 0.45);
    ctx.fillStyle = vGrad(ctx, 0, T, snow, mix(th.roof, '#ffffff', 0.15));
    ctx.fillRect(0, 0, T, T);
    // Cristales vistos desde arriba y nieve soplada.
    for (let i = 0; i < 6; i++) {
      const x = r() * T;
      const y = r() * T;
      const s = 7 + r() * 11;
      ctx.fillStyle = rgba('#ffffff', 0.35);
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.7, y);
      ctx.lineTo(x, y + s * 0.8);
      ctx.lineTo(x - s * 0.7, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(th.accent2, 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      circle(ctx, r() * T, r() * T, 0.7 + r() * 1.4);
      ctx.fill();
    }
    if (mask & S) {
      // Cara de hielo: bloques translúcidos con facetas, grietas blancas y carámbanos.
      ctx.fillStyle = vGrad(ctx, FACE_Y, T, mix(th.faceLight, '#ffffff', 0.35), mix(th.faceDark, '#1a3a5a', 0.3));
      ctx.fillRect(0, FACE_Y, T, T - FACE_Y);
      const rows = 2;
      const rh = (T - FACE_Y) / rows;
      for (let row = 0; row < rows; row++) {
        const off = row % 2 ? 0 : 20;
        for (let k = -1; k < 3; k++) {
          const x = off + k * 48;
          const y = FACE_Y + row * rh;
          ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(40,90,150,0.16)';
          ctx.fillRect(Math.max(0, x + 1), y + 1, Math.min(46, T - x), rh - 2);
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.beginPath();
          ctx.moveTo(x + 4, y + 3);
          ctx.lineTo(x + 20, y + 3);
          ctx.lineTo(x + 8, y + rh * 0.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = th.mortar;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rh);
          ctx.stroke();
        }
        ctx.strokeStyle = th.mortar;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, FACE_Y + (row + 1) * rh);
        ctx.lineTo(T, FACE_Y + (row + 1) * rh);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const x = 8 + r() * (T - 16);
        ctx.beginPath();
        ctx.moveTo(x, FACE_Y + 6);
        ctx.lineTo(x + (r() - 0.5) * 12, FACE_Y + 20);
        ctx.lineTo(x + (r() - 0.5) * 16, FACE_Y + 34);
        ctx.stroke();
      }
      // Carámbanos del labio.
      for (let i = 0; i < 7; i++) {
        const x = 4 + i * 14 + r() * 6;
        const len = 6 + r() * 14;
        ctx.fillStyle = 'rgba(235,248,255,0.92)';
        ctx.beginPath();
        ctx.moveTo(x - 3, FACE_Y);
        ctx.lineTo(x + 3, FACE_Y);
        ctx.lineTo(x, FACE_Y + len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = th.lip;
      ctx.fillRect(0, FACE_Y - 3, T, 3.5);
      ctx.fillStyle = vGrad(ctx, T - 14, T, 'rgba(0,0,0,0)', 'rgba(10,30,60,0.45)');
      ctx.fillRect(0, T - 14, T, 14);
    }
    const bottom = mask & S ? FACE_Y : T;
    if (mask & N) {
      ctx.fillStyle = vGrad(ctx, 0, 14, rgba('#ffffff', 0.7), rgba('#ffffff', 0));
      ctx.fillRect(0, 0, T, 14);
    }
    if (mask & W) {
      ctx.fillStyle = rgba('#ffffff', 0.55);
      ctx.fillRect(0, 0, 5, bottom);
      ctx.fillStyle = 'rgba(20,50,90,0.35)';
      ctx.fillRect(0, 0, 2, T);
    }
    if (mask & E) {
      ctx.fillStyle = rgba('#ffffff', 0.4);
      ctx.fillRect(T - 5, 0, 5, bottom);
      ctx.fillStyle = 'rgba(20,50,90,0.4)';
      ctx.fillRect(T - 2, 0, 2, T);
    }
  });
}

// ---------- Salidas ----------

/** Recorta un arco (de medio punto) donde se abre la salida. */
function archPath(ctx: Ctx, x0: number, x1: number, spring: number, bottom: number): void {
  const cx = (x0 + x1) / 2;
  ctx.beginPath();
  ctx.moveTo(x0, bottom);
  ctx.lineTo(x0, spring);
  ctx.arc(cx, spring, (x1 - x0) / 2, Math.PI, 0);
  ctx.lineTo(x1, bottom);
  ctx.closePath();
}

function gateTile(th: Theme, style: GateStyle): HTMLCanvasElement {
  return cached(`${th.name}|gate|${style}`, (ctx) => {
    const r = makeRand(style.length * 131 + 17);
    // La pared del nicho (abierta solo al sur, como cualquier pared con suelo delante).
    ctx.drawImage(themedWall(th, 1, S), 0, 0);
    const X0 = 16;
    const X1 = 80;
    const SPRING = 50;
    const cx = (X0 + X1) / 2;

    if (style === 'portal') {
      // Aro de piedra con un cielo estrellado dentro.
      const py = 58;
      ctx.save();
      circle(ctx, cx, py, 30);
      ctx.clip();
      ctx.fillStyle = radial(ctx, cx, py, 2, 32, '#7a4cff', '#0a0620');
      ctx.fillRect(0, 0, T, T);
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = `rgba(255,245,200,${0.4 + r() * 0.6})`;
        circle(ctx, cx + (r() - 0.5) * 56, py + (r() - 0.5) * 56, 0.6 + r() * 1.2);
        ctx.fill();
      }
      ctx.restore();
      ctx.lineWidth = 7;
      ctx.strokeStyle = mix(th.faceDark, '#000000', 0.2);
      circle(ctx, cx, py, 32);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = th.accent2;
      circle(ctx, cx, py, 29);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillStyle = th.accent;
        circle(ctx, cx + Math.cos(a) * 32, py + Math.sin(a) * 32, 2.4);
        ctx.fill();
      }
      return;
    }

    // Marco exterior (grueso) y hueco.
    ctx.save();
    archPath(ctx, X0 - 7, X1 + 7, SPRING, T);
    ctx.fillStyle = frameColor(th, style);
    ctx.fill();
    ctx.restore();
    ctx.save();
    archPath(ctx, X0, X1, SPRING, T);
    ctx.clip();
    fillInterior(ctx, th, style, r, X0, X1, SPRING, cx);
    // Sombra interior del borde.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 6;
    archPath(ctx, X0, X1, SPRING, T);
    ctx.stroke();
    ctx.restore();
    decorateFrame(ctx, th, style, r, X0, X1, SPRING, cx);
  });
}

function frameColor(th: Theme, style: GateStyle): string {
  switch (style) {
    case 'bosque':
      return mix(th.faceDark, '#2a1c10', 0.55);
    case 'madriguera':
      return mix(th.faceLight, '#c49a6a', 0.3);
    case 'mina':
      return '#6b4a2a';
    case 'bronce':
      return '#8a6a2c';
    case 'cueva':
      return '#e8f6ff';
    case 'huesos':
      return '#d9d2bc';
    case 'sumidero':
      return mix(th.faceLight, '#2f6a70', 0.4);
    default:
      return th.lip;
  }
}

function fillInterior(ctx: Ctx, th: Theme, style: GateStyle, r: () => number, x0: number, x1: number, spring: number, cx: number): void {
  const grad = (inner: string, outer: string, y = 70): void => {
    ctx.fillStyle = radial(ctx, cx, y, 2, 46, inner, outer);
    ctx.fillRect(x0, 0, x1 - x0, T);
  };
  switch (style) {
    case 'bosque': {
      // Un claro luminoso al fondo del pasillo de árboles, con un sendero que entra.
      grad(rgba(th.glow, 0.95), '#142414', 62);
      ctx.fillStyle = vGrad(ctx, spring, T, 'rgba(0,0,0,0)', rgba(mix(th.floorA, th.glow, 0.25), 0.9));
      ctx.beginPath();
      ctx.moveTo(cx - 5, spring + 6);
      ctx.lineTo(cx + 5, spring + 6);
      ctx.lineTo(x1 - 2, T);
      ctx.lineTo(x0 + 2, T);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = rgba(mix(th.accent, th.accent2, r()), 0.8);
        ellipse(ctx, x0 + r() * (x1 - x0), 24 + r() * 50, 2.4, 1.5, r() * 3);
        ctx.fill();
      }
      break;
    }
    case 'madriguera':
      grad('#05020a', '#120804', 56);
      ctx.fillStyle = radial(ctx, cx, T, 2, 40, rgba(th.accent, 0.55), rgba(th.accent, 0));
      ctx.fillRect(x0, 40, x1 - x0, T);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = th.accent;
        circle(ctx, x0 + 6 + r() * (x1 - x0 - 12), 50 + r() * 40, 1 + r() * 1.5);
        ctx.fill();
      }
      break;
    case 'arco':
      grad('#2a0d08', '#06030a', 80);
      ctx.fillStyle = radial(ctx, cx, T + 4, 2, 50, rgba(th.accent, 0.8), rgba(th.accent, 0));
      ctx.fillRect(x0, 30, x1 - x0, T);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.1 + i * 0.05})`;
        ctx.fillRect(x0 + 6 + i * 3, T - 8 - i * 11, x1 - x0 - 12 - i * 6, 3);
      }
      break;
    case 'mina': {
      grad('#14100a', '#020202', 70);
      ctx.strokeStyle = 'rgba(190,190,200,0.55)';
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 4, 52);
        ctx.lineTo(cx + s * 22, T);
        ctx.stroke();
      }
      ctx.fillStyle = radial(ctx, x0 + 10, 30, 1, 30, rgba(th.accent, 0.8), rgba(th.accent, 0));
      ctx.fillRect(x0, 0, 40, 70);
      break;
    }
    case 'sumidero': {
      grad(rgba(th.accent, 0.9), '#031820', 64);
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.55 - k * 0.07})`;
        ctx.beginPath();
        const rad = 28 - k * 4;
        for (let a = 0; a < Math.PI * 2.6; a += 0.2) {
          const rr = rad * (1 - a / (Math.PI * 2.6));
          const px = cx + Math.cos(a + k) * rr;
          const py = 66 + Math.sin(a + k) * rr * 0.7;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      break;
    }
    case 'huesos': {
      grad(rgba(th.glow, 0.85), '#0e0e12', 70);
      // La silueta de una campana enmudecida al fondo.
      ctx.fillStyle = 'rgba(15,15,20,0.85)';
      ctx.beginPath();
      ctx.moveTo(cx - 12, 74);
      ctx.quadraticCurveTo(cx - 14, 52, cx, 44);
      ctx.quadraticCurveTo(cx + 14, 52, cx + 12, 74);
      ctx.closePath();
      ctx.fill();
      circle(ctx, cx, 78, 3);
      ctx.fill();
      break;
    }
    case 'cueva': {
      grad(rgba('#bfe8ff', 0.95), '#0a1c33', 76);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ellipse(ctx, cx, T - 2, 34, 9, 0);
      ctx.fill();
      break;
    }
    case 'bronce': {
      grad('#020104', '#0c0804', 60);
      // Rendija de luz dorada entre las dos hojas.
      const g = ctx.createLinearGradient(cx - 4, 0, cx + 4, 0);
      g.addColorStop(0, 'rgba(255,211,106,0)');
      g.addColorStop(0.5, 'rgba(255,230,160,0.95)');
      g.addColorStop(1, 'rgba(255,211,106,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 5, spring - 22, 10, T);
      break;
    }
    default:
      grad('#10081c', '#05030a', 70);
  }
}

function decorateFrame(ctx: Ctx, th: Theme, style: GateStyle, r: () => number, x0: number, x1: number, spring: number, cx: number): void {
  ctx.save();
  switch (style) {
    case 'bosque': {
      // Dos troncos que enmarcan y ramas que se cruzan por encima.
      for (const x of [x0 - 4, x1 + 4]) {
        const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
        g.addColorStop(0, mix(th.faceLight, '#7a5a3a', 0.5));
        g.addColorStop(1, mix(th.faceDark, '#2a1c10', 0.5));
        ctx.fillStyle = g;
        ctx.fillRect(x - 8, spring - 4, 16, T - spring + 4);
      }
      const leaf = mix(th.roof, th.accent, 0.35);
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        blob(ctx, cx + Math.cos(a) * 36, spring + Math.sin(a) * 36 - 2 + r() * 4, 8 + r() * 5, i % 2 ? leaf : mix(leaf, th.accent2, 0.4));
      }
      ctx.strokeStyle = rgba(leaf, 0.95);
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const x = x0 + 4 + r() * (x1 - x0 - 8);
        const len = 6 + r() * 12;
        ctx.beginPath();
        ctx.moveTo(x, spring - 22 + r() * 8);
        ctx.lineTo(x, spring - 22 + len);
        ctx.stroke();
        blob(ctx, x, spring - 22 + len, 2.4, th.accent2);
      }
      break;
    }
    case 'madriguera': {
      const rootLight = mix(th.faceLight, '#c49a6a', 0.35);
      const rootDark = mix(th.faceDark, '#000000', 0.35);
      rootStroke(ctx, [x0 - 6, T, x0 - 12, spring + 10, x0 + 4, spring - 30, cx, spring - 34], 8, rootLight, rootDark);
      rootStroke(ctx, [x1 + 6, T, x1 + 12, spring + 10, x1 - 4, spring - 30, cx, spring - 34], 8, rootLight, rootDark);
      rootStroke(ctx, [x0 + 4, spring - 24, x0 + 8, spring - 4, x0 + 2, spring + 14, x0 + 6, spring + 26], 4, rootLight, rootDark);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = th.accent;
        circle(ctx, x0 + r() * (x1 - x0), spring - 30 + r() * 10, 1.6);
        ctx.fill();
      }
      break;
    }
    case 'arco': {
      // Dovelas de piedra alrededor del arco.
      ctx.strokeStyle = th.mortar;
      ctx.lineWidth = 1.6;
      const R0 = (x1 - x0) / 2;
      for (let i = 1; i < 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R0, spring + Math.sin(a) * R0);
        ctx.lineTo(cx + Math.cos(a) * (R0 + 7), spring + Math.sin(a) * (R0 + 7));
        ctx.stroke();
      }
      ctx.strokeStyle = th.lip;
      ctx.lineWidth = 2.4;
      archPath(ctx, x0 - 7, x1 + 7, spring, T);
      ctx.stroke();
      break;
    }
    case 'mina': {
      // Dos postes y un dintel de madera con clavos, y un farol.
      for (const x of [x0 - 8, x1 - 2]) {
        ctx.fillStyle = '#7a5530';
        ctx.fillRect(x, spring - 20, 10, T - spring + 20);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x + 7, spring - 20, 3, T - spring + 20);
      }
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(x0 - 12, spring - 28, x1 - x0 + 24, 12);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x0 - 12, spring - 18, x1 - x0 + 24, 2);
      ctx.fillStyle = '#c9c9d4';
      for (const x of [x0 - 6, cx, x1 + 6]) {
        circle(ctx, x, spring - 22, 1.6);
        ctx.fill();
      }
      ctx.fillStyle = th.accent;
      ellipse(ctx, x0 + 6, spring + 4, 3, 4.2, 0);
      ctx.fill();
      break;
    }
    case 'sumidero': {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      archPath(ctx, x0 - 3, x1 + 3, spring, T);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        circle(ctx, x0 + r() * (x1 - x0), T - 4 - r() * 8, 1.4 + r() * 1.6);
        ctx.fill();
      }
      break;
    }
    case 'huesos': {
      // Costillas curvas y vértebras como arco.
      ctx.strokeStyle = '#efe9d6';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      archPath(ctx, x0 - 6, x1 + 6, spring, T);
      ctx.stroke();
      ctx.fillStyle = '#f7f2e2';
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        circle(ctx, cx + Math.cos(a) * ((x1 - x0) / 2 + 6), spring + Math.sin(a) * ((x1 - x0) / 2 + 6), 3.4);
        ctx.fill();
      }
      break;
    }
    case 'cueva': {
      for (let i = 0; i < 8; i++) {
        const x = x0 + 4 + i * ((x1 - x0 - 8) / 7);
        const top = spring - Math.sqrt(Math.max(0, ((x1 - x0) / 2) ** 2 - (x - cx) ** 2));
        const len = 8 + r() * 14;
        ctx.fillStyle = 'rgba(240,250,255,0.95)';
        ctx.beginPath();
        ctx.moveTo(x - 3, top);
        ctx.lineTo(x + 3, top);
        ctx.lineTo(x, top + len);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'bronce': {
      // Dos hojas de bronce entreabiertas, con remaches.
      for (const s of [-1, 1]) {
        const bx = s < 0 ? x0 : cx + 5;
        const g = ctx.createLinearGradient(bx, 0, bx + (x1 - x0) / 2 - 5, 0);
        g.addColorStop(0, '#6e5020');
        g.addColorStop(0.5, '#c79a46');
        g.addColorStop(1, '#6e5020');
        ctx.fillStyle = g;
        ctx.fillRect(bx, spring - 6, (x1 - x0) / 2 - 5, T - spring + 6);
        ctx.fillStyle = '#ffe9a8';
        for (let k = 0; k < 4; k++) {
          circle(ctx, bx + 6 + (k % 2) * 14, spring + 6 + Math.floor(k / 2) * 18, 1.6);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#ffd36a';
      ctx.lineWidth = 2.4;
      archPath(ctx, x0 - 7, x1 + 7, spring, T);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

