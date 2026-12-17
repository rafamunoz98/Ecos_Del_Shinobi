import { CHARACTER_ORDER, STARTING_ROSTER } from '../content/characters';
import type { HeroId } from '../core/types';

/** Último shinobi elegido (se marca en la pantalla de selección). Todo en try/catch: el almacenamiento puede no existir. */
const KEY = 'ecos_del_shinobi.hero.v1';
/** Personajes desbloqueados para siempre: los dos de partida y los que se han reclutado en cualquier expedición. */
const UNLOCKED_KEY = 'ecos_del_shinobi.unlocked.v1';

export function loadHero(): HeroId | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return CHARACTER_ORDER.find((a) => a === raw) ?? null;
  } catch {
    return null;
  }
}

export function saveHero(hero: HeroId): void {
  try {
    globalThis.localStorage?.setItem(KEY, hero);
  } catch {
    /* sin almacenamiento: la próxima vez no se recordará */
  }
}

/** Los personajes que se pueden elegir al empezar, en el orden de la pantalla de selección. */
export function loadUnlocked(): HeroId[] {
  let saved: string[] = [];
  try {
    const raw = globalThis.localStorage?.getItem(UNLOCKED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) saved = parsed.filter((v): v is string => typeof v === 'string');
  } catch {
    saved = [];
  }
  return CHARACTER_ORDER.filter((id) => STARTING_ROSTER.includes(id) || saved.includes(id));
}

/** Recuerda (para todas las expediciones futuras) que se ha reclutado a este personaje. Devuelve true si es nuevo. */
export function unlockHeroForever(hero: HeroId): boolean {
  const have = loadUnlocked();
  if (have.includes(hero)) return false;
  try {
    globalThis.localStorage?.setItem(UNLOCKED_KEY, JSON.stringify([...have, hero]));
  } catch {
    /* sin almacenamiento: se desbloquea solo esta sesión */
  }
  return true;
}
