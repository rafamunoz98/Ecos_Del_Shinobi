import { DIRS8, equals, terrainAt } from './grid';
import { bossAlive } from './engine';
import type { GameEvent, GameState, Vec } from './types';

/**
 * Casilla con la que interactúa la tecla de acción. Si estás SOBRE la escalera y el jefe ya no la sella, bajar tiene
 * prioridad: antes, un vendedor pegado a la salida atrapaba la tecla y nunca llegabas a descender (para hablar con él
 * basta con apartarse un paso o tocarlo directamente).
 */
export function interactTarget(s: GameState): Vec | null {
  const { player, map, chests, npcs } = s;
  if (terrainAt(map, player.pos) === 'exit' && !bossAlive(s)) return { ...player.pos };
  const candidates = [player.pos, ...DIRS8.map((d) => ({ x: player.pos.x + d.x, y: player.pos.y + d.y }))];
  return (
    candidates.find((c) => npcs.some((n) => equals(n.pos, c))) ??
    candidates.find((c) => chests.some((ch) => equals(ch.pos, c) && !ch.opened)) ??
    candidates.find((c) => terrainAt(map, c) === 'locked') ??
    candidates.find((c) => terrainAt(map, c) === 'exit') ??
    null
  );
}

/** Aviso corto cuando un golpe tuyo salió muy bien o muy mal por la afinidad del enemigo (null si no hubo nada notable). */
export function effectivenessNotice(events: readonly GameEvent[]): string | null {
  for (const e of events) {
    if (e.type !== 'DamageApplied' || e.targetId === 'player' || e.mult === undefined || e.mult === 1) continue;
    return e.mult > 1 ? '¡Muy eficaz! Ese enemigo es débil a tu ataque.' : 'Poco eficaz: ese enemigo resiste tu ataque.';
  }
  return null;
}
