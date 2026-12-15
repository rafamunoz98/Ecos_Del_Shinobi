import { ZONES } from '../content/world';
import type { DebugAction, GameState } from '../core/types';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/**
 * Modo debug (`?debug` en la dirección): un panel con atajos para probar el juego sin jugarlo entero. Se abre y se cierra con F2
 * o tocando la etiqueta DEBUG. Una partida en modo debug no se guarda ni deja eco: no mancha la partida de verdad.
 */
export class DebugPanel {
  private readonly tag: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly godBtn: HTMLButtonElement;
  private readonly zoneSel: HTMLSelectElement;
  private readonly floorSel: HTMLSelectElement;
  private readonly worldBox: HTMLElement;
  private god = false;
  onAction: (a: DebugAction) => void = () => undefined;
  /** Acciones que no son del motor (p. ej. desbloquear todos los personajes del perfil). */
  onExtra: (id: string) => void = () => undefined;

  constructor() {
    this.tag = h('button', 'dbg-tag', 'DEBUG');
    this.tag.type = 'button';
    this.tag.title = 'Modo debug (F2)';
    this.panel = h('div', 'dbg-panel');
    this.panel.hidden = true;
    const btn = (label: string, run: () => void, title?: string): HTMLButtonElement => {
      const b = h('button', 'dbg-btn', label);
      b.type = 'button';
      if (title) b.title = title;
      b.addEventListener('click', run);
      return b;
    };
    const act = (label: string, a: DebugAction, title?: string): HTMLButtonElement => btn(label, () => this.onAction(a), title);
    const group = (title: string, ...kids: HTMLElement[]): HTMLElement => {
      const g = h('div', 'dbg-group');
      g.append(h('div', 'dbg-title', title));
      const row = h('div', 'dbg-row');
      row.append(...kids);
      g.append(row);
      return g;
    };

    this.godBtn = btn('Invulnerable: no', () => this.onAction({ kind: 'god', on: !this.god }));
    const character = group(
      'Personaje',
      act('Curar todo', { kind: 'heal' }),
      this.godBtn,
      act('+1 nivel', { kind: 'levels', amount: 1 }),
      act('+5 niveles', { kind: 'levels', amount: 5 }),
      act('+2 Fuerza', { kind: 'strength' }),
      act('+500 monedas', { kind: 'riches' }),
      act('Llaves', { kind: 'keys' }),
    );
    const gear = group(
      'Equipo y técnicas',
      act('Todo el equipo y objetos', { kind: 'giveAll' }, 'Armas, vestimentas, joyas, pociones, pergaminos y arrojadizas'),
      act('Todas las técnicas', { kind: 'allTechniques' }, 'Añade una segunda afinidad y todas sus técnicas al grimorio'),
    );

    this.zoneSel = h('select', 'dbg-sel');
    for (const z of ZONES) {
      const o = h('option', undefined, z.name);
      o.value = z.id;
      this.zoneSel.append(o);
    }
    this.floorSel = h('select', 'dbg-sel');
    this.zoneSel.addEventListener('change', () => this.fillFloors());
    this.fillFloors();
    const go = btn('Ir', () => {
      const z = ZONES.find((q) => q.id === this.zoneSel.value);
      if (z) this.onAction({ kind: 'goto', zone: z.id, floor: Number(this.floorSel.value) });
    });
    this.worldBox = group('Mundo', act('Abrir todas las zonas', { kind: 'unlockZones' }), act('Reclutar a todos', { kind: 'unlockHeroes' }), act('Ir a la aldea', { kind: 'goto', zone: null }), this.zoneSel, this.floorSel, go);

    const sector = group(
      'Sector',
      act('Revelar mapa', { kind: 'reveal' }),
      act('Quitar enemigos', { kind: 'clearEnemies' }),
      act('Matar al jefe', { kind: 'killBoss' }),
    );
    const close = btn('Cerrar (F2)', () => this.toggle(false));
    this.panel.append(h('div', 'dbg-head', 'Modo debug · la partida no se guarda'), character, gear, this.worldBox, sector, close);

    document.body.append(this.tag, this.panel);
    this.tag.addEventListener('click', () => this.toggle());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        this.toggle();
      }
    });
  }

  private fillFloors(): void {
    const z = ZONES.find((q) => q.id === this.zoneSel.value);
    this.floorSel.replaceChildren();
    if (!z) return;
    for (let f = z.first; f <= z.last; f++) {
      const o = h('option', undefined, f === z.last ? `Piso ${f - z.first + 1} · jefe` : `Piso ${f - z.first + 1}`);
      o.value = String(f);
      this.floorSel.append(o);
    }
  }

  toggle(open?: boolean): void {
    this.panel.hidden = open === undefined ? !this.panel.hidden : !open;
  }

  /** Refresca lo que depende de la partida (invulnerabilidad, si hay mundo). */
  sync(state?: GameState): void {
    if (!state) return;
    this.god = state.debug?.god ?? false;
    this.godBtn.textContent = `Invulnerable: ${this.god ? 'sí' : 'no'}`;
    this.godBtn.classList.toggle('on', this.god);
    this.worldBox.hidden = !state.world;
  }
}
