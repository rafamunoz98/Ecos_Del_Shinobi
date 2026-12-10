import { CHARACTER_ORDER } from '../content/characters';
import type { Affinity } from '../core/types';

/** Último shinobi elegido (se marca en la pantalla de selección). Todo en try/catch: el almacenamiento puede no existir. */
const KEY = 'ecos_del_shinobi.hero.v1';

export function loadHero(): Affinity | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    return CHARACTER_ORDER.find((a) => a === raw) ?? null;
  } catch {
    return null;
  }
}

export function saveHero(hero: Affinity): void {
  try {
    globalThis.localStorage?.setItem(KEY, hero);
  } catch {
    /* sin almacenamiento: la próxima vez no se recordará */
  }
}
