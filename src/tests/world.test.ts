import { describe, expect, it } from 'vitest';
import { ZONES, ZONE_BOSS_FLOORS, travelOptionId } from '../content/world';
import { distancesFrom, healFloorOfPhase } from '../dungeon/generator';
import { VILLAGE_NPCS, npcOptions } from '../content/story';
import { applyCommand } from '../core/engine';
import { createGame, SCHEMA_VERSION } from '../core/newGame';
import { terrainAt } from '../core/grid';
import type { Command, GameState, Vec } from '../core/types';
import { VILLAGE_ROWS } from '../dungeon/village';

const fresh = (seed = 5): GameState => createGame({ seed, affinity: 'ascua', world: true });
const run = (s: GameState, cmd: Command): GameState => {
  const r = applyCommand(s, cmd);
  expect(r.ok, `${cmd.type}: ${r.message ?? ''}`).toBe(true);
  return r.state;
};
const npcOf = (s: GameState, kind: string) => {
  const n = s.npcs.find((x) => x.kind === kind);
  if (!n) throw new Error(`No hay PNJ ${kind}`);
  return n;
};
/** Teletransporta al jugador junto a un PNJ (las pruebas no miden el paseo). */
const stand = (s: GameState, pos: Vec): void => {
  s.player.pos = { ...pos };
};
const travel = (s: GameState, zone: string): GameState => {
  const cartel = npcOf(s, VILLAGE_NPCS.cartel);
  stand(s, { x: cartel.pos.x - 1, y: cartel.pos.y });
  return run(s, { type: 'Choose', npcId: cartel.id, optionId: travelOptionId(zone) });
};
const exitOf = (s: GameState): Vec => {
  for (let y = 0; y < s.map.height; y++) for (let x = 0; x < s.map.width; x++) if (terrainAt(s.map, { x, y }) === 'exit') return { x, y };
  throw new Error('Sin salida');
};
/** Cruza la salida del sector actual (quita a los enemigos que la cierren). */
const takeExit = (s: GameState): GameState => {
  const e = exitOf(s);
  s.player.pos = { ...e };
  s.enemies = [];
  return run(s, { type: 'Interact', target: e });
};

describe('Hito 7.1: la aldea', () => {
  it('el mapa de la aldea es rectangular y tiene todo lo que debe', () => {
    expect(new Set(VILLAGE_ROWS.map((r) => r.length)).size).toBe(1);
    const joined = VILLAGE_ROWS.join('');
    for (const ch of ['@', 'V', 'W', 'P', 'm', 'F']) expect(joined, ch).toContain(ch);
  });

  it('todos los personajes de la aldea se pueden alcanzar a pie desde la llegada, y las casas, árboles y el estanque no se pisan', () => {
    const s = fresh();
    const dist = distancesFrom(s.map, s.player.pos);
    const reach = (p: Vec): number => dist[p.y * s.map.width + p.x];
    for (const n of s.npcs) {
      const near = [{ x: n.pos.x + 1, y: n.pos.y }, { x: n.pos.x - 1, y: n.pos.y }, { x: n.pos.x, y: n.pos.y + 1 }, { x: n.pos.x, y: n.pos.y - 1 }];
      expect(near.some((q) => reach(q) > 0 || (q.x === s.player.pos.x && q.y === s.player.pos.y)), n.kind).toBe(true);
    }
    VILLAGE_ROWS.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const solid = '#TrwflgRHDS'.includes(ch);
        expect(terrainAt(s.map, { x, y }) === 'wall', `${ch} en ${x},${y}`).toBe(solid);
      });
    });
  });

  it('una partida con mundo empieza en la aldea: sector 0, sin enemigos, solo la primera zona abierta', () => {
    const s = fresh();
    expect(s.world).toMatchObject({ zone: null, unlocked: ['umbral'], cleared: [], incursions: {}, defeats: 0 });
    expect(s.world?.chest).toEqual({ weapons: [], armors: [], trinkets: [], items: {} });
    expect(s.floor).toBe(0);
    expect(s.enemies).toHaveLength(0);
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
    expect(s.npcs.map((n) => n.kind).sort()).toEqual(['baul_aldea', 'boticario_aldea', 'cartel_mundo', 'encantadora_aldea', 'mercader', 'mesa_forja', 'peregrina_aldea', 'posada_aldea', 'santuario_aldea', 'tablon_encargos']);
    expect(s.explored.every(Boolean)).toBe(true);
    expect(npcOptions(npcOf(s, VILLAGE_NPCS.cartel)).map((o) => o.id)).toEqual([travelOptionId('umbral')]);
    expect(npcOf(s, 'mercader').stock?.length).toBeGreaterThan(3);
  });

  it('sin la opción `world` el juego sigue siendo el lineal de siempre', () => {
    const s = createGame({ seed: 5, affinity: 'ascua' });
    expect(s.world).toBeNull();
    expect(s.floor).toBe(1);
    expect(s.maxFloor).toBe(6);
  });

  it('el santuario cura, quita estados y pide guardar; no se gasta', () => {
    let s = fresh();
    const shrine = npcOf(s, VILLAGE_NPCS.santuario);
    stand(s, { x: shrine.pos.x, y: shrine.pos.y + 1 });
    s.player.hp = 3;
    s.player.kiro = 0;
    s.player.statuses = [{ id: 'veneno', turns: 4 }];
    s = run(s, { type: 'Choose', npcId: shrine.id, optionId: 'rezar' });
    expect(s.player.hp).toBe(s.player.maxHp);
    expect(s.player.kiro).toBe(s.player.maxKiro);
    expect(s.player.statuses).toHaveLength(0);
    const again = applyCommand(s, { type: 'Choose', npcId: shrine.id, optionId: 'rezar' });
    expect(again.ok).toBe(true);
    expect(again.events.some((e) => e.type === 'CheckpointSaved')).toBe(true);
  });

  it('la Peregrina se presenta una vez y luego va directa a su menú', () => {
    let s = fresh();
    const p = npcOf(s, VILLAGE_NPCS.peregrina);
    stand(s, { x: p.pos.x, y: p.pos.y + 1 });
    const first = applyCommand(s, { type: 'Interact', target: p.pos });
    expect(first.events.some((e) => e.type === 'Dialogue')).toBe(true);
    s = run(s, { type: 'Choose', npcId: p.id, optionId: 'circulo' });
    const talk = applyCommand(s, { type: 'Choose', npcId: p.id, optionId: 'consejo' });
    expect(talk.events.some((e) => e.type === 'Dialogue' && e.id === 'peregrina_consejo')).toBe(true);
    const second = applyCommand(s, { type: 'Interact', target: p.pos });
    expect(second.events.some((e) => e.type === 'Dialogue')).toBe(false);
    expect(second.events.some((e) => e.type === 'NpcTalked')).toBe(true);
  });
});

/** Cruza la salida `n` veces seguidas. */
const takeExits = (s: GameState, n: number): GameState => {
  let cur = s;
  for (let i = 0; i < n; i++) cur = takeExit(cur);
  return cur;
};
const UMBRAL = ZONES[0];
const RAICES = ZONES[1];

describe('Hito 7.1: zonas y viaje', () => {
  it('desde el cartel se viaja a la primera zona: 5 pisos normales y el piso del jefe al final', () => {
    let s = travel(fresh(), 'umbral');
    expect(s.world?.zone).toBe('umbral');
    expect(s.floor).toBe(1);
    expect(s.maxFloor).toBe(UMBRAL.last);
    expect(UMBRAL.levels).toBe(5);
    expect(s.enemies.length).toBeGreaterThan(0);
    expect(s.enemies.some((e) => e.kind === UMBRAL.bossId)).toBe(false); // los pisos normales no llevan jefe
    s = takeExits(s, UMBRAL.levels - 1);
    expect(s.floor).toBe(UMBRAL.levels);
    s = takeExit(s); // el piso del jefe
    expect(s.floor).toBe(UMBRAL.last);
    expect(s.enemies.map((e) => e.kind)).toEqual([UMBRAL.bossId]);
    // Con el jefe vivo la salida está sellada.
    const e = exitOf(s);
    s.player.pos = { ...e };
    expect(applyCommand(s, { type: 'Interact', target: e }).ok).toBe(false);
  });

  it('vencer al jefe y cruzar la salida completa la zona, abre la siguiente y devuelve a la aldea', () => {
    let s = travel(fresh(), 'umbral');
    s = takeExits(s, UMBRAL.levels);
    s.enemies = []; // el jefe «cae»
    s = takeExit(s);
    expect(s.world?.zone).toBeNull();
    expect(s.floor).toBe(0);
    expect(s.world?.cleared).toEqual(['umbral']);
    expect(s.world?.unlocked).toEqual(['umbral', 'raices', 'eco_mohoron']);
    expect(npcOptions(npcOf(s, VILLAGE_NPCS.cartel)).map((o) => o.id)).toEqual([travelOptionId('umbral'), travelOptionId('raices'), travelOptionId('eco_mohoron')]);
    const again = travel(s, 'raices');
    expect(again.floor).toBe(RAICES.first);
    expect(again.maxFloor).toBe(RAICES.last);
  });

  it('una zona cerrada no se puede visitar', () => {
    const s = fresh();
    const cartel = npcOf(s, VILLAGE_NPCS.cartel);
    stand(s, { x: cartel.pos.x - 1, y: cartel.pos.y });
    const r = applyCommand(s, { type: 'Choose', npcId: cartel.id, optionId: travelOptionId('raices') });
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });

  it('repetir una zona completada: otro mapa, sin arena ni jefe y con la salida abierta', () => {
    let s = travel(fresh(), 'umbral');
    const firstFloor = s.map.tiles.join('');
    s = takeExits(s, UMBRAL.levels);
    s.enemies = [];
    s = takeExit(s);
    s = travel(s, 'umbral');
    expect(s.world?.incursions['umbral']).toBe(1);
    expect(s.map.tiles.join('')).not.toBe(firstFloor);
    s = takeExits(s, UMBRAL.levels);
    expect(s.floor).toBe(UMBRAL.last);
    // Sin jefe: el último piso es uno normal (mapa grande) y nada sella la salida.
    expect(s.map.width).toBe(64);
    expect(s.enemies.some((e) => e.kind === UMBRAL.bossId)).toBe(false);
    const e = exitOf(s);
    s.player.pos = { ...e };
    s.enemies = [];
    expect(applyCommand(s, { type: 'Interact', target: e }).ok).toBe(true);
  });

  it('las zonas son consecutivas, ninguna más corta que la anterior, y acaban en el piso del jefe', () => {
    for (const z of ZONES) expect(z.last - z.first).toBe(z.levels);
    expect(ZONES[1].first).toBe(ZONES[0].last + 1);
    const main = ZONES.filter((z) => !z.optional);
    for (let i = 1; i < main.length; i++) expect(main[i].levels).toBeGreaterThanOrEqual(main[i - 1].levels);
  });
});

describe('Hito 7.2: el piso propio del jefe', () => {
  const arenaOf = (zone: string, floors: number): GameState => takeExits(travel(fresh(), zone), floors);

  it('es una arena aparte: solo el jefe, sin cofres, PNJ ni objetos sueltos salvo la sanación de la antesala', () => {
    const s = arenaOf('umbral', UMBRAL.levels);
    expect(s.floor).toBe(UMBRAL.last);
    expect(s.map.width).toBeLessThan(64);
    expect(s.enemies).toHaveLength(1);
    expect(s.enemies[0].kind).toBe(UMBRAL.bossId);
    expect(s.chests).toHaveLength(0);
    expect(s.npcs).toHaveLength(0);
    expect(s.drops.map((d) => d.itemId)).toEqual(['pocion:sanacion']);
  });

  it('el jefe de la segunda zona es el suyo', () => {
    let s = travel(fresh(), 'umbral');
    s = takeExits(s, UMBRAL.levels);
    s.enemies = [];
    s = takeExit(s);
    s = travel(s, 'raices');
    s = takeExits(s, RAICES.levels);
    expect(s.floor).toBe(RAICES.last);
    expect(s.enemies.map((e) => e.kind)).toEqual([RAICES.bossId]);
  });

  it('la salida es alcanzable desde la entrada y la arena es siempre la misma', () => {
    const a = arenaOf('umbral', UMBRAL.levels);
    const b = arenaOf('umbral', UMBRAL.levels);
    expect(a.map.tiles.join()).toBe(b.map.tiles.join());
    expect(distancesFrom(a.map, a.player.pos)[exitOf(a).y * a.map.width + exitOf(a).x]).toBeGreaterThan(0);
  });

  it('los pisos normales de la zona sí llevan una poción de sanación asegurada en alguno', () => {
    const potions = [1, 2, 3, 4, 5].filter((f) => healFloorOfPhase(5, f, ZONE_BOSS_FLOORS) === f);
    expect(potions).toHaveLength(1);
  });
});

describe('Hito 7.1: caer y despertar', () => {
  it('caer en una zona no acaba la partida: despiertas en la aldea, curado, sin llaves y con la mitad de las monedas', () => {
    let s = travel(fresh(), 'umbral');
    s.player.coins = 41;
    s.player.keys = ['llave_hierro'];
    s.player.level = 4;
    s.player.hp = 1;
    // Un golpe seguro: el enemigo adyacente mata al jugador.
    const foe = s.enemies[0];
    foe.pos = { x: s.player.pos.x + 1, y: s.player.pos.y };
    s.map.tiles[foe.pos.y * s.map.width + foe.pos.x] = 'floor';
    foe.power = 50;
    foe.alert = 12;
    const r = applyCommand(s, { type: 'Wait' });
    expect(r.ok).toBe(true);
    s = r.state;
    expect(r.events.some((e) => e.type === 'PlayerFell')).toBe(true);
    expect(r.events.some((e) => e.type === 'PlayerDefeated')).toBe(false);
    expect(s.status).toBe('playing');
    expect(s.floor).toBe(0);
    expect(s.world?.zone).toBeNull();
    expect(s.world?.defeats).toBe(1);
    expect(s.player.hp).toBe(s.player.maxHp);
    expect(s.player.coins).toBe(21);
    expect(s.player.keys).toHaveLength(0);
    expect(s.player.level).toBe(4); // conserva lo aprendido
    expect(s.enemies).toHaveLength(0);
  });

  it('sin mundo, caer sigue siendo el fin de la expedición', () => {
    const s = createGame({ seed: 5, affinity: 'ascua' });
    s.player.hp = 1;
    s.enemies = s.enemies.slice(0, 1);
    const foe = s.enemies[0];
    foe.pos = { x: s.player.pos.x + 1, y: s.player.pos.y };
    s.map.tiles[foe.pos.y * s.map.width + foe.pos.x] = 'floor';
    foe.power = 50;
    foe.alert = 12;
    const r = applyCommand(s, { type: 'Wait' });
    expect(r.state.status).toBe('lost');
    expect(r.events.some((e) => e.type === 'PlayerDefeated')).toBe(true);
  });

  it('el estado del mundo sobrevive a guardarse como JSON y la partida sigue funcionando', () => {
    let s = travel(fresh(), 'umbral');
    s = takeExit(s);
    const copy = JSON.parse(JSON.stringify(s)) as GameState;
    expect(copy).toEqual(s);
    const a = applyCommand(s, { type: 'Wait' }).state;
    const b = applyCommand(copy, { type: 'Wait' }).state;
    expect(b).toEqual(a);
  });
});
