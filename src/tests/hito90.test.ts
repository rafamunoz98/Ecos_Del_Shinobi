import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { effectiveDefense, effectivePower, pctBonus } from '../core/combat';
import { applyCommand } from '../core/engine';
import { createGame } from '../core/newGame';
import { distancesFrom, EXIT_IN_WALL_CHANCE, exitNiche, generateLevel, hasSecretFloor } from '../dungeon/generator';
import { floorHints } from '../core/hints';
import type { GameState } from '../core/types';
import { isWallExit } from '../presentation/art/zonewalls';

const base = (): GameState => createGame({ seed: 4, affinity: 'rayo' });

describe('Hito 9.0: potenciadores en porcentaje', () => {
  it('pctBonus respeta el porcentaje y el mínimo', () => {
    expect(pctBonus(4, { pct: 0.3, min: 2 })).toBe(2); // el mínimo manda en los primeros niveles
    expect(pctBonus(10, { pct: 0.3, min: 2 })).toBe(3);
    expect(pctBonus(100, { pct: 0.3, min: 2 })).toBe(30); // a niveles altos, el porcentaje
    expect(pctBonus(-5, { pct: 0.3, min: 2 })).toBe(2);
  });

  it('Potenciado y Protegido escalan con el poder y la defensa', () => {
    const lo = base();
    const hi = base();
    hi.player.power = 80;
    hi.player.defense = 60;
    for (const g of [lo, hi]) g.player.statuses.push({ id: 'potenciado', turns: 5 }, { id: 'protegido', turns: 5 });
    const loP = effectivePower(base().player);
    const hiP = effectivePower({ ...hi.player, statuses: [] });
    expect(effectivePower(lo.player) - loP).toBe(pctBonus(loP, BALANCE.potentiated));
    expect(effectivePower(hi.player) - hiP).toBe(pctBonus(hiP, BALANCE.potentiated));
    expect(effectivePower(hi.player) - hiP).toBeGreaterThan(20); // con 80 de poder, un +2 no significaría nada
    const hiD = effectiveDefense({ ...hi.player, statuses: [] });
    expect(effectiveDefense(hi.player) - hiD).toBe(pctBonus(hiD, BALANCE.protectedDef));
    expect(effectiveDefense(hi.player) - hiD).toBeGreaterThan(15);
  });

  it('el veneno y la quemadura hacen un porcentaje de la vida máxima (menos contra jefes)', () => {
    const g = base();
    g.player.maxHp = g.player.hp = 200;
    g.player.statuses.push({ id: 'quemadura', turns: 3 });
    const r = applyCommand(g, { type: 'Wait' });
    expect(r.ok).toBe(true);
    const lost = 200 - r.state.player.hp;
    expect(lost).toBeGreaterThanOrEqual(Math.round(200 * BALANCE.dot.pct) - 1); // la regeneración natural puede devolver 1
    expect(BALANCE.dot.bossPct).toBeLessThan(BALANCE.dot.pct);
  });
});

describe('Hito 9.0: cámaras ocultas', () => {
  const sectors = [1, 2, 4, 5];
  it('aparecen en más sectores que antes, nunca en el de un jefe', () => {
    let withSecret = 0;
    let total = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const floor of sectors) {
        total++;
        if (hasSecretFloor(seed, floor)) withSecret++;
        expect(hasSecretFloor(seed, floor, [floor])).toBe(false);
      }
    }
    expect(withSecret / total).toBeGreaterThan(0.4);
  });

  it('al entrar avisan de un aura misteriosa', () => {
    let seen = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const g = createGame({ seed, affinity: 'rayo' });
      if (!g.map.tiles.includes('secret')) continue;
      seen++;
      expect(floorHints(g).some((h) => h.includes('aura misteriosa'))).toBe(true);
    }
    expect(seen).toBeGreaterThan(5);
  });

  it('la puerta oculta no se descubre caminando pegado a la pared: solo buscando', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = createGame({ seed, affinity: 'rayo' });
      const i = g.map.tiles.indexOf('secret');
      if (i < 0) continue;
      const door = { x: i % g.map.width, y: Math.floor(i / g.map.width) };
      // Se planta al jugador pegado a la pared secreta, en cualquier casilla libre contigua, y se deja pasar el tiempo.
      const spot = [
        { x: door.x + 1, y: door.y },
        { x: door.x - 1, y: door.y },
        { x: door.x, y: door.y + 1 },
        { x: door.x, y: door.y - 1 },
      ].find((c) => g.map.tiles[c.y * g.map.width + c.x] === 'floor');
      if (!spot) continue;
      let s = g;
      s.player.pos = spot;
      s.enemies = [];
      for (let k = 0; k < 40; k++) {
        const r = applyCommand(s, { type: 'Wait' });
        if (!r.ok) break;
        s = r.state;
      }
      expect(s.map.tiles[i], `semilla ${seed}`).toBe('secret');
      return;
    }
    throw new Error('ninguna semilla de prueba tenía una puerta secreta alcanzable');
  });
});

describe('Hito 9.0: salidas', () => {
  it('el 65 % de las veces la salida es un nicho en la pared, con suelo debajo y el resto del sector alcanzable', () => {
    let niche = 0;
    let total = 0;
    for (let seed = 1; seed <= 60; seed++) {
      for (const floor of [1, 2, 4, 5]) {
        const lv = generateLevel({ seed, floor });
        total++;
        expect(lv.map.tiles[lv.exit.y * lv.map.width + lv.exit.x]).toBe('exit');
        expect(distancesFrom(lv.map, lv.playerStart)[lv.exit.y * lv.map.width + lv.exit.x]).toBeGreaterThan(0);
        if (isWallExit(lv.map, lv.exit.x, lv.exit.y)) {
          niche++;
          expect(['floor', 'bush']).toContain(lv.map.tiles[(lv.exit.y + 1) * lv.map.width + lv.exit.x]); // la casilla de delante es transitable
        }
      }
    }
    // Una parte es escalera en medio de la sala: ni todas nicho ni ninguna.
    expect(niche / total).toBeGreaterThan(EXIT_IN_WALL_CHANCE - 0.2);
    expect(niche / total).toBeLessThan(0.95);
  });

  it('la arena de un jefe suele tener la salida en la pared (las pegadas al borde superior no tienen hueco y la dejan en el centro)', () => {
    let wall = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const lv = generateLevel({ seed, floor: 3, boss: true });
      if (isWallExit(lv.map, lv.exit.x, lv.exit.y)) wall++;
    }
    expect(wall / 40).toBeGreaterThan(0.7);
  });

  it('exitNiche nunca elige una casilla pegada a un pasillo', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const lv = generateLevel({ seed, floor: 2 });
      for (const r of lv.rooms) {
        const n = exitNiche(lv.map, r);
        if (!n) continue;
        const at = (x: number, y: number): string => lv.map.tiles[y * lv.map.width + x];
        expect(['wall', 'exit']).toContain(at(n.x - 1, n.y));
        expect(['wall', 'exit']).toContain(at(n.x + 1, n.y));
      }
    }
  });
});
