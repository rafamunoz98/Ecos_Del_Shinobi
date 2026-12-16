import { SLOT_KINDS, SLOT_KIND_NAMES, STACK_MAX, slotKindOf, type SlotKind } from '../content/bags';
import { loadOf } from '../core/inventory';
import type { Player } from '../core/types';

/** Color de cada tipo de hueco (la barra de la mochila y las etiquetas de cada objeto). */
export const SLOT_COLORS: Record<SlotKind, string> = {
  pocion: '#e0607a',
  pergamino: '#e8d49a',
  arrojadiza: '#9aa6b8',
  material: '#b88a52',
  otro: '#8a7ad8',
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/** Texto corto del estado de la mochila: «Mochila 9/16 huecos». */
export function loadText(p: Pick<Player, 'inventory' | 'bags'>): string {
  const l = loadOf(p);
  return `Mochila ${l.total}/${l.cap} huecos`;
}

/**
 * Barra de huecos: primero los de cada bolsa especial (con el borde del color de su tipo) y luego los comunes.
 * Cada hueco ocupado se rellena con el color del tipo de objeto que contiene.
 */
export function slotBar(p: Pick<Player, 'inventory' | 'bags'>): HTMLElement {
  const l = loadOf(p);
  const wrap = el('div', 'slotbar-wrap');
  const bar = el('div', 'slotbar');
  const overflow: SlotKind[] = [];
  for (const k of SLOT_KINDS) {
    for (let i = 0; i < l.bagCap[k]; i++) {
      const c = el('span', `slot bag${i < l.used[k] ? ' full' : ''}`);
      c.style.setProperty('--c', SLOT_COLORS[k]);
      c.title = `${SLOT_KIND_NAMES[k]} (hueco de bolsa)${i < l.used[k] ? ' · ocupado' : ' · libre'}`;
      bar.append(c);
    }
    for (let i = l.bagCap[k]; i < l.used[k]; i++) overflow.push(k);
  }
  const generalCells = Math.max(l.generalCap, overflow.length);
  for (let i = 0; i < generalCells; i++) {
    const k = overflow[i];
    const c = el('span', `slot${k ? ' full' : ''}`);
    if (k) c.style.setProperty('--c', SLOT_COLORS[k]);
    c.title = k ? `${SLOT_KIND_NAMES[k]} (hueco común)` : 'Hueco común libre';
    bar.append(c);
  }
  const legend = el('div', 'slot-legend');
  const used = SLOT_KINDS.filter((k) => l.used[k] > 0 || l.bagCap[k] > 0);
  for (const k of used) {
    const chip = el('span', 'slot-chip');
    chip.style.setProperty('--c', SLOT_COLORS[k]);
    chip.textContent = `${SLOT_KIND_NAMES[k]} ${l.used[k]}${l.bagCap[k] > 0 ? `/${l.bagCap[k]} en bolsa` : ''}`;
    legend.append(chip);
  }
  const full = l.generalUsed >= l.generalCap;
  const title = el('div', `slot-title${full ? ' full' : ''}`, `${loadText(p)} · comunes ${l.generalUsed}/${l.generalCap}${full ? ' · ¡llena!' : ''}`);
  wrap.append(title, bar, legend);
  return wrap;
}

/** «Ocupa 2 huecos (pila de 4)» para la ficha de un objeto. */
export function slotNote(id: string, n: number): string {
  const stack = STACK_MAX[slotKindOf(id)];
  const slots = Math.ceil(n / stack);
  return `${slots} ${slots === 1 ? 'hueco' : 'huecos'} · pila de ${stack}`;
}
