import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { CHARACTERS, CHARACTER_ORDER, hasPassive, kitAt, startingStats, teachableFor } from '../content/characters';
import { ENEMIES } from '../content/enemies';
import { HEROES, HERO_IDS } from '../content/heroes';
import { getTechnique } from '../content/techniques';
import { effectiveDefense, xpToNext } from '../core/combat';
import { applyCommand } from '../core/engine';
import { createGame } from '../core/newGame';
import type { Affinity, Enemy, GameState } from '../core/types';
import { createEnemy } from '../dungeon/spawn';
import { attack, makeGame, neutralizeHero, wait } from './helpers';

const AFFS: Affinity[] = ['piedra', 'marea', 'ascua', 'rayo', 'vendaval'];

/** Partida de sala con el personaje REAL (con sus ajustes y su pasiva). */
function withHero(rows: string[], hero: Affinity, tweak?: (s: GameState) => void): GameState {
  const s = createGame({ seed: 1, room: rows, affinity: hero });
  s.floorEnemies = 99;
  tweak?.(s);
  return s;
}
const foe = (id: string, x: number, y: number, extra: Partial<Enemy> = {}): Enemy => ({ ...createEnemy(ENEMIES.larva_de_piedra, id, { x, y }, 1), alert: 12, lastSeen: null, ...extra });

describe('el reparto de personajes', () => {
  it('hay dieciséis, todos con héroe, rol, pasiva y un kit de exactamente 3 técnicas que existen', () => {
    expect([...CHARACTER_ORDER].sort()).toEqual([...HERO_IDS].sort());
    expect(CHARACTER_ORDER).toHaveLength(16);
    for (const a of HERO_IDS) {
      const c = CHARACTERS[a];
      expect(HEROES[a].name.length).toBeGreaterThan(0);
      expect(c.role.length).toBeGreaterThan(0);
      expect(c.passive.description.length).toBeGreaterThan(10);
      expect(c.kit).toHaveLength(BALANCE.techniqueSlots);
      expect(c.kit.map((k) => k.level)).toEqual([...c.kit.map((k) => k.level)].sort((x, y) => x - y));
      expect(c.kit[0].level).toBe(1);
      for (const k of c.kit) expect(getTechnique(k.techniqueId), `${a}:${k.techniqueId}`).toBeDefined();
    }
  });

  it('los dieciséis roles y pasivas son distintos', () => {
    expect(new Set(HERO_IDS.map((a) => CHARACTERS[a].role)).size).toBe(16);
    expect(new Set(HERO_IDS.map((a) => CHARACTERS[a].passive.id)).size).toBe(16);
  });

  it('el máximo de técnicas equipadas es 3', () => {
    expect(BALANCE.techniqueSlots).toBe(3);
  });
});

describe('arranque con cada personaje', () => {
  it('empieza con las estadísticas del personaje y solo la primera técnica del kit', () => {
    for (const a of AFFS) {
      const s = createGame({ seed: 3, affinity: a });
      const st = startingStats(a);
      expect(s.player.affinity).toBe(a);
      expect(s.player.maxHp).toBe(st.maxHp);
      expect(s.player.hp).toBe(st.maxHp);
      expect(s.player.maxKiro).toBe(st.maxKiro);
      expect(s.player.power).toBe(st.power);
      expect(s.player.defense).toBe(st.defense);
      expect(s.player.strength).toBe(st.strength);
      expect(s.player.passive).toBe(CHARACTERS[a].passive.id);
      expect(s.player.techniques).toEqual([CHARACTERS[a].kit[0].techniqueId]);
    }
  });

  it('el tanque tiene más vida y Fuerza que el hechicero, que tiene más kiro', () => {
    const tank = startingStats('piedra');
    const mage = startingStats('ascua');
    expect(tank.maxHp).toBeGreaterThan(mage.maxHp);
    expect(tank.strength).toBeGreaterThan(mage.strength);
    expect(mage.maxKiro).toBeGreaterThan(tank.maxKiro);
  });

  it('el tanque ya puede vestir armadura media; el resto, no', () => {
    expect(startingStats('piedra').strength).toBeGreaterThanOrEqual(4);
    expect(startingStats('rayo').strength).toBeLessThan(4);
  });

  it('aprende su 2.ª técnica al nivel 4 y la 3.ª al 8 (nunca más de 3)', () => {
    expect(kitAt('rayo', 3)).toHaveLength(1);
    expect(kitAt('rayo', 4)).toHaveLength(2);
    expect(kitAt('rayo', 7)).toHaveLength(2);
    expect(kitAt('rayo', 8)).toHaveLength(3);
    expect(kitAt('rayo', 99)).toHaveLength(3);
    const s = createGame({ seed: 5, room: ['####', '#@E#', '####'], affinity: 'rayo' });
    s.enemies[0].hp = 4;
    s.floorEnemies = 1;
    s.player.level = 3;
    s.player.xp = xpToNext(3) - 1;
    const r = applyCommand(s, attack({ x: 2, y: 1 }));
    expect(r.state.player.level).toBe(4);
    expect(r.state.player.techniques).toEqual(kitAt('rayo', 4));
    expect(r.state.player.techniques).toHaveLength(2);
  });
});

describe('lo que enseñan maestros y manuales', () => {
  it('nunca es una técnica de tu kit, ni de fusión, e incluye lo que antes salía por nivel', () => {
    for (const a of AFFS) {
      const t = teachableFor({ hero: a, affinity: a, affinity2: null });
      const kit = CHARACTERS[a].kit.map((k) => k.techniqueId);
      for (const id of kit) expect(t, `${a}:${id}`).not.toContain(id);
      for (const id of t) expect(getTechnique(id)?.fusion, id).toBeUndefined();
      expect(t.length, a).toBeGreaterThanOrEqual(4);
    }
    expect(teachableFor({ hero: 'ascua', affinity: 'ascua', affinity2: null })).toContain('aliento_ardiente');
  });
});

describe('pasivas', () => {
  it('Piel de Granito: cada golpe hace 1 menos de daño, nunca menos de 1', () => {
    const hit = (hero: Affinity): number => {
      const s = withHero(['#####', '#@..#', '#####'], hero, (g) => {
        neutralizeHero(g);
        g.player.passive = hero === 'piedra' ? 'piel_de_granito' : null;
        g.enemies.push(foe('m1', 2, 1, { power: 5 }));
      });
      const before = s.player.hp;
      const r = applyCommand(s, wait());
      return before - r.state.player.hp;
    };
    expect(hit('piedra')).toBe(hit('ascua') - 1);
  });

  it('Piel de Granito no baja un golpe de 1 a 0', () => {
    const s = withHero(['#####', '#@..#', '#####'], 'piedra', (g) => {
      g.player.defense = 99;
      g.enemies.push(foe('m1', 2, 1, { power: 1 }));
    });
    const before = s.player.hp;
    const r = applyCommand(s, wait());
    expect(before - r.state.player.hp).toBeLessThanOrEqual(1);
  });

  it('Marea Viva: regenera 1 de vida cada 4 rondas y las curas rinden un 50 % más', () => {
    const s = withHero(['######', '#@...#', '######'], 'marea', (g) => {
      g.player.hp = 5;
      g.player.kiro = 10;
      g.player.techniques = ['rocio_restaurador'];
    });
    let cur = s;
    for (let i = 0; i < 4; i++) cur = applyCommand(cur, wait()).state;
    expect(cur.player.hp).toBeGreaterThanOrEqual(6); // 1 por Marea Viva (+ la regeneración natural cada 10)
    const healed = applyCommand(s, { type: 'UseTechnique', techniqueId: 'rocio_restaurador', target: s.player.pos });
    // 8 de vida × 1,5 = 12 (la ronda acaba tras la cura)
    expect(healed.state.player.hp - 5).toBeGreaterThanOrEqual(12);
    const plain = neutralizedCopy(s);
    const healedPlain = applyCommand(plain, { type: 'UseTechnique', techniqueId: 'rocio_restaurador', target: plain.player.pos });
    expect(healedPlain.state.player.hp - 5).toBeLessThan(12);
  });

  it('Brasa Callada: las técnicas de daño hacen +2', () => {
    const run = (passive: boolean): number => {
      const s = withHero(['#######', '#@.E..#', '#######'], 'ascua', (g) => {
        g.enemies.push(foe('m1', 3, 1, { hp: 40, maxHp: 40, power: 0, aggroRange: 0 }));
        g.player.techniques = ['brasa_circular'];
        if (!passive) g.player.passive = null;
      });
      const r = applyCommand(s, { type: 'UseTechnique', techniqueId: 'brasa_circular', target: { x: 3, y: 1 } });
      return 40 - (r.state.enemies.find((e) => e.id === 'm1')?.hp ?? 0);
    };
    expect(run(true)).toBeGreaterThanOrEqual(run(false) + 2);
  });

  it('Relámpago Blanco: el golpe furtivo hace ×3 en vez de ×2', () => {
    const run = (hero: Affinity): number => {
      const s = withHero(['#####', '#@..#', '#####'], hero, (g) => {
        neutralizeHero(g);
        g.player.passive = hero === 'rayo' ? 'relampago_blanco' : null;
        g.enemies.push(foe('m1', 2, 1, { hp: 99, maxHp: 99, alert: 0, power: 0, aggroRange: 0 }));
      });
      const r = applyCommand(s, attack({ x: 2, y: 1 }));
      return 99 - (r.state.enemies.find((e) => e.id === 'm1')?.hp ?? 0);
    };
    const normal = run('ascua');
    const assassin = run('rayo');
    expect(assassin).toBeGreaterThan(normal);
    expect(assassin / normal).toBeCloseTo(1.5, 0);
  });

  it('Mil Sombras: los clones duran un 50 % más y golpean más fuerte', () => {
    const cast = (passive: boolean) => {
      const s = withHero(['#######', '#@....#', '#######'], 'vendaval', (g) => {
        g.player.kiro = 10;
        g.player.techniques = ['clon_de_sombra'];
        if (!passive) g.player.passive = null;
      });
      return applyCommand(s, { type: 'UseTechnique', techniqueId: 'clon_de_sombra', target: { x: 3, y: 1 } }).state.allies[0];
    };
    const base = cast(false);
    const boosted = cast(true);
    expect(boosted.power).toBe(base.power + 1);
    expect(boosted.turns).toBeGreaterThan(base.turns);
  });

  it('sin personaje (pruebas) no hay pasivas', () => {
    const s = makeGame(['###', '#@#', '###']);
    expect(s.player.passive).toBeNull();
    expect(hasPassive(s.player, 'brasa_callada')).toBe(false);
  });
});

describe('estadísticas con el personaje', () => {
  it('la defensa efectiva refleja el ajuste del personaje', () => {
    const tank = createGame({ seed: 1, room: ['###', '#@#', '###'], affinity: 'piedra' });
    const mage = createGame({ seed: 1, room: ['###', '#@#', '###'], affinity: 'ascua' });
    expect(effectiveDefense(tank.player)).toBeGreaterThan(effectiveDefense(mage.player));
  });
});

function neutralizedCopy(s: GameState): GameState {
  const c = structuredClone(s);
  c.player.passive = null;
  return c;
}
