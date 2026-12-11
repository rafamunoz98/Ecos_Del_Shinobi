import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../content/weapons';
import { ZONES, travelOptionId } from '../content/world';
import { VILLAGE_NPCS, npcOptions } from '../content/story';
import { applyCommand, applyDebug } from '../core/engine';
import { createGame } from '../core/newGame';
import type { DebugAction, GameState } from '../core/types';

const fresh = (): GameState => createGame({ seed: 7, affinity: 'ascua', world: true, debug: true });
const dbg = (s: GameState, a: DebugAction): GameState => applyDebug(s, a).state;

describe('Hito 7.2: modo debug', () => {
  it('una partida normal no está marcada; la de debug sí, y las acciones no tocan el estado de entrada', () => {
    expect(createGame({ seed: 7, affinity: 'ascua', world: true }).debug).toBeNull();
    const s = fresh();
    expect(s.debug).toEqual({ god: false });
    const before = JSON.stringify(s);
    dbg(s, { kind: 'riches' });
    expect(JSON.stringify(s)).toBe(before);
  });

  it('saltar a cualquier zona y piso, incluida la arena del jefe', () => {
    let s = dbg(fresh(), { kind: 'goto', zone: 'raices', floor: ZONES[1].first + 2 });
    expect(s.world?.zone).toBe('raices');
    expect(s.floor).toBe(ZONES[1].first + 2);
    expect(s.world?.unlocked).toContain('raices');
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor: ZONES[0].last });
    expect(s.floor).toBe(ZONES[0].last);
    expect(s.enemies.map((e) => e.kind)).toEqual([ZONES[0].bossId]);
    s = dbg(s, { kind: 'goto', zone: null });
    expect(s.floor).toBe(0);
    expect(s.world?.zone).toBeNull();
  });

  it('abrir todas las zonas las pone en el cartel', () => {
    const s = dbg(fresh(), { kind: 'unlockZones' });
    const cartel = s.npcs.find((n) => n.kind === VILLAGE_NPCS.cartel);
    expect(cartel).toBeDefined();
    expect(npcOptions(cartel as NonNullable<typeof cartel>).map((o) => o.id)).toEqual(ZONES.map((z) => travelOptionId(z.id)));
  });

  it('invulnerable: un enemigo pegado a ti no te quita vida', () => {
    let s = dbg(fresh(), { kind: 'goto', zone: 'umbral', floor: 1 });
    s = dbg(s, { kind: 'god', on: true });
    const foe = s.enemies[0];
    foe.pos = { x: s.player.pos.x + 1, y: s.player.pos.y };
    foe.power = 5;
    foe.alert = 12;
    s.map.tiles[foe.pos.y * s.map.width + foe.pos.x] = 'floor';
    const hp = s.player.hp;
    for (let i = 0; i < 6; i++) s = applyCommand(s, { type: 'Wait' }).state;
    expect(s.player.hp).toBe(hp);
    expect(s.status).toBe('playing');
    // Sin la invulnerabilidad, el mismo golpe duele.
    let t = dbg(s, { kind: 'god', on: false });
    for (let i = 0; i < 3; i++) t = applyCommand(t, { type: 'Wait' }).state;
    expect(t.player.hp).toBeLessThan(hp);
  });

  it('darte todo, todas las técnicas, niveles, fuerza, riquezas y llaves', () => {
    let s = fresh();
    s = dbg(s, { kind: 'giveAll' });
    for (const id of Object.keys(WEAPONS)) expect(s.player.weapons).toContain(id);
    expect(s.player.armors.length).toBeGreaterThanOrEqual(3);
    expect(s.player.inventory.shuriken).toBeGreaterThanOrEqual(15);
    s = dbg(s, { kind: 'allTechniques' });
    expect(s.player.affinity2).not.toBeNull();
    expect(s.player.grimoire.length).toBeGreaterThan(8);
    const lv = s.player.level;
    s = dbg(s, { kind: 'levels', amount: 3 });
    expect(s.player.level).toBe(lv + 3);
    const str = s.player.strength;
    s = dbg(s, { kind: 'strength' });
    expect(s.player.strength).toBe(str + 2);
    s = dbg(s, { kind: 'riches' });
    expect(s.player.coins).toBeGreaterThanOrEqual(500);
    s = dbg(s, { kind: 'keys' });
    expect(s.player.keys).toEqual(['llave_hierro', 'llave_laca']);
  });

  it('matar al jefe lo derrota y revelar el mapa explora todo', () => {
    let s = dbg(fresh(), { kind: 'goto', zone: 'umbral', floor: ZONES[0].last });
    s = dbg(s, { kind: 'killBoss' });
    expect(s.enemies.some((e) => e.kind === ZONES[0].bossId)).toBe(false);
    expect(s.stats.bossDefeated).toBe(true);
    s = dbg(s, { kind: 'reveal' });
    expect(s.explored.every(Boolean)).toBe(true);
  });
});
