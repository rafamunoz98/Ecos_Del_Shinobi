import { AFFINITY_NAMES } from '../content/affinities';
import { CHARACTERS, CHARACTER_ORDER, startingStats } from '../content/characters';
import { BALANCE } from '../content/balance';
import { HEROES } from '../content/heroes';
import { getTechnique, techniqueIconId } from '../content/techniques';
import type { Affinity } from '../core/types';
import { drawNinja } from '../presentation/art/actors';
import type { SaveSummary } from '../presentation/saveStore';
import { iconDataUrl } from '../presentation/art/icons';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/**
 * Pantalla previa a la expedición: se elige UN shinobi (rol, pasiva y kit propios). No se puede cerrar sin elegir.
 * Teclas 1-5 o clic/toque en la tarjeta.
 */
export class CharacterSelect {
  private readonly root: HTMLElement;
  private open_ = false;
  private onPick: (hero: Affinity) => void = () => undefined;
  private last: Affinity | null = null;
  private resume: { summary: SaveSummary; onResume: () => void } | null = null;

  constructor() {
    const root = document.getElementById('select');
    if (!root) throw new Error('Falta el elemento #select en index.html');
    this.root = root;
  }

  get isOpen(): boolean {
    return this.open_;
  }

  /** Muestra la selección; `last` marca al personaje de la expedición anterior. */
  open(last: Affinity | null, onPick: (hero: Affinity) => void, resume: { summary: SaveSummary; onResume: () => void } | null = null): void {
    this.open_ = true;
    this.last = last;
    this.onPick = onPick;
    this.resume = resume;
    this.render();
  }

  close(): void {
    this.open_ = false;
    this.root.hidden = true;
    this.root.replaceChildren();
  }

  onKey(key: string): boolean {
    if (!this.open_) return false;
    if ((key === 'c' || key === 'enter') && this.resume) {
      this.resumeGame();
      return true;
    }
    const n = Number(key.startsWith('np') ? key.slice(2) : key);
    if (Number.isInteger(n) && n >= 1 && n <= CHARACTER_ORDER.length) this.pick(CHARACTER_ORDER[n - 1]);
    return true;
  }

  private resumeGame(): void {
    const r = this.resume;
    this.close();
    r?.onResume();
  }

  private pick(hero: Affinity): void {
    this.close();
    this.onPick(hero);
  }

  private render(): void {
    const panel = h('div', 'select-panel');
    const head = h('div', 'select-head');
    head.append(h('h2', undefined, 'Elige a tu shinobi'), h('p', 'muted', `Cada uno juega distinto y lleva ${BALANCE.techniqueSlots} técnicas propias. Solo empiezas con uno.`));
    const grid = h('div', 'select-grid');
    let resumeBox: HTMLElement | null = null;
    if (this.resume) {
      const { summary: sm } = this.resume;
      resumeBox = h('button', 'resume-box');
      (resumeBox as HTMLButtonElement).type = 'button';
      const txt = h('span', 'txt');
      txt.append(
        h('b', undefined, 'Continuar tu partida'),
        h('i', undefined, `${sm.hero} · nivel ${sm.level} · ${sm.where} · ${sm.cleared} ${sm.cleared === 1 ? 'zona completada' : 'zonas completadas'}${sm.defeats > 0 ? ` · ${sm.defeats} ${sm.defeats === 1 ? 'derrota' : 'derrotas'}` : ''}`),
      );
      resumeBox.append(h('kbd', undefined, 'C'), txt);
      resumeBox.addEventListener('click', () => this.resumeGame());
    }
    CHARACTER_ORDER.forEach((id, i) => {
      const hero = HEROES[id];
      const ch = CHARACTERS[id];
      const st = startingStats(id);
      const card = h('button', `hero-card${this.last === id ? ' last' : ''}`);
      card.type = 'button';

      const cv = document.createElement('canvas');
      cv.width = cv.height = 150;
      const c = cv.getContext('2d');
      if (c) {
        c.fillStyle = 'rgba(255,255,255,0.05)';
        c.beginPath();
        c.ellipse(75, 130, 48, 11, 0, 0, Math.PI * 2);
        c.fill();
        c.translate(75, 76);
        c.scale(118, 118);
        drawNinja(c, { t: 0.3, walk: 0, phase: 0, dir: 'down', hero });
      }
      const top = h('div', 'hc-top');
      const who = h('div', 'hc-who');
      who.append(h('kbd', undefined, String(i + 1)), h('b', undefined, hero.name), h('span', 'epithet', hero.epithet));
      const role = h('span', 'hc-role');
      const aff = h('img', 'ico');
      aff.src = iconDataUrl(id, 24);
      aff.alt = '';
      role.append(aff, `${ch.role} · ${AFFINITY_NAMES[id]}`);
      top.append(cv, who, role);

      const stats = h('div', 'hc-stats');
      const stat = (label: string, v: number): HTMLElement => {
        const e = h('span', 'hc-stat');
        e.append(h('i', undefined, label), h('b', undefined, String(v)));
        return e;
      };
      stats.append(stat('Vida', st.maxHp), stat('Kiro', st.maxKiro), stat('Poder', st.power), stat('Defensa', st.defense), stat('Fuerza', st.strength));

      const play = h('p', 'hc-play', ch.playstyle);
      const passive = h('div', 'hc-passive');
      passive.append(h('b', undefined, `Pasiva · ${ch.passive.name}`), h('span', undefined, ch.passive.description));

      const kit = h('div', 'hc-kit');
      for (const k of ch.kit) {
        const def = getTechnique(k.techniqueId);
        const row = h('div', 'hc-tech');
        const ico = h('img', 'ico');
        ico.src = iconDataUrl(techniqueIconId(def, id), 28);
        ico.alt = '';
        row.append(ico, h('b', undefined, def?.name ?? k.techniqueId), h('span', 'muted', k.level <= 1 ? 'desde el inicio' : `nivel ${k.level}`));
        kit.append(row);
      }
      card.append(top, stats, play, passive, kit);
      if (this.last === id) card.append(h('span', 'hc-last', 'Tu último shinobi'));
      card.addEventListener('click', () => this.pick(id));
      grid.append(card);
    });
    if (resumeBox) panel.append(head, resumeBox, h('p', 'muted resume-note', 'O empieza de cero con otro shinobi: sustituirá la partida guardada en cuanto llegues a un checkpoint.'), grid);
    else panel.append(head, grid);
    panel.append(h('div', 'menu-foot', this.resume ? 'C: continuar · 1-5 o clic: empezar de cero con ese shinobi' : '1-5 o clic: elegir a tu shinobi'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }
}
