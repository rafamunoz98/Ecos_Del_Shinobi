import { getArcana } from '../content/arcana';
import { getEquipment } from '../content/items';
import { iconIdFor, itemName } from '../content/names';
import { getTrinket } from '../content/trinkets';
import { getWeapon } from '../content/weapons';
import { heroFor } from '../content/heroes';
import type { GameState, HeroId, PendingPick } from '../core/types';
import { iconDataUrl } from '../presentation/art/icons';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/** Tipo de objeto en una palabra, para que se distingan las opciones. */
function kindLabel(id: string): string {
  if (getWeapon(id)) return 'Arma';
  if (getEquipment(id)) return 'Vestimenta';
  if (getTrinket(id)) return 'Joya';
  const a = getArcana(id);
  if (a) return id.startsWith('pocion:') ? 'Poción desconocida' : 'Pergamino desconocido';
  return 'Objeto';
}

/**
 * Decisión pendiente con varias opciones (hoy, el Pergamino de Revelación: a qué objeto se aplica). No se puede cerrar sin
 * elegir: el motor rechaza cualquier otra orden mientras `state.pick` exista. Teclas 1-9 o clic.
 */
export class PickBox {
  private readonly root: HTMLElement;
  private pick: PendingPick | null = null;
  private state: GameState | null = null;
  onChoose: (choice: string) => void = () => undefined;

  constructor() {
    const root = document.getElementById('pick');
    if (!root) throw new Error('Falta el elemento #pick en index.html');
    this.root = root;
  }

  get isOpen(): boolean {
    return this.pick !== null;
  }

  /** Abre o cierra la ventana según el estado (hay una decisión pendiente o no). */
  sync(state: GameState): void {
    const p = state.pick;
    if (!p) {
      if (this.isOpen) this.close();
      return;
    }
    const key = (x: PendingPick): string => `${x.kind}:${x.kind === 'recruit' ? x.hero : ''}:${x.options.join('|')}`;
    if (!this.pick || key(this.pick) !== key(p)) {
      this.pick = p;
      this.state = state;
      this.render();
    }
  }

  close(): void {
    this.pick = null;
    this.state = null;
    this.root.hidden = true;
    this.root.replaceChildren();
  }

  onKey(key: string): boolean {
    if (!this.pick) return false;
    const n = Number(key.startsWith('np') ? key.slice(2) : key);
    if (Number.isInteger(n) && n >= 1 && n <= this.pick.options.length) this.choose(this.pick.options[n - 1]);
    return true;
  }

  private choose(id: string): void {
    this.close();
    this.onChoose(id);
  }

  /** Un shinobi recién reclutado quiere acompañarte y ya llevas compañero. */
  private renderRecruit(hero: HeroId, s: GameState): void {
    const mate = s.companion ? heroFor(s.companion.hero) : null;
    const next = heroFor(hero);
    const panel = h('div', 'choice-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, `${next.name} quiere unirse a ti`), h('span', 'muted', `${next.epithet}. Solo puedes llevar a un compañero.`));
    head.append(t);
    panel.append(head);
    const list = h('div', 'choice-list');
    const opts: [string, string, string][] = [
      ['replace', mate ? `Que venga ${next.name} y se vaya ${mate.name}` : `Que venga ${next.name}`, mate ? `${mate.name} vuelve a la aldea y deja todo lo que llevaba en el baúl.` : ''],
      ['wait', mate ? `Seguir con ${mate.name}` : 'Que espere en la posada', `${next.name} te esperará en la posada de Hotaru: podrás elegirlo allí cuando quieras.`],
    ];
    opts.forEach(([id, label, note], i) => {
      const b = h('button', 'choice-opt');
      b.type = 'button';
      b.append(h('kbd', undefined, String(i + 1)));
      const txt = h('span', 'txt');
      txt.append(h('b', undefined, label), h('i', undefined, note));
      b.append(txt);
      b.addEventListener('click', () => this.choose(id));
      list.append(b);
    });
    panel.append(list, h('div', 'menu-foot', '1-2 o clic'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }

  private render(): void {
    const pick = this.pick;
    const s = this.state;
    if (!pick || !s) return;
    if (pick.kind === 'recruit') {
      this.renderRecruit(pick.hero, s);
      return;
    }
    const panel = h('div', 'choice-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, 'Pergamino de Revelación'), h('span', 'muted', 'Elige qué objeto quieres identificar. El resto seguirá oculto.'));
    head.append(t);
    panel.append(head);
    const list = h('div', 'choice-list');
    pick.options.forEach((id, i) => {
      const b = h('button', 'choice-opt');
      b.type = 'button';
      b.append(h('kbd', undefined, i < 9 ? String(i + 1) : '·'));
      const ico = h('img', 'ico');
      const tr = getTrinket(id);
      ico.src = iconDataUrl(tr ? (tr.slot === 'ring' ? 'anillo' : 'colgante') : iconIdFor(id, s), 48);
      ico.alt = '';
      b.append(ico);
      const txt = h('span', 'txt');
      txt.append(h('b', undefined, itemName(id, s)), h('i', undefined, kindLabel(id)));
      b.append(txt);
      b.addEventListener('click', () => this.choose(id));
      list.append(b);
    });
    panel.append(list, h('div', 'menu-foot', '1-9 o clic: identificar ese objeto'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }
}
