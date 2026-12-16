import { itemName, iconIdFor } from '../content/names';
import { getArcana } from '../content/arcana';
import { getEquipment } from '../content/items';
import { getTechnique } from '../content/techniques';
import { getWeapon } from '../content/weapons';
import { getMod, weaponFx } from '../content/enchants';
import type { GameState, Npc } from '../core/types';
import { iconDataUrl } from '../presentation/art/icons';
import { BAGS, BAG_ORDER, SELL_RATE, SLOT_KIND_NAMES } from '../content/bags';
import { isGear } from '../content/companions';
import { bagLevel, gearSellPrice, nextBagLevel, unitSellPrice } from '../core/inventory';
import { slotBar, slotNote } from './slots';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function img(id: string, px: number): HTMLImageElement {
  const i = h('img', 'ico');
  i.src = iconDataUrl(id, px);
  i.alt = '';
  return i;
}

/** Descripción corta de lo que se vende (las compras se entregan ya identificadas). */
export function offerDescription(itemId: string): string {
  if (itemId.startsWith('manual:')) return getTechnique(itemId.slice(7))?.description ?? 'Enseña una técnica nueva.';
  const arcana = getArcana(itemId);
  if (arcana) return arcana.description;
  const w = getWeapon(itemId);
  if (w) return `${w.description}${weaponFx(itemId) ? ` ${weaponFx(itemId)?.mod.description}` : ''}`;
  const e = getEquipment(itemId);
  if (e) return `${e.armorClass ? `Armadura ${e.armorClass}` : 'Vestimenta'}: +${e.bonus} de defensa, exige Fuerza ${e.req ?? 0}. ${getMod(itemId)?.description ?? ''}`.trim();
  return '';
}

/** Mercader que aparece tras cada jefe: vende objetos ya identificados y sin maldición. */
export class ShopBox {
  private readonly root: HTMLElement;
  private npcId: string | null = null;
  private state: GameState | null = null;
  onBuy: (npcId: string, offerId: string) => void = () => undefined;
  onSell: (npcId: string, itemId: string, count: number) => void = () => undefined;
  onBuyBag: (npcId: string, bagId: string) => void = () => undefined;
  private tab: 'comprar' | 'vender' | 'bolsas' = 'comprar';

  constructor() {
    const root = document.getElementById('shop');
    if (!root) throw new Error('Falta el elemento #shop en index.html');
    this.root = root;
    root.addEventListener('click', (ev) => {
      if (ev.target === root) this.close();
    });
  }

  get isOpen(): boolean {
    return this.npcId !== null;
  }

  open(state: GameState, npcId: string): void {
    this.npcId = npcId;
    this.state = state;
    this.tab = 'comprar';
    this.render();
  }

  close(): void {
    this.npcId = null;
    this.root.hidden = true;
  }

  refresh(state: GameState): void {
    this.state = state;
    if (this.isOpen) this.render();
  }

  private npc(): Npc | undefined {
    return this.state?.npcs.find((n) => n.id === this.npcId);
  }

  onKey(key: string): boolean {
    if (!this.isOpen) return false;
    if (key === 'escape' || key === 'x' || key === 'enter') {
      this.close();
      return true;
    }
    if (key === 'tab' || key === 'v') {
      const order: ('comprar' | 'vender' | 'bolsas')[] = this.state && this.state.floor === 0 ? ['comprar', 'vender', 'bolsas'] : ['comprar', 'vender'];
      this.tab = order[(order.indexOf(this.tab) + 1) % order.length];
      this.render();
      return true;
    }
    if (this.tab !== 'comprar') return true;
    const n = Number(key);
    const stock = this.npc()?.stock ?? [];
    if (Number.isInteger(n) && n >= 1 && n <= stock.length && this.npcId) {
      const o = stock[n - 1];
      if (!o.sold) this.onBuy(this.npcId, o.id);
    }
    return true;
  }

  private render(): void {
    const s = this.state;
    const npc = this.npc();
    if (!s || !npc) return;
    const p = s.player;
    const panel = h('div', 'choice-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, 'Mercader de la Casa del Hilo Gris'), h('span', 'muted', 'Todo lo que vende está identificado y libre de maldiciones.'));
    const close = h('button', 'close', '✕');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    head.append(img('mercader', 48), t, close);
    panel.append(head);

    const wallet = h('div', 'forge-wallet');
    const chip = h('span', 'chip');
    chip.append(img('moneda', 28), `${p.coins} monedas`);
    wallet.append(chip);
    panel.append(wallet);

    const tabs = h('div', 'shop-tabs');
    const inVillage = s.floor === 0;
    const tabDefs: ['comprar' | 'vender' | 'bolsas', string][] = [['comprar', 'Comprar'], ['vender', 'Vender'], ...(inVillage ? ([['bolsas', 'Bolsas y bandoleras']] as ['bolsas', string][]) : [])];
    for (const [id, label] of tabDefs) {
      const b = h('button', `tab${this.tab === id ? ' on' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => {
        this.tab = id;
        this.render();
      });
      tabs.append(b);
    }
    panel.append(tabs);
    if (this.tab !== 'comprar') {
      panel.append(slotBar(p));
      panel.append(this.tab === 'vender' ? this.sellList(s, npc.id) : this.bagList(s, npc.id), h('div', 'menu-foot', 'Tab o V: cambiar de pestaña · Esc o X: cerrar'));
      this.root.replaceChildren(panel);
      this.root.hidden = false;
      return;
    }

    const list = h('div', 'choice-list');
    (npc.stock ?? []).forEach((o, i) => {
      const row = h('div', `forge-row${o.sold ? ' sold' : ''}`);
      const label = (): string => {
        if (o.itemId.startsWith('manual:')) return itemName(o.itemId);
        // El mercader entrega identificado: se muestra el nombre verdadero.
        return itemName(o.itemId, { appearance: s.appearance, player: { known: [o.itemId, ...p.known], identified: [o.itemId, ...p.identified] } });
      };
      row.append(h('kbd', undefined, String(i + 1)), img(iconIdFor(o.itemId, { appearance: s.appearance, player: { known: [o.itemId, ...p.known], identified: p.identified } }), 48));
      const txt = h('div', 'txt');
      txt.append(h('b', undefined, `${label()}${o.count > 1 ? ` ×${o.count}` : ''}`), h('i', undefined, offerDescription(o.itemId)));
      row.append(txt);
      const pay = h('div', 'pay');
      if (o.sold) pay.append(h('span', 'muted', 'Vendido'));
      else {
        const b = h('button', 'use');
        b.type = 'button';
        b.disabled = p.coins < o.price;
        b.append(img('moneda', 24), String(o.price));
        b.addEventListener('click', () => this.npcId && this.onBuy(this.npcId, o.id));
        pay.append(b);
      }
      row.append(pay);
      list.append(row);
    });
    panel.append(list, h('div', 'menu-foot', '1-9: comprar ese artículo · Esc o X: cerrar · Lo que vende el mercader llega ya identificado y sin maldiciones'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }

  /** Lo que se puede vender: objetos de la mochila (por unidades) y equipo que no llevas puesto. */
  private sellList(s: GameState, npcId: string): HTMLElement {
    const p = s.player;
    const list = h('div', 'choice-list');
    const known = { appearance: s.appearance, player: { known: p.known, identified: p.identified } };
    const row = (id: string, name: string, desc: string, count: number, unit: number, gear: boolean): void => {
      const r = h('div', 'forge-row');
      r.append(img(iconIdFor(id, known), 48));
      const txt = h('div', 'txt');
      txt.append(h('b', undefined, `${name}${count > 1 ? ` ×${count}` : ''}`), h('i', undefined, desc));
      r.append(txt);
      const pay = h('div', 'pay');
      const qty = h('div', 'qty');
      const mk = (label: string, n: number): void => {
        const b = h('button', 'use');
        b.type = 'button';
        b.append(label, ' ', img('moneda', 18), String(unit * n));
        b.addEventListener('click', () => this.onSell(npcId, id, n));
        qty.append(b);
      };
      mk(gear || count === 1 ? 'Vender' : 'Vender 1', 1);
      if (!gear && count > 1) mk('Todo', count);
      pay.append(qty);
      r.append(pay);
      list.append(r);
    };
    for (const [id, n] of Object.entries(p.inventory)) {
      const unit = unitSellPrice(id);
      if (n <= 0 || unit <= 0) continue;
      row(id, itemName(id, known), `${slotNote(id, n)} · ${unit} por unidad`, n, unit, false);
    }
    const worn = Object.values(p.equipment);
    for (const id of [...p.weapons, ...p.armors, ...p.trinkets]) {
      if (worn.includes(id) || !isGear(id)) continue;
      row(id, itemName(id, known), 'Equipo que no llevas puesto', 1, gearSellPrice(id), true);
    }
    if (list.childElementCount === 0) list.append(h('div', 'muted', 'No llevas nada que el mercader quiera comprar.'));
    list.append(h('div', 'muted', `El mercader paga un ${Math.round(SELL_RATE * 100)} % de lo que vale cada cosa. No compra el equipo que llevas puesto.`));
    return list;
  }

  /** Mejoras de bolsas (solo en la aldea). */
  private bagList(s: GameState, npcId: string): HTMLElement {
    const p = s.player;
    const list = h('div', 'choice-list');
    for (const id of BAG_ORDER) {
      const def = BAGS[id];
      const lvl = bagLevel(p, id);
      const next = nextBagLevel(p, id);
      const r = h('div', 'forge-row');
      const txt = h('div', 'txt');
      const where = def.kind === 'general' ? 'huecos comunes' : `huecos solo de ${SLOT_KIND_NAMES[def.kind].toLowerCase()}`;
      txt.append(
        h('b', undefined, `${def.name}${lvl > 0 ? ' ' + 'I'.repeat(lvl) : ''}`),
        h('i', undefined, def.description),
        h('span', 'bag-lvl', `Nivel ${lvl}/${def.levels.length}${next ? ` · la siguiente mejora añade +${next.slots} ${next.slots === 1 ? where.replace('huecos', 'hueco') : where}` : ' · al máximo'}`),
      );
      r.append(txt);
      const pay = h('div', 'pay');
      if (!next) pay.append(h('span', 'muted', 'Al máximo'));
      else {
        const b = h('button', 'use');
        b.type = 'button';
        b.disabled = p.coins < next.price;
        b.append(img('moneda', 24), String(next.price));
        b.addEventListener('click', () => this.onBuyBag(npcId, id));
        pay.append(b);
      }
      r.append(pay);
      list.append(r);
    }
    return list;
  }
}
