import { AFFINITY_NAMES } from '../content/affinities';
import { CHARACTERS } from '../content/characters';
import { BALANCE } from '../content/balance';
import { ENGAGES, ENGAGE_LABELS, STYLES, STYLE_LABELS, companionStatsOf, companionTechniques, mateSlotOf, type MateSlot } from '../content/companions';
import { heroFor } from '../content/heroes';
import { itemName } from '../content/names';
import { getTechnique } from '../content/techniques';
import { REASON_TEXT, validateCommand } from '../core/engine';
import type { Command, CompanionEngage, CompanionStyle, GameState } from '../core/types';
import { h, img, itemRow } from './gearRows';

const SLOT_LABELS: Record<'weapon' | 'armor' | 'ring' | 'pendant', string> = { weapon: 'Arma', armor: 'Vestimenta', ring: 'Anillo', pendant: 'Colgante' };

/** Un objeto que se le puede dar: de tu equipaje o (en la aldea) del baúl. */
interface Candidate {
  id: string;
  count: number;
  from: 'player' | 'chest';
}

/** Lo que tienes (y, en la aldea, lo que hay en el baúl) que encaja en un hueco del compañero. */
function candidatesFor(state: GameState, slot: MateSlot): Candidate[] {
  const out: Candidate[] = [];
  const consider = (id: string, count: number, from: Candidate['from']): void => {
    if (mateSlotOf(id) === slot && count > 0) out.push({ id, count, from });
  };
  const p = state.player;
  for (const id of [...p.weapons, ...p.armors, ...p.trinkets]) consider(id, 1, 'player');
  for (const [id, n] of Object.entries(p.inventory)) consider(id, n, 'player');
  const chest = state.world && state.floor === 0 ? state.world.chest : null;
  if (chest) {
    for (const id of [...chest.weapons, ...chest.armors, ...chest.trinkets]) consider(id, 1, 'chest');
    for (const [id, n] of Object.entries(chest.items)) consider(id, n, 'chest');
  }
  return out;
}

/**
 * Ventana del compañero: sus órdenes (cuándo ataca y con qué), lo que lleva puesto, sus pociones y su carcaj, y lo que
 * puedes darle de tu equipaje o del baúl. Tras elegirlo en la posada se abre sola con la pregunta «¿qué equipo le das?».
 */
export class CompanionBox {
  private readonly root: HTMLElement;
  private open_ = false;
  private state: GameState | null = null;
  private prompt: string | null = null;
  onCommand: (cmd: Command) => void = () => undefined;

  constructor() {
    const root = document.getElementById('companion');
    if (!root) throw new Error('Falta el elemento #companion en index.html');
    this.root = root;
    root.addEventListener('click', (ev) => {
      if (ev.target === root) this.close();
    });
  }

  get isOpen(): boolean {
    return this.open_;
  }

  open(state: GameState, prompt: string | null = null): void {
    if (!state.companion) return;
    this.open_ = true;
    this.state = state;
    this.prompt = prompt;
    this.render();
  }

  close(): void {
    this.open_ = false;
    this.prompt = null;
    this.root.hidden = true;
  }

  refresh(state: GameState): void {
    this.state = state;
    if (!this.open_) return;
    if (!state.companion) this.close();
    else this.render();
  }

  onKey(key: string): boolean {
    if (!this.open_) return false;
    if (key === 'escape' || key === 'k' || key === 'enter') this.close();
    return true;
  }

  private send(cmd: Command): void {
    this.onCommand(cmd);
  }

  private render(): void {
    const s = this.state;
    const rec = s?.companion;
    if (!s || !rec) return;
    const hero = heroFor(rec.affinity);
    const st = companionStatsOf(s.player.level, rec, s.player);
    const ally = s.allies.find((a) => a.companion);
    const base = s.world && s.floor === 0;

    const panel = h('div', 'choice-panel mate-panel');
    const head = h('div', 'choice-head');
    const t = h('div');
    t.append(h('b', undefined, `${hero.name} · ${hero.epithet}`), h('span', 'muted', `${CHARACTERS[rec.affinity].role} · ${AFFINITY_NAMES[rec.affinity]} · Nv ${s.player.level}`));
    const close = h('button', 'close', '✕');
    close.type = 'button';
    close.addEventListener('click', () => this.close());
    head.append(img(rec.affinity, 48), t, close);
    panel.append(head);

    if (this.prompt) panel.append(h('div', 'mate-prompt', this.prompt));

    const chips = h('div', 'forge-wallet');
    const chip = (text: string): HTMLElement => h('span', 'chip', text);
    chips.append(
      chip(`Vida ${ally ? ally.hp : rec.downed ? 0 : rec.hp}/${st.maxHp}`),
      chip(`Kiro ${rec.kiro}/${st.maxKiro}`),
      chip(`Poder ${st.power}${st.weaponPower ? ` (+${st.weaponPower} arma)` : ''}`),
      chip(`Defensa ${st.defense}`),
    );
    panel.append(chips);
    if (rec.downed) panel.append(h('div', 'mate-prompt', 'Está fuera de combate: se recupera al cambiar de sector o al rezar en la aldea.'));

    // ----- Órdenes -----
    const orders = h('div', 'mate-section');
    orders.append(h('h4', undefined, 'Órdenes'));
    const group = <T extends string>(title: string, values: readonly T[], labels: Record<T, { name: string; description: string }>, current: T, send: (v: T) => Command): HTMLElement => {
      const box = h('div', 'mate-group');
      box.append(h('span', 'mate-title', title));
      const row = h('div', 'mate-seg');
      for (const v of values) {
        const b = h('button', `use${v === current ? ' on' : ''}`, labels[v].name);
        b.type = 'button';
        b.title = labels[v].description;
        b.addEventListener('click', () => v !== current && this.send(send(v)));
        row.append(b);
      }
      box.append(row, h('i', 'muted', labels[current].description));
      return box;
    };
    orders.append(
      group<CompanionEngage>('¿Cuándo ataca?', ENGAGES, ENGAGE_LABELS, rec.orders.engage, (engage) => ({ type: 'CompanionOrder', engage })),
      group<CompanionStyle>('¿Con qué ataca?', STYLES, STYLE_LABELS, rec.orders.style, (style) => ({ type: 'CompanionOrder', style })),
    );
    const techs = companionTechniques(rec.affinity, s.player.level);
    orders.append(h('i', 'muted', techs.length > 0 ? `Técnicas que usa: ${techs.map((id) => `${getTechnique(id)?.name} (${getTechnique(id)?.kiroCost} kiro)`).join(', ')}.` : 'Aún no domina ninguna técnica que sepa usar él solo.'));
    panel.append(orders);

    // ----- Equipo -----
    const gear = h('div', 'mate-section');
    gear.append(h('h4', undefined, 'Equipo'), h('i', 'muted', base ? 'Puedes darle lo que lleves y lo que haya en el baúl. En la aldea no gasta turno.' : 'Dar o quitar equipo fuera de la aldea gasta una ronda. Solo lleva lo que ya conoces y no está maldito.'));
    for (const slot of ['weapon', 'armor', 'ring', 'pendant'] as const) {
      const current = rec.equipment[slot];
      const block = h('div', 'mate-slot');
      block.append(h('span', 'mate-title', SLOT_LABELS[slot]));
      if (current) {
        block.append(itemRow(s, current, { buttons: [{ label: 'Quitar', onClick: () => this.send({ type: 'CompanionTake', itemId: current }) }] }));
      } else block.append(h('i', 'muted', slot === 'weapon' ? 'Sin arma: pelea a puños.' : 'Nada.'));
      for (const c of candidatesFor(s, slot)) {
        if (c.id === current) continue;
        const why = validateCommand(s, { type: 'CompanionGive', itemId: c.id });
        block.append(
          itemRow(s, c.id, {
            note: c.from === 'chest' ? 'En el baúl' : undefined,
            dim: !!why,
            buttons: [{ label: current ? 'Cambiar' : 'Dar', disabled: !!why, title: why ? REASON_TEXT[why] : undefined, onClick: () => this.send({ type: 'CompanionGive', itemId: c.id }) }],
          }),
        );
        if (why) block.append(h('i', 'bad', `✗ ${REASON_TEXT[why]}`));
      }
      gear.append(block);
    }
    panel.append(gear);

    // ----- Pociones y carcaj -----
    panel.append(this.stacks(s, 'bag', 'Mochila de pociones', `Se bebe una poción de sanación al llegar a ${Math.round(BALANCE.companion.drinkBelow * 100)} % de vida, y te da una si tú bajas de ${Math.round(BALANCE.companion.giveBelow * 100)} %. Solo pociones que ya conozcas.`));
    panel.append(this.stacks(s, 'quiver', 'Carcaj', 'Lanza estas armas a distancia. Las que caen al suelo vuelven a su carcaj si las recoges tú.'));

    panel.append(h('div', 'menu-foot', 'Esc o K: cerrar · Las órdenes valen en todos los sectores hasta que las cambies'));
    this.root.replaceChildren(panel);
    this.root.hidden = false;
  }

  /** Mochila o carcaj: lo que lleva (con «Quitar») y lo que se le puede dar de este tipo. */
  private stacks(s: GameState, slot: 'bag' | 'quiver', title: string, help: string): HTMLElement {
    const rec = s.companion;
    const box = h('div', 'mate-section');
    box.append(h('h4', undefined, title), h('i', 'muted', help));
    const held = Object.entries(slot === 'bag' ? (rec?.bag ?? {}) : (rec?.quiver ?? {})).filter(([, n]) => n > 0);
    if (held.length === 0) box.append(h('i', 'muted', 'Vacío.'));
    for (const [id, n] of held) {
      box.append(
        itemRow(s, id, {
          count: n,
          buttons: [
            { label: 'Quitar 1', onClick: () => this.send({ type: 'CompanionTake', itemId: id, count: 1 }) },
            ...(n > 1 ? [{ label: 'Quitar todo', onClick: () => this.send({ type: 'CompanionTake', itemId: id, count: n }) }] : []),
          ],
        }),
      );
    }
    const avail = candidatesFor(s, slot);
    if (avail.length > 0) box.append(h('span', 'mate-title', 'Puedes darle'));
    for (const c of avail) {
      const why = validateCommand(s, { type: 'CompanionGive', itemId: c.id, count: 1 });
      box.append(
        itemRow(s, c.id, {
          count: c.count,
          note: c.from === 'chest' ? 'En el baúl' : undefined,
          dim: !!why,
          buttons: [
            { label: 'Dar 1', disabled: !!why, onClick: () => this.send({ type: 'CompanionGive', itemId: c.id, count: 1 }) },
            ...(c.count > 1 ? [{ label: c.count >= 5 ? 'Dar 5' : `Dar ${c.count}`, disabled: !!why, onClick: () => this.send({ type: 'CompanionGive', itemId: c.id, count: Math.min(5, c.count) }) }] : []),
          ],
        }),
      );
      if (why) box.append(h('i', 'bad', `✗ ${itemName(c.id, s)}: ${REASON_TEXT[why]}`));
    }
    return box;
  }
}
