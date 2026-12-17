import { ALCHEMIST_NAME, ALCHEMY_RECIPES, ALCHEMY_SHOP, BATCH_MAX, canLearn, knowsRecipe, learnLines, maxBatch, resultDescription, resultName, type AlchemyRecipe } from '../content/alchemy';
import { getMaterial } from '../content/crafting';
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

type Tab = 'preparar' | 'recetas' | 'provisiones';

const needsText = (r: AlchemyRecipe, inv: Record<string, number>): string =>
  Object.entries(r.needs)
    .map(([id, n]) => `${getMaterial(id)?.name ?? id} ${inv[id] ?? 0}/${n}`)
    .join(' · ');

/** La botica de Ginjirō, el boticario de la aldea: prepara pociones y pergaminos, enseña recetas y vende frascos, papiro y tinta. */
export class AlchemyBox {
  private readonly root: HTMLElement;
  private npcId: string | null = null;
  private state: GameState | null = null;
  private tab: Tab = 'preparar';
  onLearn: (npcId: string, recipeId: string) => void = () => undefined;
  onBrew: (npcId: string, recipeId: string, count: number) => void = () => undefined;
  onBuy: (npcId: string, itemId: string, count: number) => void = () => undefined;

  constructor() {
    const root = document.getElementById('alchemy');
    if (!root) throw new Error('Falta el elemento #alchemy en index.html');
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
    // Con recetas aprendidas se abre en «Preparar»; la primera vez, en «Recetas».
    this.tab = (state.world?.recipes?.length ?? 0) > 0 ? 'preparar' : 'recetas';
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
      const order: Tab[] = ['preparar', 'recetas', 'provisiones'];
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
    t.append(h('b', undefined, ALCHEMIST_NAME), h('span', 'muted', 'Prepara pociones y pergaminos con hierbas y motas, y te enseña recetas a cambio de encargos, ingredientes o monedas. Usa también lo que guardas en el baúl.'));
    const close = h('button', 'close', '✕');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    head.append(img('boticario_aldea', 48), t, close);
    panel.append(head);

    const wallet = h('div', 'forge-wallet');
    const chip = h('span', 'chip');
    chip.append(img('moneda', 28), `${p.coins} monedas`);
    const known = s.world?.recipes?.length ?? 0;
    const chip2 = h('span', 'chip', `Recetas: ${known}/${ALCHEMY_RECIPES.length}`);
    wallet.append(chip, chip2);
    panel.append(wallet);

    const tabs = h('div', 'shop-tabs');
    for (const [id, label] of [['preparar', 'Preparar'], ['recetas', 'Aprender recetas'], ['provisiones', 'Frascos y papel']] as [Tab, string][]) {
      const b = h('button', `tab${this.tab === id ? ' on' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => {
        this.tab = id;
        this.render();
      });
      tabs.append(b);
    }
    panel.append(tabs);
    panel.append(this.tab === 'preparar' ? this.brew(s, npc.id) : this.tab === 'recetas' ? this.learn(s, npc.id) : this.provisions(s, npc.id));
    panel.append(h('div', 'menu-foot', 'Tab: cambiar de pestaña · Esc o X: cerrar · Hierbas y motas caen de los enemigos y del suelo de las zonas'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }

  private brew(s: GameState, npcId: string): HTMLElement {
    const p = workshopView(s);
    const list = h('div', 'choice-list');
    list.append(slotBar(p));
    const mine = ALCHEMY_RECIPES.filter((r) => knowsRecipe(s.world, r.id));
    if (mine.length === 0) {
      list.append(h('div', 'muted', 'Aún no sabes preparar nada. En «Aprender recetas» Ginjirō te dice qué pide por cada una.'));
      return list;
    }
    for (const r of mine) {
      const row = h('div', 'forge-row');
      row.append(img(r.result, 48));
      const txt = h('div', 'txt');
      const have = p.inventory[r.result] ?? 0;
      txt.append(h('b', undefined, `${resultName(r)}${have > 0 ? ` (llevas ${have})` : ''}`), h('i', undefined, resultDescription(r)), h('span', 'bag-lvl', `${needsText(r, p.inventory)}${r.coins > 0 ? ` · ${r.coins} monedas` : ''}`));
      row.append(txt);
      const pay = h('div', 'pay');
      const n = maxBatch(r, p);
      const one = h('button', 'use', 'Preparar');
      one.type = 'button';
      one.disabled = n < 1;
      one.addEventListener('click', () => this.onBrew(npcId, r.id, 1));
      pay.append(one);
      if (n > 1) {
        const many = h('button', 'use', `×${n}`);
        many.type = 'button';
        many.title = `Preparar ${n} de golpe (hasta ${BATCH_MAX})`;
        many.addEventListener('click', () => this.onBrew(npcId, r.id, n));
        pay.append(many);
      }
      row.append(pay);
      list.append(row);
    }
    return list;
  }

  private learn(s: GameState, npcId: string): HTMLElement {
    const p = workshopView(s);
    const list = h('div', 'choice-list');
    list.append(h('div', 'muted', 'Cada receta se aprende una vez por expedición. Lo que Ginjirō pide se gasta (los encargos y las zonas, no).'));
    // Primero las que ya puedes aprender, luego el resto.
    const rows = [...ALCHEMY_RECIPES].sort((a, b) => Number(knowsRecipe(s.world, a.id)) - Number(knowsRecipe(s.world, b.id)) || Number(canLearn(b, p, s.world)) - Number(canLearn(a, p, s.world)));
    for (const r of rows) {
      const learned = knowsRecipe(s.world, r.id);
      const row = h('div', `forge-row${learned ? ' done' : ''}`);
      row.append(img(r.result, 48));
      const txt = h('div', 'txt');
      txt.append(h('b', undefined, resultName(r)), h('i', undefined, resultDescription(r)), h('span', 'bag-lvl', `Lleva: ${Object.entries(r.needs).map(([id, n]) => `${n} × ${getMaterial(id)?.name ?? id}`).join(', ')}`));
      if (!learned) {
        const reqs = h('div', 'reqs');
        for (const l of learnLines(r, p, s.world)) reqs.append(h('span', `req ${l.met ? 'ok' : 'no'}`, `${l.met ? '✓' : '·'} ${l.label}`));
        txt.append(reqs);
      }
      row.append(txt);
      const pay = h('div', 'pay');
      const b = h('button', 'use', learned ? 'Aprendida' : 'Aprender');
      b.type = 'button';
      b.disabled = learned || !canLearn(r, p, s.world);
      b.addEventListener('click', () => this.onLearn(npcId, r.id));
      pay.append(b);
      row.append(pay);
      list.append(row);
    }
    return list;
  }

  private provisions(s: GameState, npcId: string): HTMLElement {
    const p = workshopView(s);
    const list = h('div', 'choice-list');
    list.append(slotBar(p));
    for (const it of ALCHEMY_SHOP) {
      const m = getMaterial(it.itemId);
      const row = h('div', 'forge-row');
      row.append(img(it.itemId, 48));
      const txt = h('div', 'txt');
      txt.append(h('b', undefined, `${m?.name ?? it.itemId}${(p.inventory[it.itemId] ?? 0) > 0 ? ` (llevas ${p.inventory[it.itemId]})` : ''}`), h('i', undefined, m?.description ?? ''), h('span', 'bag-lvl', `${it.price} monedas la unidad`));
      row.append(txt);
      const pay = h('div', 'pay');
      for (const n of [1, BATCH_MAX]) {
        const b = h('button', 'use', `×${n}`);
        b.type = 'button';
        b.disabled = p.coins < it.price * n;
        b.title = `${it.price * n} monedas`;
        b.addEventListener('click', () => this.onBuy(npcId, it.itemId, n));
        pay.append(b);
      }
      row.append(pay);
      list.append(row);
    }
    list.append(h('div', 'muted', 'Las hierbas, hongos y motas no se venden: se recogen. Los enemigos de cada afinidad sueltan su mota.'));
    return list;
  }
}
