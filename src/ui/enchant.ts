import { itemName, iconIdFor } from '../content/names';
import { getMaterial } from '../content/crafting';
import { CRYSTAL_RECIPES, ENCHANTER_NAME, IMBUES, IMBUE_BATCH, IMBUE_COINS, enchantBlocker, enchantCost, modOfCrystal } from '../content/enchanting';
import { MODS, getMod, weaponFx } from '../content/enchants';
import { WEAPON_KIND_NAMES } from '../content/describe';
import { THROWABLES, getWeapon } from '../content/weapons';
import type { GameState, Npc } from '../core/types';
import { iconDataUrl } from '../presentation/art/icons';
import { slotBar } from './slots';
import { workshopView } from '../core/engine';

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

type Tab = 'cristales' | 'encantar' | 'imbuir';

/** Taller de Kohaku, la tallista de la aldea: talla cristales, encanta armas e imbuye arrojadizas. */
export class EnchantBox {
  private readonly root: HTMLElement;
  private npcId: string | null = null;
  private state: GameState | null = null;
  private tab: Tab = 'cristales';
  /** Cristal elegido para encantar (en la pestaña «Encantar»). */
  private pick: string | null = null;
  onCraft: (npcId: string, crystalId: string) => void = () => undefined;
  onEnchant: (npcId: string, weaponId: string, crystalId: string) => void = () => undefined;
  onImbue: (npcId: string, resultId: string) => void = () => undefined;

  constructor() {
    const root = document.getElementById('enchant');
    if (!root) throw new Error('Falta el elemento #enchant en index.html');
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

  onKey(key: string): boolean {
    if (!this.isOpen) return false;
    if (key === 'escape' || key === 'x' || key === 'enter') {
      this.close();
      return true;
    }
    if (key === 'tab') {
      const order: Tab[] = ['cristales', 'encantar', 'imbuir'];
      this.tab = order[(order.indexOf(this.tab) + 1) % order.length];
      this.render();
    }
    return true;
  }

  private render(): void {
    const s = this.state;
    const npc: Npc | undefined = s?.npcs.find((n) => n.id === this.npcId);
    if (!s || !npc) return;
    const p = s.player;
    const panel = h('div', 'choice-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, ENCHANTER_NAME), h('span', 'muted', 'Talla cristales con los materiales de las zonas, encanta tus armas e imbuye arrojadizas. Cuenta también lo que guardas en el baúl.'));
    const close = h('button', 'close', '✕');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    head.append(img('encantadora_aldea', 48), t, close);
    panel.append(head);

    const wallet = h('div', 'forge-wallet');
    const chip = h('span', 'chip');
    chip.append(img('moneda', 28), `${p.coins} monedas`);
    wallet.append(chip);
    panel.append(wallet);

    const tabs = h('div', 'shop-tabs');
    for (const [id, label] of [['cristales', 'Tallar cristales'], ['encantar', 'Encantar un arma'], ['imbuir', 'Imbuir arrojadizas']] as [Tab, string][]) {
      const b = h('button', `tab${this.tab === id ? ' on' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => {
        this.tab = id;
        this.render();
      });
      tabs.append(b);
    }
    panel.append(tabs);
    panel.append(this.tab === 'cristales' ? this.crystals(s, npc.id) : this.tab === 'encantar' ? this.enchant(s, npc.id) : this.imbue(s, npc.id));
    panel.append(h('div', 'menu-foot', 'Tab: cambiar de pestaña · Esc o X: cerrar · Los materiales caen de los enemigos de cada zona'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }

  private crystals(s: GameState, npcId: string): HTMLElement {
    const p = workshopView(s);
    const list = h('div', 'choice-list');
    for (const r of CRYSTAL_RECIPES) {
      const row = h('div', 'forge-row');
      row.append(img(r.crystal, 48));
      const txt = h('div', 'txt');
      const needs = Object.entries(r.needs).map(([id, n]) => `${getMaterial(id)?.name ?? id} ${p.inventory[id] ?? 0}/${n}`);
      txt.append(h('b', undefined, `${getMaterial(r.crystal)?.name ?? r.crystal}${(p.inventory[r.crystal] ?? 0) > 0 ? ` (llevas ${p.inventory[r.crystal]})` : ''}`), h('i', undefined, getMaterial(r.crystal)?.description ?? ''), h('span', 'bag-lvl', `${needs.join(' · ')} · ${r.coins} monedas`));
      row.append(txt);
      const pay = h('div', 'pay');
      const ok = Object.entries(r.needs).every(([id, n]) => (p.inventory[id] ?? 0) >= n) && p.coins >= r.coins;
      const b = h('button', 'use', 'Tallar');
      b.type = 'button';
      b.disabled = !ok;
      b.addEventListener('click', () => this.onCraft(npcId, r.crystal));
      pay.append(b);
      row.append(pay);
      list.append(row);
    }
    return list;
  }

  private enchant(s: GameState, npcId: string): HTMLElement {
    const p = workshopView(s);
    const wrap = h('div', 'choice-list');
    wrap.append(slotBar(p));
    const owned = CRYSTAL_RECIPES.filter((r) => (p.inventory[r.crystal] ?? 0) > 0);
    if (owned.length === 0) {
      wrap.append(h('div', 'muted', 'No llevas ningún cristal. Tállalos en la primera pestaña con materiales de las zonas.'));
      return wrap;
    }
    if (!this.pick || !owned.some((r) => r.crystal === this.pick)) this.pick = owned[0].crystal;
    const sel = h('div', 'shop-tabs');
    for (const r of owned) {
      const b = h('button', `tab${this.pick === r.crystal ? ' on' : ''}`, `${getMaterial(r.crystal)?.name ?? r.crystal} ×${p.inventory[r.crystal]}`);
      b.type = 'button';
      b.addEventListener('click', () => {
        this.pick = r.crystal;
        this.render();
      });
      sel.append(b);
    }
    wrap.append(sel);
    const mod = MODS[modOfCrystal(this.pick) ?? ''];
    if (mod) wrap.append(h('div', 'muted', `Efecto: ${mod.description}`));
    for (const id of p.weapons) {
      const w = getWeapon(id);
      if (!w) continue;
      const row = h('div', 'forge-row');
      row.append(img(iconIdFor(id, s), 48));
      const txt = h('div', 'txt');
      const fx = weaponFx(id);
      const blocker = enchantBlocker(id);
      txt.append(h('b', undefined, `${itemName(id, s)}${p.equipment.weapon === id ? ' (equipada)' : ''}`), h('i', undefined, `${WEAPON_KIND_NAMES[w.kind]} · ${fx ? (fx.native ? 'Efecto propio: ' : 'Encantada: ') + fx.mod.description : 'Sin efecto'}`));
      row.append(txt);
      const pay = h('div', 'pay');
      const cost = enchantCost(id);
      const already = getMod(id)?.id === modOfCrystal(this.pick);
      const b = h('button', 'use');
      b.type = 'button';
      b.append(blocker ? (blocker === 'cursed' ? 'Maldita' : 'Legendaria') : already ? 'Ya la lleva' : `Encantar · ${cost}`);
      b.disabled = Boolean(blocker) || already || p.coins < cost;
      const crystal = this.pick;
      b.addEventListener('click', () => this.onEnchant(npcId, id, crystal));
      pay.append(b);
      row.append(pay);
      wrap.append(row);
    }
    wrap.append(h('div', 'muted', 'Encantar sustituye el efecto que traía el arma. Las armas legendarias ya llevan el suyo; una maldita debe purificarse antes.'));
    return wrap;
  }

  private imbue(s: GameState, npcId: string): HTMLElement {
    const p = workshopView(s);
    const list = h('div', 'choice-list');
    list.append(slotBar(p));
    for (const r of IMBUES) {
      const row = h('div', 'forge-row');
      row.append(img(r.result, 48));
      const txt = h('div', 'txt');
      const have = p.inventory[r.from] ?? 0;
      const gem = p.inventory[r.crystal] ?? 0;
      txt.append(
        h('b', undefined, `${THROWABLES[r.result]?.name ?? r.result} (hasta ×${IMBUE_BATCH})`),
        h('i', undefined, THROWABLES[r.result]?.description ?? ''),
        h('span', 'bag-lvl', `${THROWABLES[r.from]?.name ?? r.from} ${have} · ${getMaterial(r.crystal)?.name ?? r.crystal} ${gem} · ${IMBUE_COINS} monedas`),
      );
      row.append(txt);
      const pay = h('div', 'pay');
      const b = h('button', 'use', 'Imbuir');
      b.type = 'button';
      b.disabled = have < 1 || gem < 1 || p.coins < IMBUE_COINS;
      b.addEventListener('click', () => this.onImbue(npcId, r.result));
      pay.append(b);
      row.append(pay);
      list.append(row);
    }
    return list;
  }
}
