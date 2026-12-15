import type { Affinity } from '../../core/types';
import { RECRUITS, recruitHeroOf, type RecruitMethod } from '../../content/recruits';
import { isCaptiveKind } from '../../content/story';
import { HEROES } from '../../content/heroes';
import { drawNinja } from './actors';
import { drawNpc } from './bosses';
import { type Ctx, INK } from './draw';

/** Prisionero atado: el protagonista de otra casa con cuerdas cruzadas sobre el pecho y las manos a la espalda. */
export function drawCaptive(ctx: Ctx, affinity: Affinity, t: number, freed = false): void {
  drawNinja(ctx, { t: t * 0.5, walk: 0, phase: 0, dir: 'down', hero: HEROES[affinity] });
  if (freed) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [
    [-0.2, -0.02, 0.2, 0.1],
    [-0.2, 0.1, 0.2, -0.02],
    [-0.19, 0.2, 0.19, 0.2],
  ] as const) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = '#c9a56a';
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

/** Globo sobre la cabeza de quien quiere algo de ti: tres puntos (hablar, pedir, tratar) o una exclamación roja (un duelo). */
function wantsSomething(ctx: Ctx, t: number, method: RecruitMethod): void {
  ctx.save();
  ctx.translate(0.2, -0.56 + Math.sin(t * 3) * 0.025);
  ctx.lineWidth = 0.035;
  ctx.strokeStyle = INK;
  ctx.fillStyle = method === 'duel' ? '#d6453a' : '#f6efd9';
  ctx.beginPath();
  ctx.arc(0, 0, 0.115, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = method === 'duel' ? '#fff6ec' : INK;
  if (method === 'duel') {
    ctx.fillRect(-0.016, -0.07, 0.032, 0.085);
    ctx.fillRect(-0.016, 0.04, 0.032, 0.032);
  } else {
    for (const dx of [-0.055, 0, 0.055]) {
      ctx.beginPath();
      ctx.arc(dx, 0, 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Un shinobi que espera para unirse a ti: atado si hay que liberarlo; en pie y con un globo si quiere algo. */
export function drawRecruit(ctx: Ctx, hero: Affinity, t: number): void {
  const method = RECRUITS[hero].method;
  if (method === 'rescue') {
    drawCaptive(ctx, hero, t, false);
    return;
  }
  drawNinja(ctx, { t, walk: 0, phase: 0, dir: 'down', hero: HEROES[hero] });
  wantsSomething(ctx, t, method);
}

/** Figura de un PNJ: los prisioneros y los reclutas se dibujan con el arte de los protagonistas; el resto, con el de siempre. */
export function drawNpcFigure(ctx: Ctx, kind: string, t: number, used: boolean): void {
  const hero = recruitHeroOf(kind);
  if (isCaptiveKind(kind)) drawCaptive(ctx, kind.slice('cautivo_'.length) as Affinity, t, used);
  else if (hero) drawRecruit(ctx, hero, t);
  else drawNpc(ctx, kind, t, used);
}
