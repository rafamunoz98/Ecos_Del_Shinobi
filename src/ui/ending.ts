import { ENDINGS, ENDING_ORDER, type EndingId } from '../content/endings';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/**
 * Pantalla de desenlace (Hito 8.5): tras el diálogo del epílogo, el título del final alcanzado, su frase y los finales que ya has
 * visto en esta partida. Intro, Espacio o Esc la cierran.
 */
export class EndingScreen {
  private readonly root: HTMLElement;
  private onClose: (() => void) | null = null;

  constructor() {
    const root = document.createElement('div');
    root.id = 'ending';
    root.hidden = true;
    document.body.append(root);
    this.root = root;
    root.addEventListener('click', () => this.close());
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(ending: EndingId, seen: readonly string[], onClose?: () => void): void {
    this.onClose = onClose ?? null;
    const def = ENDINGS[ending];
    const card = h('div', 'ending-card');
    card.append(h('div', 'ending-kicker', 'Ecos del Shinobi · Desenlace'), h('h1', undefined, def.title), h('p', 'ending-line', def.card));
    const list = h('div', 'ending-list');
    for (const id of ENDING_ORDER) {
      const got = seen.includes(id);
      const item = h('div', `ending-item${got ? ' got' : ''}${id === ending ? ' now' : ''}`);
      item.append(h('b', undefined, got ? ENDINGS[id].title : '???'), h('span', undefined, got ? ENDINGS[id].card : 'Un final que aún no has visto.'));
      list.append(item);
    }
    card.append(h('div', 'ending-count', `Finales vistos en esta partida: ${ENDING_ORDER.filter((id) => seen.includes(id)).length}/${ENDING_ORDER.length}`), list);
    card.append(h('div', 'dlg-hint', 'Pulsa Espacio para volver al mundo: la historia termina, pero Hotaru y las zonas siguen abiertas.'));
    this.root.replaceChildren(card);
    this.root.hidden = false;
  }

  onKey(key: string): boolean {
    if (!this.isOpen) return false;
    if (key === ' ' || key === 'enter' || key === 'escape' || key === 'e') this.close();
    return true;
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    const cb = this.onClose;
    this.onClose = null;
    cb?.();
  }

  clear(): void {
    this.root.hidden = true;
    this.onClose = null;
  }
}
