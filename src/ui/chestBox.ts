import { REASON_TEXT, validateCommand } from '../core/engine';
import { isGear } from '../content/companions';
import type { Command, GameState, Npc } from '../core/types';
import { h, img, itemRow } from './gearRows';

interface Stack {
  id: string;
  count: number;
  worn?: boolean;
}

/** Todo lo que lleva el jugador que se puede guardar (equipo, joyas y objetos), con el equipo puesto marcado. */
function carried(s: GameState): Stack[] {
  const p = s.player;
  const worn = new Set(Object.values(p.equipment).filter((x): x is string => !!x));
  const out: Stack[] = [];
  for (const id of [...p.weapons, ...p.armors, ...p.trinkets]) out.push({ id, count: 1, worn: worn.has(id) });
  for (const [id, n] of Object.entries(p.inventory)) if (n > 0) out.push({ id, count: n });
  return out;
}

function stored(s: GameState): Stack[] {
  const c = s.world?.chest;
  if (!c) return [];
  return [...c.weapons, ...c.armors, ...c.trinkets].map((id) => ({ id, count: 1 })).concat(Object.entries(c.items).filter(([, n]) => n > 0).map(([id, count]) => ({ id, count })));
}

/** El baúl de la aldea: guarda equipo y objetos entre expediciones (y le da cosas al compañero sin cargarlas encima). */
export class ChestBox {
  private readonly root: HTMLElement;
  private npcId: string | null = null;
  private state: GameState | null = null;
  onCommand: (cmd: Command) => void = () => undefined;

  constructor() {
    const root = document.getElementById('chest');
    if (!root) throw new Error('Falta el elemento #chest en index.html');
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
    if (key === 'escape' || key === 'x' || key === 'enter') this.close();
    return true;
  }

  private npc(): Npc | undefined {
    return this.state?.npcs.find((n) => n.id === this.npcId);
  }

  private render(): void {
    const s = this.state;
    const npc = this.npc();
    if (!s || !npc) {
      this.close();
      return;
    }
    const id = npc.id;
    const panel = h('div', 'choice-panel chest-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, 'Baúl de la aldea'), h('span', 'muted', 'Lo que guardes aquí sigue ahí cuando vuelvas, aunque caigas en una zona.'));
    const close = h('button', 'close', '✕');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    head.append(img('cofre', 48), t, close);
    panel.append(head);

    const mine = h('div', 'mate-section');
    mine.append(h('h4', undefined, 'Lo que llevas'));
    const myStacks = carried(s);
    if (myStacks.length === 0) mine.append(h('i', 'muted', 'No llevas nada que guardar.'));
    for (const st of myStacks) {
      const put = (count: number): Command => ({ type: 'ChestPut', npcId: id, itemId: st.id, count });
      const why = validateCommand(s, put(1));
      mine.append(
        itemRow(s, st.id, {
          count: st.count,
          note: st.worn ? 'Lo llevas puesto: al guardarlo te lo quitas' : undefined,
          dim: !!why,
          buttons: [
            { label: 'Guardar', disabled: !!why, title: why ? REASON_TEXT[why] : undefined, onClick: () => this.onCommand(put(1)) },
            ...(st.count > 1 && !isGear(st.id) ? [{ label: 'Guardar todo', disabled: !!why, onClick: () => this.onCommand(put(st.count)) }] : []),
          ],
        }),
      );
    }
    const inside = h('div', 'mate-section');
    inside.append(h('h4', undefined, 'En el baúl'));
    const kept = stored(s);
    if (kept.length === 0) inside.append(h('i', 'muted', 'Está vacío.'));
    for (const st of kept) {
      const take = (count: number): Command => ({ type: 'ChestTake', npcId: id, itemId: st.id, count });
      inside.append(
        itemRow(s, st.id, {
          count: st.count,
          buttons: [
            { label: 'Sacar', onClick: () => this.onCommand(take(1)) },
            ...(st.count > 1 && !isGear(st.id) ? [{ label: 'Sacar todo', onClick: () => this.onCommand(take(st.count)) }] : []),
          ],
        }),
      );
    }
    panel.append(inside, mine, h('div', 'menu-foot', 'Esc o X: cerrar · No gasta turnos · Tu compañero puede recibir cosas del baúl desde su ventana (tecla K)'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }
}
