import { describe, expect, it } from 'vitest';
import { applyCommand, identifyCandidates } from '../core/engine';
import type { GameState } from '../core/types';
import { makeGame, move, wait } from './helpers';

const use = (itemId: string) => ({ type: 'UseItem', itemId }) as const;
const room = ['#########', '#@......#', '#########'];

const withScroll = (tweak?: (g: GameState) => void) =>
  makeGame(room, (g) => {
    g.player.inventory['pergamino:revelacion'] = 1;
    g.player.known.push('pergamino:revelacion');
    tweak?.(g);
  });

describe('Pergamino de Revelación: identifica UN objeto a elección', () => {
  it('con varias opciones abre una elección (anillos y colgantes incluidos) y no gasta turno hasta resolverse', () => {
    const s = withScroll((g) => {
      g.player.weapons.push('hoja_afilada~llama');
      g.player.trinkets.push('anillo_vigor');
      g.player.inventory['pocion:sanacion'] = 1;
      g.player.known = g.player.known.filter((k) => k !== 'pocion:sanacion');
    });
    const r = applyCommand(s, use('pergamino:revelacion'));
    expect(r.ok).toBe(true);
    expect(r.state.pick?.kind).toBe('identify');
    expect(r.state.pick?.options).toEqual(expect.arrayContaining(['hoja_afilada~llama', 'anillo_vigor', 'pocion:sanacion']));
    expect(r.state.player.inventory['pergamino:revelacion'] ?? 0).toBe(0); // el pergamino se consume al usarlo
    expect(r.state.player.identified).not.toContain('hoja_afilada~llama'); // todavía no se ha elegido nada
  });

  it('mientras haya elección pendiente solo se admite elegir', () => {
    const s = applyCommand(
      withScroll((g) => {
        g.player.weapons.push('hoja_afilada~llama');
        g.player.trinkets.push('anillo_vigor');
      }),
      use('pergamino:revelacion'),
    ).state;
    for (const cmd of [wait(), move(1, 0)]) {
      const r = applyCommand(s, cmd);
      expect(r.ok).toBe(false);
      expect(r.state).toBe(s);
      expect(r.reason).toBe('pick_pending');
    }
    const bad = applyCommand(s, { type: 'Pick', choice: 'objeto_que_no_existe' });
    expect(bad.ok).toBe(false);
    expect(bad.reason).toBe('not_offered');
  });

  it('elegir identifica solo ese objeto y no gasta turno; el resto sigue oculto', () => {
    const s = applyCommand(
      withScroll((g) => {
        g.player.weapons.push('hoja_afilada~llama');
        g.player.armors.push('chaleco_acolchado~espinas');
        g.player.trinkets.push('anillo_vigor');
      }),
      use('pergamino:revelacion'),
    ).state;
    const turn = s.turn;
    const r = applyCommand(s, { type: 'Pick', choice: 'anillo_vigor' });
    expect(r.ok).toBe(true);
    expect(r.state.pick).toBeNull();
    expect(r.state.turn).toBe(turn);
    expect(r.state.player.identified).toContain('anillo_vigor');
    expect(r.state.player.identified).not.toContain('hoja_afilada~llama');
    expect(r.state.player.identified).not.toContain('chaleco_acolchado~espinas');
    expect(r.events.some((e) => e.type === 'GearIdentified' && e.itemId === 'anillo_vigor')).toBe(true);
  });

  it('puedes elegir una poción desconocida y solo esa se reconoce', () => {
    const s = applyCommand(
      withScroll((g) => {
        g.player.inventory['pocion:sanacion'] = 2;
        g.player.inventory['pocion:veneno'] = 1;
        g.player.known = g.player.known.filter((k) => k !== 'pocion:sanacion' && k !== 'pocion:veneno');
      }),
      use('pergamino:revelacion'),
    ).state;
    const r = applyCommand(s, { type: 'Pick', choice: 'pocion:veneno' });
    expect(r.state.player.known).toContain('pocion:veneno');
    expect(r.state.player.known).not.toContain('pocion:sanacion');
    expect(r.events.some((e) => e.type === 'ArcanaIdentified' && e.itemId === 'pocion:veneno')).toBe(true);
  });

  it('con una única opción se aplica sin preguntar; sin opciones no pasa nada (y se consume)', () => {
    const one = applyCommand(withScroll((g) => g.player.weapons.push('hoja_afilada~llama')), use('pergamino:revelacion'));
    expect(one.state.pick).toBeNull();
    expect(one.state.player.identified).toContain('hoja_afilada~llama');
    const none = applyCommand(withScroll(), use('pergamino:revelacion'));
    expect(none.ok).toBe(true);
    expect(none.state.pick).toBeNull();
    expect(none.state.player.inventory['pergamino:revelacion'] ?? 0).toBe(0);
  });

  it('identifyCandidates no repite ni ofrece lo ya conocido', () => {
    const s = withScroll((g) => {
      g.player.trinkets.push('anillo_vigor');
      g.player.identified.push('anillo_vigor');
      g.player.weapons.push('hoja_afilada~llama');
    });
    expect(identifyCandidates(s.player)).toEqual(['hoja_afilada~llama']);
  });
});
