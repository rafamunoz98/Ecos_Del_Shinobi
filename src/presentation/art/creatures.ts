import { type Ctx, INK, circle, ellipse, radial, roundRectPath, vGrad } from './draw';

/**
 * Monstruos y objetos de la campaña larga (Hito 8.1), dibujados por arquetipo: cada criatura es un cuerpo base (cuadrúpedo,
 * serpiente, espectro, gólem, ave, medusa) con su paleta, ojos y extras. Miran a la derecha (quien llama voltea con scale(-1,1)).
 * Los pies quedan en y ≈ +0.34, como el resto de actores.
 */

export interface CreaturePose {
  t: number;
  walk: number;
  phase: number;
  charging?: boolean;
  bossPhase?: number;
}

type Body = 'quad' | 'serpent' | 'wisp' | 'golem' | 'bird' | 'jelly';

interface CreatureSpec {
  body: Body;
  /** Colores del cuerpo (claro, oscuro) y de lo que brilla (ojos, grietas, llama). */
  c1: string;
  c2: string;
  glow: string;
  scale?: number;
  alpha?: number;
  /** Extras: pinchos en el lomo, llama sobre el cuerpo, grietas brillantes, un solo ojo grande, halo de chispas. */
  spikes?: boolean;
  flame?: boolean;
  cracks?: boolean;
  cyclops?: boolean;
  sparks?: boolean;
  /** Cuernos o cresta (cuadrúpedo y gólem). */
  horns?: boolean;
}

const hexA = (hex: string, a: number): string => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

const ol = (ctx: Ctx, w = 0.045): void => {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
};

const shadow = (ctx: Ctx, rx = 0.26, ry = 0.08, a = 0.36, y = 0.35): void => {
  ctx.fillStyle = `rgba(6,4,12,${a})`;
  ellipse(ctx, 0, y, rx, ry);
  ctx.fill();
};

const eye = (ctx: Ctx, x: number, y: number, r: number, glow: string): void => {
  ctx.fillStyle = radial(ctx, x, y, 0.005, r * 2.6, hexA(glow, 0.9), hexA(glow, 0));
  circle(ctx, x, y, r * 2.6);
  ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ellipse(ctx, x, y, r, r * 1.2);
  ctx.fill();
  ctx.fillStyle = INK;
  ellipse(ctx, x + r * 0.2, y, r * 0.35, r * 0.9);
  ctx.fill();
};

function quad(ctx: Ctx, sp: CreatureSpec, { t, walk, phase, charging }: CreaturePose): void {
  shadow(ctx, 0.34, 0.08);
  const bob = Math.sin(t * 3) * 0.012 - Math.abs(Math.sin(phase)) * 0.04 * walk;
  ctx.save();
  ctx.translate(0, bob);
  // Cola.
  ctx.beginPath();
  ctx.moveTo(-0.26, 0.04);
  ctx.quadraticCurveTo(-0.44, -0.04 + Math.sin(t * 4) * 0.05, -0.4, -0.22 + Math.sin(t * 4) * 0.04);
  ctx.lineWidth = 0.075;
  ctx.strokeStyle = sp.c2;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (sp.flame) {
    ctx.fillStyle = radial(ctx, -0.4, -0.24, 0.01, 0.16, hexA(sp.glow, 0.9), hexA(sp.glow, 0));
    circle(ctx, -0.4, -0.24, 0.16);
    ctx.fill();
  }
  // Patas.
  for (const [x, ph] of [[-0.19, 0], [-0.08, Math.PI], [0.1, Math.PI], [0.21, 0]] as const) {
    const dy = Math.sin(phase + ph) * 0.05 * walk;
    roundRectPath(ctx, x - 0.035, 0.1 + dy, 0.07, 0.24 - dy * 0.3, 0.03);
    ctx.fillStyle = sp.c2;
    ctx.fill();
    ol(ctx, 0.035);
  }
  // Pinchos.
  if (sp.spikes) {
    ctx.fillStyle = sp.c2;
    for (let i = 0; i < 5; i++) {
      const x = -0.2 + i * 0.1;
      ctx.beginPath();
      ctx.moveTo(x - 0.04, -0.02);
      ctx.lineTo(x, -0.17 - Math.sin(t * 5 + i) * 0.01);
      ctx.lineTo(x + 0.04, -0.02);
      ctx.closePath();
      ctx.fill();
      ol(ctx, 0.025);
    }
  }
  // Cuerpo.
  ellipse(ctx, 0, 0.04, 0.3, 0.17);
  ctx.fillStyle = vGrad(ctx, -0.14, 0.22, sp.c1, sp.c2);
  ctx.fill();
  ol(ctx, 0.05);
  if (sp.cracks) {
    ctx.strokeStyle = hexA(sp.glow, 0.85);
    ctx.lineWidth = 0.022;
    ctx.beginPath();
    ctx.moveTo(-0.18, 0.0);
    ctx.lineTo(-0.08, 0.08);
    ctx.lineTo(0.0, 0.0);
    ctx.lineTo(0.1, 0.1);
    ctx.stroke();
  }
  // Cabeza y hocico.
  ellipse(ctx, 0.3, -0.04, 0.14, 0.12);
  ctx.fillStyle = vGrad(ctx, -0.16, 0.08, sp.c1, sp.c2);
  ctx.fill();
  ol(ctx, 0.045);
  ellipse(ctx, 0.41, -0.01, 0.07, 0.05);
  ctx.fillStyle = sp.c2;
  ctx.fill();
  ol(ctx, 0.03);
  if (sp.horns) {
    ctx.fillStyle = '#efe6cf';
    for (const dx of [0.22, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(dx - 0.02, -0.13);
      ctx.lineTo(dx - 0.05, -0.27);
      ctx.lineTo(dx + 0.03, -0.14);
      ctx.closePath();
      ctx.fill();
      ol(ctx, 0.025);
    }
  }
  eye(ctx, 0.33, -0.07, 0.022, sp.glow);
  if (charging) {
    ctx.fillStyle = radial(ctx, 0, 0, 0.05, 0.6, hexA(sp.glow, 0.45), hexA(sp.glow, 0));
    circle(ctx, 0, 0, 0.6);
    ctx.fill();
  }
  if (sp.flame) {
    ctx.fillStyle = radial(ctx, 0, -0.02, 0.02, 0.44, hexA(sp.glow, 0.28 + Math.sin(t * 9) * 0.06), hexA(sp.glow, 0));
    circle(ctx, 0, -0.02, 0.44);
    ctx.fill();
  }
  ctx.restore();
}

function serpent(ctx: Ctx, sp: CreatureSpec, { t, walk, charging }: CreaturePose): void {
  shadow(ctx, 0.3, 0.07, 0.3);
  ctx.save();
  const segs = 9;
  const amp = 0.06 + 0.04 * walk;
  const pts: [number, number, number][] = [];
  for (let i = 0; i < segs; i++) {
    const k = i / (segs - 1);
    const x = -0.36 + k * 0.7;
    const y = 0.16 + Math.sin(t * 4 - k * 5) * amp * (1 - k * 0.3) - k * 0.06;
    pts.push([x, y, 0.1 * (1 - k * 0.45) + 0.02]);
  }
  for (let i = 0; i < pts.length; i++) {
    const [x, y, r] = pts[i];
    circle(ctx, x, y, r);
    ctx.fillStyle = vGrad(ctx, y - r, y + r, sp.c1, sp.c2);
    ctx.fill();
    ol(ctx, 0.035);
  }
  // Aleta dorsal.
  ctx.beginPath();
  ctx.moveTo(pts[1][0], pts[1][1] - pts[1][2]);
  for (let i = 2; i < pts.length - 1; i++) ctx.lineTo(pts[i][0], pts[i][1] - pts[i][2] - 0.06 - Math.sin(t * 6 + i) * 0.015);
  ctx.lineTo(pts[pts.length - 2][0], pts[pts.length - 2][1] - pts[pts.length - 2][2]);
  ctx.closePath();
  ctx.fillStyle = hexA(sp.glow, 0.55);
  ctx.fill();
  ol(ctx, 0.02);
  // Cabeza.
  const [hx, hy] = pts[pts.length - 1];
  ellipse(ctx, hx + 0.04, hy - 0.02, 0.1, 0.075);
  ctx.fillStyle = vGrad(ctx, hy - 0.1, hy + 0.06, sp.c1, sp.c2);
  ctx.fill();
  ol(ctx, 0.04);
  eye(ctx, hx + 0.07, hy - 0.04, 0.018, sp.glow);
  ctx.strokeStyle = '#efe6cf';
  ctx.lineWidth = 0.014;
  ctx.beginPath();
  ctx.moveTo(hx + 0.1, hy + 0.01);
  ctx.lineTo(hx + 0.14, hy + 0.045);
  ctx.moveTo(hx + 0.06, hy + 0.025);
  ctx.lineTo(hx + 0.09, hy + 0.06);
  ctx.stroke();
  if (sp.sparks || charging) {
    ctx.fillStyle = radial(ctx, 0, 0.1, 0.05, 0.55, hexA(sp.glow, charging ? 0.45 : 0.22), hexA(sp.glow, 0));
    circle(ctx, 0, 0.1, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

function wisp(ctx: Ctx, sp: CreatureSpec, { t, walk, phase, charging }: CreaturePose): void {
  shadow(ctx, 0.17, 0.045, 0.22, 0.36);
  const bob = Math.sin(t * 2.4 + phase * 0.1) * 0.035 - Math.abs(Math.sin(phase)) * 0.02 * walk;
  ctx.save();
  ctx.translate(0, bob - 0.04);
  ctx.fillStyle = radial(ctx, 0, 0, 0.04, 0.55, hexA(sp.glow, charging ? 0.55 : 0.3), hexA(sp.glow, 0));
  circle(ctx, 0, 0, 0.55);
  ctx.fill();
  // Cuerpo: gota con cola ondulante.
  ctx.beginPath();
  ctx.moveTo(0, -0.26);
  ctx.bezierCurveTo(0.24, -0.22, 0.26, 0.08, 0.14, 0.2 + Math.sin(t * 5) * 0.02);
  ctx.quadraticCurveTo(0.06, 0.34 + Math.sin(t * 6) * 0.03, 0, 0.3);
  ctx.quadraticCurveTo(-0.06, 0.38 + Math.sin(t * 6 + 2) * 0.03, -0.14, 0.2);
  ctx.bezierCurveTo(-0.26, 0.08, -0.24, -0.22, 0, -0.26);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, -0.06, -0.12, 0.02, 0.34, hexA(sp.c1, 0.92), hexA(sp.c2, 0.85));
  ctx.fill();
  ol(ctx, 0.04);
  if (sp.cyclops) {
    eye(ctx, 0.0, -0.06, 0.05, sp.glow);
  } else {
    eye(ctx, -0.07, -0.06, 0.026, sp.glow);
    eye(ctx, 0.08, -0.06, 0.026, sp.glow);
  }
  if (sp.cracks) {
    ctx.strokeStyle = hexA(sp.glow, 0.85);
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(-0.1, 0.08);
    ctx.lineTo(0.0, 0.14);
    ctx.lineTo(0.1, 0.06);
    ctx.stroke();
  }
  if (sp.sparks) {
    ctx.strokeStyle = hexA(sp.glow, 0.9);
    ctx.lineWidth = 0.015;
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3);
      ctx.lineTo(Math.cos(a + 0.4) * 0.36, Math.sin(a + 0.4) * 0.36);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function golem(ctx: Ctx, sp: CreatureSpec, { t, walk, phase, charging }: CreaturePose): void {
  shadow(ctx, 0.34, 0.09, 0.4);
  const bob = Math.sin(t * 2) * 0.01 - Math.abs(Math.sin(phase)) * 0.03 * walk;
  ctx.save();
  ctx.translate(0, bob);
  // Piernas.
  for (const [x, ph] of [[-0.14, 0], [0.14, Math.PI]] as const) {
    const dy = Math.sin(phase + ph) * 0.04 * walk;
    roundRectPath(ctx, x - 0.09, 0.12 + dy, 0.18, 0.22, 0.04);
    ctx.fillStyle = sp.c2;
    ctx.fill();
    ol(ctx, 0.045);
  }
  // Brazos grandes.
  for (const sx of [-1, 1]) {
    const sway = Math.sin(t * 1.8 + sx) * 0.02 + sx * Math.sin(phase) * 0.04 * walk;
    roundRectPath(ctx, sx * 0.3 - 0.075, -0.08 + sway, 0.15, 0.36, 0.05);
    ctx.fillStyle = vGrad(ctx, -0.08, 0.28, sp.c1, sp.c2);
    ctx.fill();
    ol(ctx, 0.05);
  }
  // Torso.
  ctx.beginPath();
  ctx.moveTo(-0.24, -0.08);
  ctx.lineTo(-0.2, 0.2);
  ctx.lineTo(0.2, 0.2);
  ctx.lineTo(0.24, -0.08);
  ctx.lineTo(0.12, -0.2);
  ctx.lineTo(-0.12, -0.2);
  ctx.closePath();
  ctx.fillStyle = vGrad(ctx, -0.2, 0.2, sp.c1, sp.c2);
  ctx.fill();
  ol(ctx, 0.055);
  if (sp.cracks) {
    ctx.strokeStyle = hexA(sp.glow, 0.5 + Math.sin(t * 3) * 0.2);
    ctx.lineWidth = 0.028;
    ctx.beginPath();
    ctx.moveTo(-0.14, -0.14);
    ctx.lineTo(-0.04, -0.02);
    ctx.lineTo(-0.1, 0.1);
    ctx.moveTo(0.1, -0.12);
    ctx.lineTo(0.02, 0.02);
    ctx.lineTo(0.12, 0.14);
    ctx.stroke();
  }
  // Cabeza.
  roundRectPath(ctx, -0.1, -0.34, 0.2, 0.16, 0.05);
  ctx.fillStyle = vGrad(ctx, -0.34, -0.18, sp.c1, sp.c2);
  ctx.fill();
  ol(ctx, 0.045);
  if (sp.horns) {
    ctx.fillStyle = sp.c2;
    for (const dx of [-0.08, 0.08]) {
      ctx.beginPath();
      ctx.moveTo(dx - 0.03, -0.33);
      ctx.lineTo(dx, -0.46);
      ctx.lineTo(dx + 0.03, -0.33);
      ctx.closePath();
      ctx.fill();
      ol(ctx, 0.025);
    }
  }
  if (sp.cyclops) eye(ctx, 0, -0.26, 0.035, sp.glow);
  else for (const ex of [-0.04, 0.05]) eye(ctx, ex, -0.26, 0.02, sp.glow);
  if (charging || sp.flame) {
    ctx.fillStyle = radial(ctx, 0, 0, 0.05, 0.6, hexA(sp.glow, charging ? 0.45 : 0.2), hexA(sp.glow, 0));
    circle(ctx, 0, 0, 0.6);
    ctx.fill();
  }
  ctx.restore();
}

function bird(ctx: Ctx, sp: CreatureSpec, { t, walk, charging }: CreaturePose): void {
  shadow(ctx, 0.2, 0.05, 0.22, 0.36);
  const flap = Math.sin(t * (7 + walk * 4));
  ctx.save();
  ctx.translate(0, -0.04 + Math.sin(t * 2.4) * 0.025);
  // Alas.
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 0.06, -0.02);
    ctx.quadraticCurveTo(sx * 0.3, -0.26 - flap * 0.12, sx * 0.44, -0.04 - flap * 0.2);
    ctx.quadraticCurveTo(sx * 0.3, 0.02, sx * 0.08, 0.08);
    ctx.closePath();
    ctx.fillStyle = sp.c1;
    ctx.globalAlpha *= 0.95;
    ctx.fill();
    ol(ctx, 0.035);
    ctx.strokeStyle = hexA(sp.glow, 0.5);
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    ctx.moveTo(sx * 0.1, 0.0);
    ctx.quadraticCurveTo(sx * 0.28, -0.1 - flap * 0.08, sx * 0.4, -0.04 - flap * 0.16);
    ctx.stroke();
  }
  // Cuerpo.
  ellipse(ctx, 0, 0.06, 0.13, 0.19);
  ctx.fillStyle = vGrad(ctx, -0.12, 0.26, sp.c1, sp.c2);
  ctx.fill();
  ol(ctx, 0.045);
  // Cabeza y pico.
  circle(ctx, 0.02, -0.14, 0.085);
  ctx.fillStyle = sp.c1;
  ctx.fill();
  ol(ctx, 0.04);
  ctx.beginPath();
  ctx.moveTo(0.09, -0.16);
  ctx.lineTo(0.2, -0.12);
  ctx.lineTo(0.09, -0.1);
  ctx.closePath();
  ctx.fillStyle = '#e8c87a';
  ctx.fill();
  ol(ctx, 0.025);
  eye(ctx, 0.04, -0.16, 0.016, sp.glow);
  // Cola.
  ctx.beginPath();
  ctx.moveTo(-0.04, 0.22);
  ctx.lineTo(-0.1, 0.4);
  ctx.lineTo(0.0, 0.34);
  ctx.lineTo(0.08, 0.4);
  ctx.lineTo(0.05, 0.22);
  ctx.closePath();
  ctx.fillStyle = sp.c2;
  ctx.fill();
  ol(ctx, 0.025);
  if (charging) {
    ctx.fillStyle = radial(ctx, 0, 0, 0.05, 0.55, hexA(sp.glow, 0.4), hexA(sp.glow, 0));
    circle(ctx, 0, 0, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

function jelly(ctx: Ctx, sp: CreatureSpec, { t, charging }: CreaturePose): void {
  shadow(ctx, 0.2, 0.05, 0.2, 0.36);
  ctx.save();
  ctx.translate(0, -0.06 + Math.sin(t * 2) * 0.035);
  ctx.fillStyle = radial(ctx, 0, 0, 0.04, 0.5, hexA(sp.glow, charging ? 0.5 : 0.22), hexA(sp.glow, 0));
  circle(ctx, 0, 0, 0.5);
  ctx.fill();
  // Tentáculos.
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = -0.16 + i * 0.08;
    ctx.beginPath();
    ctx.moveTo(x, 0.08);
    ctx.bezierCurveTo(x + Math.sin(t * 3 + i) * 0.06, 0.2, x - Math.sin(t * 3 + i) * 0.06, 0.3, x + Math.sin(t * 3 + i * 2) * 0.05, 0.42);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.05;
    ctx.stroke();
    ctx.strokeStyle = hexA(sp.c1, 0.9);
    ctx.lineWidth = 0.028;
    ctx.stroke();
  }
  // Campana.
  ctx.beginPath();
  ctx.moveTo(-0.26, 0.1);
  ctx.bezierCurveTo(-0.28, -0.24, 0.28, -0.24, 0.26, 0.1);
  ctx.quadraticCurveTo(0.14, 0.04, 0.0, 0.1);
  ctx.quadraticCurveTo(-0.14, 0.04, -0.26, 0.1);
  ctx.closePath();
  ctx.fillStyle = radial(ctx, -0.06, -0.12, 0.02, 0.34, hexA(sp.c1, 0.95), hexA(sp.c2, 0.9));
  ctx.fill();
  ol(ctx, 0.045);
  if (sp.cyclops) {
    eye(ctx, 0, -0.04, 0.06, sp.glow);
  } else {
    eye(ctx, -0.08, -0.03, 0.024, sp.glow);
    eye(ctx, 0.08, -0.03, 0.024, sp.glow);
  }
  ctx.restore();
}

/** Los monstruos de la campaña: paleta y arquetipo de cada uno. */
export const CREATURES: Record<string, CreatureSpec> = {
  salamandra_de_brasa: { body: 'quad', c1: '#d6683a', c2: '#5a1c0c', glow: '#ffb347', flame: true, spikes: true },
  salamandra_llameante: { body: 'quad', c1: '#ff8a3d', c2: '#7a2a10', glow: '#ffe08a', flame: true, scale: 0.8 },
  polilla_de_humo: { body: 'bird', c1: '#8a8294', c2: '#3a3442', glow: '#ffcf8a' },
  golem_de_veta: { body: 'golem', c1: '#8a8ea0', c2: '#3c3f4e', glow: '#ffd84a', cracks: true, scale: 1.12 },
  lagarto_de_chispa: { body: 'quad', c1: '#6a7ac0', c2: '#242a5a', glow: '#ffe46a', spikes: true, cracks: true },
  anguila_negra: { body: 'serpent', c1: '#3a5a66', c2: '#0e1c22', glow: '#4fe0d0', sparks: true },
  anguila_de_sombra: { body: 'serpent', c1: '#2a3a52', c2: '#080e18', glow: '#7ab0ff', scale: 0.85 },
  medusa_de_tinta: { body: 'jelly', c1: '#4a5a8a', c2: '#14183a', glow: '#8fb8ff' },
  estrella_caida: { body: 'golem', c1: '#8a7ad0', c2: '#2a1c5a', glow: '#fff2b8', cracks: true, cyclops: true, flame: true, scale: 1.15 },
  lente_viviente: { body: 'jelly', c1: '#8a9ad0', c2: '#2a2f5a', glow: '#e0e8ff', cyclops: true },
  sabueso_del_vacio: { body: 'quad', c1: '#5a5a6e', c2: '#14141e', glow: '#c79cff', spikes: true, horns: true },
  espectro_de_campana: { body: 'wisp', c1: '#cfd4e8', c2: '#5a5f7a', glow: '#bfc8ff', sparks: true },
  lobo_de_escarcha: { body: 'quad', c1: '#dfeaf4', c2: '#6f8aa4', glow: '#8fd0ff', spikes: true },
  ave_de_hielo: { body: 'bird', c1: '#cfe6f6', c2: '#5a7a9a', glow: '#8fd0ff' },
  eco_mayor: { body: 'wisp', c1: '#e0d4a8', c2: '#6a5a2c', glow: '#ffd36a', cracks: true, scale: 1.18 },
  eco_hondo: { body: 'wisp', c1: '#b8a8d8', c2: '#3a2a58', glow: '#c79cff', scale: 0.9 },
  eco_del_badajo: { body: 'wisp', c1: '#e8d89a', c2: '#6a4a1c', glow: '#ffd36a', cyclops: true, scale: 1.05 },
  centella_astral: { body: 'wisp', c1: '#fff2b8', c2: '#8a6ad0', glow: '#fff2b8', sparks: true, cyclops: true, scale: 0.75 },
  eco_de_vacio: { body: 'wisp', c1: '#3a3a4a', c2: '#0a0a12', glow: '#c79cff', cyclops: true, scale: 0.85 },
  // Los siete Ecos Primordiales (Hito 8.4): jefes grandes, cada uno con su dominio.
  primordial_mohoron: { body: 'quad', c1: '#7aa05a', c2: '#2a3c1c', glow: '#d6ff8a', spikes: true, scale: 1.55 },
  primordial_alua: { body: 'bird', c1: '#cfe8d8', c2: '#4a7a6a', glow: '#bfffe8', scale: 1.6 },
  primordial_cenicorno: { body: 'quad', c1: '#e0693a', c2: '#4a1408', glow: '#ffd36a', flame: true, horns: true, spikes: true, scale: 1.6 },
  primordial_tronante: { body: 'quad', c1: '#7a8ad8', c2: '#1c2260', glow: '#fff06a', sparks: true, cracks: true, horns: true, scale: 1.6 },
  primordial_marejal: { body: 'serpent', c1: '#2e5a6a', c2: '#07161c', glow: '#4fe0d0', sparks: true, scale: 1.65 },
  primordial_lumbrel: { body: 'jelly', c1: '#c0c8ff', c2: '#3a3a8a', glow: '#fff2b8', cyclops: true, scale: 1.55 },
  gran_eco: { body: 'golem', c1: '#efe6c8', c2: '#2a2438', glow: '#fff2b0', cracks: true, horns: true, sparks: true, scale: 2.1 },
  primordial_sordal: { body: 'golem', c1: '#4a4a56', c2: '#0e0e16', glow: '#e8e2d0', cracks: true, cyclops: true, horns: true, scale: 1.7 },
};

/** Tamaño relativo de una criatura (1 si no lleva escala propia). */
export const creatureScale = (kind: string): number | undefined => CREATURES[kind]?.scale;

export function drawCreature(ctx: Ctx, kind: string, pose: CreaturePose, scaleMul = 1): boolean {
  const sp = CREATURES[kind];
  if (!sp) return false;
  const k = (sp.scale ?? 1) * scaleMul;
  ctx.save();
  if (sp.alpha !== undefined) ctx.globalAlpha *= sp.alpha;
  ctx.translate(0, 0.34 * (1 - k));
  ctx.scale(k, k);
  switch (sp.body) {
    case 'quad':
      quad(ctx, sp, pose);
      break;
    case 'serpent':
      serpent(ctx, sp, pose);
      break;
    case 'wisp':
      wisp(ctx, sp, pose);
      break;
    case 'golem':
      golem(ctx, sp, pose);
      break;
    case 'bird':
      bird(ctx, sp, pose);
      break;
    case 'jelly':
      jelly(ctx, sp, pose);
      break;
  }
  ctx.restore();
  return true;
}

// ---------- Objetos de escudo de los jefes ----------

type ObjectKind = 'brasero' | 'pararrayos' | 'lente' | 'campana' | 'carambano' | 'badajo' | 'tocon';

const OBJECTS: Record<string, { kind: ObjectKind; c1: string; c2: string; glow: string }> = {
  brasero_sellado: { kind: 'brasero', c1: '#6a5a50', c2: '#2a1c18', glow: '#ff8a3d' },
  pararrayos_sellado: { kind: 'pararrayos', c1: '#b0b6c8', c2: '#4a5068', glow: '#ffe46a' },
  lente_astral: { kind: 'lente', c1: '#cfd4ff', c2: '#4a4a9a', glow: '#c79cff' },
  campana_muda: { kind: 'campana', c1: '#c9c4b0', c2: '#6a675a', glow: '#e8e2d0' },
  carambano_eterno: { kind: 'carambano', c1: '#e6f6ff', c2: '#6f9ac0', glow: '#8fd0ff' },
  badajo_roto: { kind: 'badajo', c1: '#f0d27a', c2: '#7a5a1c', glow: '#ffd36a' },
  tocon_de_musgo: { kind: 'tocon', c1: '#8a6a44', c2: '#3a2814', glow: '#a8e070' },
};

export function drawBossObject(ctx: Ctx, kind: string, { t, walk, phase }: CreaturePose): boolean {
  const o = OBJECTS[kind];
  if (!o) return false;
  shadow(ctx, 0.16, 0.045, 0.24, 0.36);
  const bob = Math.sin(t * 2.4 + phase * 0.1) * 0.03 - Math.abs(Math.sin(phase)) * 0.02 * walk;
  ctx.save();
  ctx.translate(0, bob - 0.04);
  ctx.fillStyle = radial(ctx, 0, 0, 0.04, 0.45, hexA(o.glow, 0.3 + Math.sin(t * 4) * 0.06), hexA(o.glow, 0));
  circle(ctx, 0, 0, 0.45);
  ctx.fill();
  switch (o.kind) {
    case 'brasero': {
      roundRectPath(ctx, -0.04, 0.06, 0.08, 0.26, 0.02);
      ctx.fillStyle = o.c2;
      ctx.fill();
      ol(ctx, 0.04);
      ctx.beginPath();
      ctx.moveTo(-0.2, -0.06);
      ctx.quadraticCurveTo(0, 0.2, 0.2, -0.06);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, -0.06, 0.14, o.c1, o.c2);
      ctx.fill();
      ol(ctx, 0.045);
      const fl = Math.sin(t * 10) * 0.03;
      ctx.beginPath();
      ctx.moveTo(-0.12, -0.06);
      ctx.quadraticCurveTo(-0.14 + fl, -0.24, fl, -0.4);
      ctx.quadraticCurveTo(0.15 - fl, -0.22, 0.12, -0.06);
      ctx.closePath();
      ctx.fillStyle = o.glow;
      ctx.fill();
      ol(ctx, 0.03);
      ctx.beginPath();
      ctx.moveTo(-0.05, -0.06);
      ctx.quadraticCurveTo(-0.05, -0.16, fl * 0.5, -0.24);
      ctx.quadraticCurveTo(0.07, -0.14, 0.05, -0.06);
      ctx.closePath();
      ctx.fillStyle = '#ffe9a8';
      ctx.fill();
      break;
    }
    case 'pararrayos': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.moveTo(0, 0.3);
      ctx.lineTo(0, -0.36);
      ctx.stroke();
      ctx.strokeStyle = vGrad(ctx, -0.36, 0.3, o.c1, o.c2);
      ctx.lineWidth = 0.04;
      ctx.stroke();
      for (const y of [-0.2, 0.0, 0.18]) {
        ctx.beginPath();
        ctx.moveTo(-0.1, y + 0.06);
        ctx.lineTo(0, y - 0.04);
        ctx.lineTo(0.1, y + 0.06);
        ctx.strokeStyle = o.c1;
        ctx.lineWidth = 0.03;
        ctx.stroke();
      }
      ctx.strokeStyle = hexA(o.glow, 0.9);
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(0, -0.36);
      ctx.lineTo(0.08, -0.28 + Math.sin(t * 20) * 0.02);
      ctx.lineTo(-0.04, -0.2);
      ctx.lineTo(0.06, -0.12);
      ctx.stroke();
      break;
    }
    case 'lente': {
      circle(ctx, 0, 0, 0.22);
      ctx.fillStyle = radial(ctx, -0.06, -0.06, 0.02, 0.26, hexA(o.c1, 0.55), hexA(o.c2, 0.75));
      ctx.fill();
      ol(ctx, 0.05);
      ctx.strokeStyle = hexA(o.glow, 0.9);
      ctx.lineWidth = 0.02;
      circle(ctx, 0, 0, 0.14);
      ctx.stroke();
      eye(ctx, 0, 0, 0.04, o.glow);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.arc(0, 0, 0.18, 3.5, 4.4);
      ctx.stroke();
      break;
    }
    case 'campana': {
      const sw = Math.sin(t * 1.4) * 0.03;
      ctx.save();
      ctx.rotate(sw);
      ctx.beginPath();
      ctx.moveTo(-0.05, -0.2);
      ctx.quadraticCurveTo(-0.09, -0.34, 0, -0.34);
      ctx.quadraticCurveTo(0.09, -0.34, 0.05, -0.2);
      ctx.quadraticCurveTo(0.22, -0.14, 0.24, 0.14);
      ctx.lineTo(-0.24, 0.14);
      ctx.quadraticCurveTo(-0.22, -0.14, -0.05, -0.2);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, -0.34, 0.14, o.c1, o.c2);
      ctx.fill();
      ol(ctx, 0.05);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(-0.16, -0.04);
      ctx.lineTo(0.16, -0.04);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'carambano': {
      ctx.beginPath();
      ctx.moveTo(-0.14, -0.3);
      ctx.lineTo(0.14, -0.3);
      ctx.lineTo(0.06, 0.1);
      ctx.lineTo(0, 0.36);
      ctx.lineTo(-0.06, 0.1);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, -0.3, 0.36, hexA(o.c1, 0.95), hexA(o.c2, 0.85));
      ctx.fill();
      ol(ctx, 0.045);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(-0.07, -0.24);
      ctx.lineTo(-0.03, 0.06);
      ctx.stroke();
      break;
    }
    case 'tocon': {
      roundRectPath(ctx, -0.17, -0.02, 0.34, 0.36, 0.06);
      ctx.fillStyle = vGrad(ctx, -0.02, 0.34, o.c1, o.c2);
      ctx.fill();
      ol(ctx, 0.045);
      ellipse(ctx, 0, -0.02, 0.17, 0.07);
      ctx.fillStyle = '#c9a070';
      ctx.fill();
      ol(ctx, 0.035);
      ctx.strokeStyle = 'rgba(70,44,20,0.7)';
      ctx.lineWidth = 0.012;
      for (const r of [0.05, 0.1]) {
        ellipse(ctx, 0, -0.02, r, r * 0.4);
        ctx.stroke();
      }
      // Musgo luminoso.
      ctx.fillStyle = hexA(o.glow, 0.85);
      ellipse(ctx, -0.1, 0.0, 0.07, 0.035);
      ctx.fill();
      ellipse(ctx, 0.11, 0.1, 0.05, 0.04);
      ctx.fill();
      ellipse(ctx, -0.04, 0.22, 0.06, 0.03);
      ctx.fill();
      break;
    }
    case 'badajo': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.moveTo(0, -0.36);
      ctx.lineTo(0, -0.14);
      ctx.stroke();
      circle(ctx, 0, 0.04, 0.17);
      ctx.fillStyle = radial(ctx, -0.05, -0.04, 0.02, 0.22, o.c1, o.c2);
      ctx.fill();
      ol(ctx, 0.05);
      ctx.strokeStyle = hexA(o.glow, 0.9);
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.moveTo(-0.08, -0.08);
      ctx.lineTo(0.0, 0.0);
      ctx.lineTo(-0.04, 0.1);
      ctx.lineTo(0.06, 0.16);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
  return true;
}
