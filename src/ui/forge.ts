import { BALANCE } from '../content/balance';
import { WEAPON_KIND_NAMES } from '../content/describe';
import { getEquipment } from '../content/items';
import { forgeBonus, getWeapon } from '../content/weapons';
import { isCursedGear } from '../content/enchants';
import { gearLabel, iconIdFor } from '../content/names';
import { RECIPES, getMaterial, recipeBase, tierOfFloor, type RecipeDef } from '../content/crafting';
import { getZone } from '../content/world';
import { upgradeQuote, validateCommand, workshopView } from '../core/engine';
import type { GameState } from '../core/types';
import { iconDataUrl } from '../presentation/art/icons';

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

/** Mesa de forja: mejora armas (+1 de poder por nivel) pagando con monedas o con esquirlas de campana. */
export class ForgeBox {
  private readonly root: HTMLElement;
  private npcId: string | null = null;
  private state: GameState | null = null;
  onUpgrade: (npcId: string, weaponId: string, pay: 'coins' | 'shards') => void = () => undefined;
  onPurify: (npcId: string, itemId: string) => void = () => undefined;
  onCraft: (npcId: string, recipeId: string) => void = () => undefined;
  private tab: 'mejorar' | 'fabricar' = 'mejorar';

  constructor() {
    const root = document.getElementById('forge');
    if (!root) throw new Error('Falta el elemento #forge en index.html');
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
    if (key === 'escape' || key === 'x') {
      this.close();
      return true;
    }
    if (key === 'f' && this.state?.world) {
      this.tab = this.tab === 'mejorar' ? 'fabricar' : 'mejorar';
      this.render();
      return true;
    }
    if (this.tab === 'fabricar') return true;
    const n = Number(key);
    const s = this.state;
    if (s && Number.isInteger(n) && n >= 1 && n <= s.player.weapons.length) {
      const id = s.player.weapons[n - 1];
      const q = upgradeQuote(s, id);
      // Con el teclado: monedas primero; si no alcanzan, esquirlas.
      const pay = q.canCoins ? 'coins' : q.canShards ? 'shards' : null;
      if (pay && this.npcId) this.onUpgrade(this.npcId, id, pay);
    }
    return true;
  }

  /** Recetas visibles: las de los tramos alcanzados (y el siguiente) y las de Eco cuya esencia ya tienes. */
  private craftList(s: GameState): HTMLElement {
    const p = workshopView(s);
    const w = s.world;
    const reached = Math.max(1, ...(w?.unlocked ?? []).filter((id) => !getZone(id)?.optional).map((id) => tierOfFloor(getZone(id)?.first ?? 1))) + 1;
    const visible = RECIPES.filter((r) => (r.relic ? p.relics.includes(r.relic) : r.tier <= reached));
    const list = h('div', 'choice-list');
    if (s.floor === 0) list.append(h('div', 'muted', 'Cuenta también los materiales que guardas en el baúl de la aldea.'));
    const mats = Object.entries(p.inventory).filter(([id, n]) => n > 0 && getMaterial(id));
    list.append(h('div', 'forge-sub', mats.length > 0 ? `Materiales: ${mats.map(([id, n]) => `${getMaterial(id)?.name} ×${n}`).join(' · ')}` : 'Aún no llevas materiales: los sueltan los enemigos de cada zona y sus jefes.'));
    if (visible.length === 0) list.append(h('div', 'muted', 'Sin recetas por ahora.'));
    const ownsBase = (r: RecipeDef): boolean =>
      p.weapons.some((x) => x.split('~')[0] === recipeBase(r)) || p.armors.some((x) => x.split('~')[0] === recipeBase(r)) || p.equipment.armor?.split('~')[0] === recipeBase(r);
    const row = (r: RecipeDef): HTMLElement => {
      const el = h('div', 'forge-row');
      el.append(img(iconIdFor(recipeBase(r), s), 48));
      const txt = h('div', 'txt');
      const wd = getWeapon(recipeBase(r));
      const ar = getEquipment(recipeBase(r));
      const stats = wd ? `${WEAPON_KIND_NAMES[wd.kind]} · poder +${wd.bonus} · Fuerza ${wd.req}` : ar ? `${ar.description}` : '';
      const owned = ownsBase(r);
      txt.append(h('b', undefined, `${gearLabel(r.result, 0)}${owned ? ' · ya la tienes' : ''}`), h('i', undefined, stats));
      const needs = h('i', 'forge-needs');
      needs.textContent = [...Object.entries(r.needs).map(([id, n]) => `${getMaterial(id)?.name} ${p.inventory[id] ?? 0}/${n}`), `${r.coins} monedas`, ...(r.relic ? ['esencia: ✓'] : [])].join(' · ');
      txt.append(needs);
      el.append(txt);
      const pay = h('div', 'pay');
      const b = h('button', 'use', 'Fabricar');
      b.type = 'button';
      const ok = !!this.npcId && validateCommand(s, { type: 'Craft', npcId: this.npcId, recipeId: r.id }) === null;
      b.disabled = !ok;
      b.addEventListener('click', () => this.npcId && this.onCraft(this.npcId, r.id));
      pay.append(b);
      el.append(pay);
      return el;
    };
    // Primero lo que ya se puede fabricar, luego el resto por tramo.
    const can = (r: RecipeDef): number => Number(!!this.npcId && validateCommand(s, { type: 'Craft', npcId: this.npcId, recipeId: r.id }) === null);
    const has = (r: RecipeDef): number => Number(ownsBase(r));
    const sorted = [...visible].sort((a, b) => can(b) - can(a) || has(a) - has(b) || a.tier - b.tier);
    for (const r of sorted) list.append(row(r));
    return list;
  }

  private render(): void {
    const s = this.state;
    if (!s || !this.npcId) return;
    const p = s.player;
    const panel = h('div', 'choice-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, 'Mesa de forja'), h('span', 'muted', `Cada nivel suma un ${Math.round(BALANCE.forge.pctPerLevel * 100)} % de la bonificación del arma (mínimo +${BALANCE.forge.bonusPerLevel}) · máximo nivel ${BALANCE.forge.maxLevel}`));
    const close = h('button', 'close', '✕');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    head.append(img('forja', 48), t, close);
    panel.append(head);

    // Pestañas (solo con mundo: la fabricación necesita materiales de zona).
    if (s.world) {
      const tabs = h('div', 'forge-tabs');
      for (const [id, label] of [['mejorar', 'Mejorar y purificar'], ['fabricar', 'Fabricar (F)']] as const) {
        const b = h('button', `use${this.tab === id ? ' on' : ''}`, label);
        b.type = 'button';
        b.addEventListener('click', () => {
          this.tab = id;
          this.render();
        });
        tabs.append(b);
      }
      panel.append(tabs);
    }

    const wallet = h('div', 'forge-wallet');
    const chip = (icon: string, text: string): HTMLElement => {
      const c = h('span', 'chip');
      const i = h('img');
      i.src = iconDataUrl(icon, 28);
      i.alt = '';
      c.append(i, text);
      return c;
    };
    wallet.append(chip('moneda', `${p.coins} monedas`), chip('esquirla', `${p.shards} esquirlas`));
    panel.append(wallet);

    if (this.tab === 'fabricar' && s.world) {
      panel.append(this.craftList(s));
      panel.append(h('div', 'menu-foot', 'Los enemigos de cada zona sueltan materiales y los jefes su núcleo · F: volver a mejorar · Esc o X: cerrar'));
      this.root.replaceChildren(panel);
      this.root.hidden = false;
      return;
    }

    const list = h('div', 'choice-list');
    p.weapons.forEach((id, i) => {
      const w = getWeapon(id);
      if (!w) return;
      const q = upgradeQuote(s, id);
      const row = h('div', 'forge-row');
      row.append(h('kbd', undefined, String(i + 1)), img(iconIdFor(id, s), 48));
      const txt = h('div', 'txt');
      const on = p.equipment.weapon === id;
      txt.append(
        h('b', undefined, `${gearLabel(id, q.level, s)}${on ? ' · equipada' : ''}`),
        h('i', undefined, `${WEAPON_KIND_NAMES[w.kind]} · poder +${w.bonus + forgeBonus(w.id, q.level)}${q.maxed ? ' · nivel máximo' : ` → +${w.bonus + forgeBonus(w.id, q.level + 1)}`}`),
      );
      row.append(txt);
      const pay = h('div', 'pay');
      const btn = (kind: 'coins' | 'shards', label: string, icon: string, ok: boolean): HTMLButtonElement => {
        const b = h('button', 'use');
        b.type = 'button';
        b.disabled = !ok;
        const im = h('img');
        im.src = iconDataUrl(icon, 24);
        im.alt = '';
        b.append(im, label);
        b.addEventListener('click', () => this.npcId && this.onUpgrade(this.npcId, id, kind));
        return b;
      };
      if (q.maxed) pay.append(h('span', 'muted', 'Al máximo'));
      else pay.append(btn('coins', String(q.coins), 'moneda', q.canCoins), btn('shards', String(q.shards), 'esquirla', q.canShards));
      row.append(pay);
      list.append(row);
    });
    panel.append(list);

    // Purificación: el herrero rompe el sello de una pieza maldita ya identificada.
    const cursed = [...p.weapons, ...p.armors].filter((id) => isCursedGear(id) && p.identified.includes(id));
    if (cursed.length > 0) {
      panel.append(h('div', 'forge-sub', `Piezas malditas: purificar cuesta ${BALANCE.purifyCost} monedas`));
      const clist = h('div', 'choice-list');
      for (const id of cursed) {
        const row = h('div', 'forge-row');
        row.append(img(iconIdFor(id, s), 48));
        const txt = h('div', 'txt');
        const worn = p.equipment.weapon === id || p.equipment.armor === id;
        txt.append(h('b', 'cursed', `${gearLabel(id, 0, s)}${worn ? ' · puesta' : ''}`), h('i', undefined, getEquipment(id)?.description ?? getWeapon(id)?.description ?? ''));
        row.append(txt);
        const pay = h('div', 'pay');
        const b = h('button', 'use');
        b.type = 'button';
        b.disabled = p.coins < BALANCE.purifyCost;
        const im = h('img');
        im.src = iconDataUrl('moneda', 24);
        im.alt = '';
        b.append(im, `Purificar ${BALANCE.purifyCost}`);
        b.addEventListener('click', () => this.npcId && this.onPurify(this.npcId, id));
        pay.append(b);
        row.append(pay);
        clist.append(row);
      }
      panel.append(clist);
    }
    panel.append(h('div', 'menu-foot', '1-9: mejorar esa arma (monedas primero) · Esc o X: cerrar · Las armas sin identificar (?) también se mejoran'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }
}
