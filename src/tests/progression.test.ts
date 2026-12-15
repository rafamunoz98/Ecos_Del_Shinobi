import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { ENEMIES } from '../content/enemies';
import { effectiveDefense, effectivePower, xpToNext } from '../core/combat';
import { applyCommand, xpFor } from '../core/engine';
import { createGame } from '../core/newGame';
import type { GameState } from '../core/types';
import { attack, interact, makeGame, move, wait } from './helpers';

describe('niveles por experiencia', () => {
  const lone = (g: GameState) => {
    g.enemies[0].hp = 4;
    g.floorEnemies = 1;
  };
  const kill = (s: GameState) => applyCommand(s, attack({ x: 2, y: 1 }));

  it('cada baja da la experiencia de su enemigo, y no sube de nivel hasta juntar lo necesario', () => {
    const s = makeGame(['#####', '#@EE#', '#####'], (g) => {
      g.enemies[0].hp = 4;
      g.floorEnemies = 2;
    });
    const xp = ENEMIES[s.enemies[0].kind].xp;
    const r = kill(s);
    expect(r.state.player.xp).toBe(xp);
    expect(r.state.player.level).toBe(1);
    expect(r.state.floorKilled).toBe(1);
    expect(r.events.some((e) => e.type === 'XpGained' && e.amount === xp)).toBe(true);
    expect(r.events.some((e) => e.type === 'FloorCleared')).toBe(false);
  });

  it('la experiencia necesaria crece con el nivel y el máximo no se pasa', () => {
    expect(xpToNext(1)).toBe(BALANCE.xp.base + BALANCE.xp.step);
    for (let l = 1; l < 30; l++) expect(xpToNext(l + 1)).toBeGreaterThan(xpToNext(l));
    const s = makeGame(['####', '#@E#', '####'], (g) => {
      lone(g);
      g.player.level = BALANCE.xp.maxLevel;
    });
    const r = kill(s);
    expect(r.state.player.level).toBe(BALANCE.xp.maxLevel);
    expect(r.state.player.xp).toBe(0);
  });

  it('al juntar la experiencia se sube de nivel: más vida, kiro y poder, y se anuncia', () => {
    const s = makeGame(['####', '#@E#', '####'], (g) => {
      lone(g);
      g.maxFloor = 3;
      g.player.xp = xpToNext(1) - 1;
    });
    const r = kill(s);
    const p = r.state.player;
    expect(p.level).toBe(2);
    expect(p.maxHp).toBe(20 + BALANCE.levelUp.hp);
    expect(p.hp).toBe(20 + BALANCE.levelUp.hp);
    expect(p.maxKiro).toBe(10 + BALANCE.levelUp.kiro);
    expect(p.power).toBe(5); // +1 de poder en niveles pares
    expect(r.events.some((e) => e.type === 'LevelUp' && e.level === 2)).toBe(true);
    // El sobrante cuenta para el siguiente nivel.
    expect(p.xp).toBeLessThan(xpToNext(2));
  });

  it('con mucha experiencia de golpe se suben varios niveles seguidos', () => {
    const s = makeGame(['####', '#@E#', '####'], (g) => {
      lone(g);
      g.player.xp = xpToNext(1) + xpToNext(2) + xpToNext(3) - 1;
    });
    const r = kill(s);
    expect(r.state.player.level).toBe(4);
    expect(r.events.filter((e) => e.type === 'LevelUp')).toHaveLength(3);
  });

  it('despejar el sector no da un nivel: da un bonus de experiencia', () => {
    const s = makeGame(['####', '#@E#', '####'], (g) => {
      lone(g);
      g.floor = 3;
    });
    const xp = Math.round(ENEMIES[s.enemies[0].kind].xp * (1 + BALANCE.xp.depthBonus * 2));
    const r = kill(s);
    expect(r.state.floorCleared).toBe(true);
    expect(r.state.player.level).toBe(1);
    expect(r.state.player.xp).toBe(xp + BALANCE.xp.clearBase + BALANCE.xp.clearPerFloor * 3);
    expect(r.events.some((e) => e.type === 'FloorCleared')).toBe(true);
  });

  it('la profundidad aumenta lo que se gana, y los jefes dan el triple', () => {
    const e = createGame({ seed: 1, room: ['####', '#@E#', '####'] }).enemies[0];
    expect(xpFor(e, 1)).toBe(ENEMIES[e.kind].xp);
    expect(xpFor(e, 11)).toBeGreaterThan(xpFor(e, 1));
    const boss = { ...e, kind: 'sokan_predicador' };
    expect(xpFor(boss, 1)).toBe(ENEMIES.sokan_predicador.xp * BALANCE.xp.bossMult);
  });

  it('los enemigos convocados no dan experiencia, salvo el rival de un duelo', () => {
    const e = makeGame(['####', '#@E#', '####'], (g) => {
      g.enemies[0].kind = 'eco_menor';
      g.enemies[0].hp = 1;
      g.floorEnemies = 1;
    });
    expect(kill(e).state.player.xp).toBe(0);
    const d = makeGame(['####', '#@E#', '####'], (g) => {
      g.enemies[0].kind = 'rival_rayo';
      g.enemies[0].hp = 1;
      g.floorEnemies = 1;
    });
    expect(kill(d).state.player.xp).toBe(ENEMIES.rival_rayo.xp);
  });

  it('los enemigos convocados no cuentan para despejar el sector', () => {
    const s = makeGame(['#####', '#@EE#', '#####'], (g) => {
      g.enemies[0].hp = 4;
      g.enemies[1].kind = 'eco_menor';
      g.floorEnemies = 1;
    });
    const r = applyCommand(s, attack({ x: 2, y: 1 }));
    expect(r.state.floorCleared).toBe(true);
    const e = makeGame(['####', '#@E#', '####'], (g) => {
      g.enemies[0].kind = 'eco_menor';
      g.enemies[0].hp = 1;
      g.floorEnemies = 1;
    });
    expect(applyCommand(e, attack({ x: 2, y: 1 })).state.floorKilled).toBe(0);
  });

  it('una quemadura que remata también cuenta como baja', () => {
    const s = makeGame(['####', '#@E#', '####'], (g) => {
      g.enemies[0].hp = 1;
      g.enemies[0].statuses.push({ id: 'quemadura', turns: 2 });
      g.enemies[0].power = 0;
      g.floorEnemies = 1;
    });
    expect(applyCommand(s, wait()).state.floorKilled).toBe(1);
  });

  it('el kiro se recupera solo con el tiempo', () => {
    let s = makeGame(['#######', '#@....#', '#######'], (g) => {
      g.player.kiro = 2;
    });
    for (let i = 0; i < 6; i++) s = applyCommand(s, move(i % 2 === 0 ? 1 : -1, 0)).state;
    expect(s.player.kiro).toBe(2 + 6 / BALANCE.kiroRegenEvery);
  });
});

describe('equipo', () => {
  it('el arma suma al poder del ataque básico y la vestimenta a la defensa', () => {
    const s = makeGame(['####', '#@E#', '####'], (g) => {
      g.player.equipment.weapon = 'hoja_afilada';
      g.player.equipment.armor = 'cota_de_laminas';
    });
    expect(effectivePower(s.player)).toBe(6);
    expect(effectiveDefense(s.player)).toBe(3);
    const r = applyCommand(s, attack({ x: 2, y: 1 }));
    expect(r.state.enemies[0].hp).toBe(10 - 6);
    expect(r.state.player.hp).toBe(20 - 1); // 4 - 3
  });

  it('la vestimenta encontrada va a tu colección sin ponérsela y sin identificar', () => {
    let found = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const s = makeGame(['#####', '#@C.#', '#####'], (g) => {
        g.floor = 3;
        g.rngState = seed;
        g.player.equipment.armor = 'cota_de_laminas';
      });
      const r = applyCommand(s, interact({ x: 2, y: 1 }));
      expect(r.state.player.equipment.armor).toBe('cota_de_laminas');
      for (const a of r.state.player.armors) {
        found++;
        expect(r.state.player.identified).not.toContain(a);
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it('una vestimenta idéntica a la que ya tienes se desmonta en esquirlas', () => {
    const s = makeGame(['#####', '#@..#', '#####'], (g) => {
      g.player.equipment.armor = 'cota_de_laminas~roca';
      g.drops.push({ pos: { x: 2, y: 1 }, itemId: 'cota_de_laminas~roca', count: 1 });
    });
    const r = applyCommand(s, move(1, 0));
    expect(r.state.player.armors).toHaveLength(0);
    expect(r.state.player.shards).toBe(1);
  });

  it('un cofre da armas nuevas sin equiparlas y no repite las que ya tienes', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const s = makeGame(['#####', '#@C.#', '#####'], (g) => {
        g.floor = 3;
        g.rngState = seed;
      });
      const r = applyCommand(s, interact({ x: 2, y: 1 }));
      for (const w of r.state.player.weapons) seen.add(w);
      expect(r.state.player.equipment.weapon).toBeNull(); // sigue a puños
      expect(r.state.player.weapons.length).toBeLessThanOrEqual(1);
    }
    expect(seen.size).toBeGreaterThan(3);
    const owned = makeGame(['#####', '#@C.#', '#####'], (g) => {
      g.player.weapons = ['kunai_de_hierro', 'latigo_de_cadena'];
    });
    for (let seed = 1; seed <= 100; seed++) {
      owned.rngState = seed;
      const r = applyCommand(owned, interact({ x: 2, y: 1 }));
      expect(new Set(r.state.player.weapons).size).toBe(r.state.player.weapons.length);
    }
  });
});

describe('sectores', () => {
  function walkToExit(s: GameState): GameState {
    const i = s.map.tiles.indexOf('exit');
    const exit = { x: i % s.map.width, y: Math.floor(i / s.map.width) };
    // Se coloca al jugador junto a la salida, despejando enemigos, para probar solo la transición.
    const adj = [
      { x: exit.x - 1, y: exit.y },
      { x: exit.x + 1, y: exit.y },
      { x: exit.x, y: exit.y - 1 },
      { x: exit.x, y: exit.y + 1 },
    ].find((c) => ['floor', 'bush', 'door'].includes(s.map.tiles[c.y * s.map.width + c.x])) as { x: number; y: number };
    return { ...s, enemies: [], player: { ...s.player, pos: adj } };
  }
  const exitOf = (s: GameState) => {
    const i = s.map.tiles.indexOf('exit');
    return { x: i % s.map.width, y: Math.floor(i / s.map.width) };
  };

  it('la escalera lleva al sector siguiente conservando al personaje y regenerando el mapa', () => {
    let s = createGame({ seed: 11 });
    s.player.hp = 13;
    s.player.xp = 5;
    s.player.inventory.tonico_kiro = 2;
    const firstMap = s.map;
    s = walkToExit(s);
    const r = applyCommand(s, interact(exitOf(s)));
    expect(r.ok).toBe(true);
    expect(r.state.status).toBe('playing');
    expect(r.state.floor).toBe(2);
    expect(r.state.map).not.toEqual(firstMap);
    expect(r.state.player.xp).toBe(5);
    expect(r.state.player.inventory.tonico_kiro).toBe(2);
    expect(r.state.player.hp).toBeGreaterThanOrEqual(13 - 3 * 2);
    expect(r.state.enemies.length).toBeGreaterThanOrEqual(4);
    expect(r.state.barriers).toEqual([]);
    expect(r.events).toContainEqual({ type: 'FloorChanged', floor: 2 });
    expect(r.state.explored.some(Boolean)).toBe(true);
  });

  it('cruzar la salida del último sector gana la expedición', () => {
    let s = createGame({ seed: 12, floors: 2 });
    s = walkToExit(s);
    s = applyCommand(s, interact(exitOf(s))).state;
    expect(s.floor).toBe(2);
    s = walkToExit(s);
    const r = applyCommand(s, interact(exitOf(s)));
    expect(r.state.status).toBe('won');
  });

  it('la misma semilla produce la misma expedición completa', () => {
    const run = () => {
      let s = createGame({ seed: 77, floors: 3 });
      for (let f = 0; f < 2; f++) {
        s = walkToExit(s);
        s = applyCommand(s, interact(exitOf(s))).state;
      }
      return s;
    };
    expect(run()).toEqual(run());
  });
});
