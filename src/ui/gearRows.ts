import { getPotion } from '../content/arcana';
import { getMod, weaponFx } from '../content/enchants';
import { getEquipment } from '../content/items';
import { iconIdFor, isIdentified, itemName } from '../content/names';
import { getTrinket, trinketDescription } from '../content/trinkets';
import { getThrowable, getWeapon } from '../content/weapons';
import type { GameState } from '../core/types';
import { iconDataUrl } from '../presentation/art/icons';

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

export function img(id: string, px: number): HTMLImageElement {
  const i = h('img', 'ico');
  i.src = iconDataUrl(id, px);
  i.alt = '';
  return i;
}

/** Descripción corta de cualquier objeto que se puede llevar (equipo, joyas, pociones y arrojadizas). */
/** Icono de un objeto en las listas: las joyas usan el de su hueco (anillo o colgante). */
export function iconOf(state: GameState, id: string): string {
  const t = getTrinket(id);
  return t ? (t.slot === 'ring' ? 'anillo' : 'colgante') : iconIdFor(id, state);
}

export function describeItem(id: string, state?: GameState): string {
  // Lo que aún no está identificado no delata su efecto ni su maldición.
  if (state && !isIdentified(id, state)) return 'Aún no sabes qué esconde: se descubre llevándolo puesto (o bebiéndola).';
  const w = getWeapon(id);
  if (w) return `${w.description}${weaponFx(id) ? ` ${weaponFx(id)?.mod.description}` : ''}`;
  const e = getEquipment(id);
  if (e) return `${e.armorClass ? `Armadura ${e.armorClass}` : 'Vestimenta'}: +${e.bonus} de defensa. ${getMod(id)?.description ?? ''}`.trim();
  if (getTrinket(id)) return trinketDescription(id);
  const t = getThrowable(id);
  if (t) return t.description;
  return getPotion(id)?.description ?? '';
}

export interface RowButton {
  label: string;
  title?: string;
  disabled?: boolean;
  onClick: () => void;
}

/** Una fila: icono, nombre (con cantidad), descripción y botones a la derecha. */
export function itemRow(state: GameState, id: string, opts: { count?: number; note?: string; buttons: RowButton[]; dim?: boolean }): HTMLElement {
  const row = h('div', `forge-row${opts.dim ? ' sold' : ''}`);
  row.append(img(iconOf(state, id), 40));
  const txt = h('div', 'txt');
  const name = h('b', undefined, `${itemName(id, state)}${opts.count && opts.count > 1 ? ` ×${opts.count}` : ''}`);
  txt.append(name, h('i', undefined, describeItem(id, state)));
  if (opts.note) txt.append(h('i', 'note', opts.note));
  row.append(txt);
  const pay = h('div', 'pay');
  for (const b of opts.buttons) {
    const btn = h('button', 'use', b.label);
    btn.type = 'button';
    btn.disabled = !!b.disabled;
    if (b.title) btn.title = b.title;
    btn.addEventListener('click', b.onClick);
    pay.append(btn);
  }
  row.append(pay);
  return row;
}
