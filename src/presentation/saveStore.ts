import { heroFor } from '../content/heroes';
import { VILLAGE_NAME, getZone } from '../content/world';
import { SCHEMA_VERSION } from '../core/newGame';
import type { GameState } from '../core/types';

/**
 * Guardado automático en el navegador (un solo hueco). Se escribe en cada checkpoint (llegar a la aldea, rezar en el
 * santuario, despertar tras caer). Todo en try/catch: el almacenamiento puede no existir o estar lleno.
 */
const KEY = 'ecos_del_shinobi.save.v1';

export interface SaveSummary {
  hero: string;
  level: number;
  where: string;
  defeats: number;
  cleared: number;
}

export function saveGame(state: GameState): void {
  if (!state.world) return; // el modo lineal no se guarda
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(state));
  } catch {
    /* sin almacenamiento: se juega igual, solo que sin guardar */
  }
}

/** La partida guardada, o null si no hay, está corrupta o es de otra versión del juego. */
export function loadSave(): GameState | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return null;
    const s = migrate(JSON.parse(raw) as GameState);
    if (s.schemaVersion !== SCHEMA_VERSION || !s.world || s.status !== 'playing') return null;
    return s;
  } catch {
    return null;
  }
}

/**
 * Las partidas del esquema 16 (anteriores al Hito 9.4) no distinguen entre personaje y afinidad: el personaje era su afinidad.
 * Se actualizan al vuelo para no perder la expedición en curso.
 */
function migrate(s: GameState): GameState {
  if (s.schemaVersion !== 16 || !s.player) return s;
  const p = s.player as GameState['player'] & { hero?: GameState['player']['hero'] };
  p.hero = p.hero ?? p.affinity;
  const rec = s.companion as (GameState['companion'] & { affinity?: GameState['player']['hero'] }) | null;
  if (rec && !rec.hero && rec.affinity) rec.hero = rec.affinity;
  s.schemaVersion = SCHEMA_VERSION;
  return s;
}

export function clearSave(): void {
  try {
    globalThis.localStorage?.removeItem(KEY);
  } catch {
    /* nada que borrar */
  }
}

export function summarize(state: GameState): SaveSummary {
  const w = state.world;
  const zone = w?.zone ? getZone(w.zone) : undefined;
  return {
    hero: heroFor(state.player.hero).name,
    level: state.player.level,
    where: zone ? zone.name : VILLAGE_NAME,
    defeats: w?.defeats ?? 0,
    cleared: w?.cleared.length ?? 0,
  };
}
