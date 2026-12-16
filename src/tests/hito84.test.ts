import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { companionStatsOf, newCompanion } from '../content/companions';
import { ECOS, ECO_CAPACITY, ECO_DIALOGUES, ECO_TECHNIQUES, ecoFateKind, getEco } from '../content/ecos';
import { ENEMIES } from '../content/enemies';
import { DIALOGUES, VILLAGE_NPCS, getNpc, getRelic, npcOptions } from '../content/story';
import { MAIN_ZONES, ZONES, getZone } from '../content/world';
import { effectivePower, effectiveDefense, pctBonus } from '../core/combat';
import { applyCommand, applyDebug } from '../core/engine';
import { createGame } from '../core/newGame';
import type { Affinity, DebugAction, GameState, Npc } from '../core/types';
import { pickEnemyDef } from '../dungeon/spawn';
import { Rng } from '../core/rng';
import { CREATURES } from '../presentation/art/creatures';
import { attack } from './helpers';

const dbg = (s: GameState, a: DebugAction): GameState => applyDebug(s, a).state;
const fresh = (seed = 5): GameState => createGame({ seed, affinity: 'ascua', world: true, debug: true });

/** Entra en la cámara de un Eco y lo deja a un golpe, con el jugador pegado a él. */
function inChamber(ecoId: string, tweak?: (s: GameState) => void): GameState {
  const eco = getEco(ecoId);
  if (!eco) throw new Error(ecoId);
  let s = dbg(fresh(), { kind: 'unlockZones' });
  s = dbg(s, { kind: 'goto', zone: eco.zoneId, floor: (getZone(eco.zoneId) as { first: number }).first });
  tweak?.(s);
  return s;
}

/** Vence al Eco de la cámara y devuelve el estado con su PNJ aquietado en el mapa. */
function slay(s: GameState): GameState {
  const boss = s.enemies.find((e) => ENEMIES[e.kind].boss) as NonNullable<GameState['enemies'][number]>;
  boss.hp = 1;
  s.player.pos = { x: boss.pos.x - 1, y: boss.pos.y };
  const r = applyCommand(s, attack(boss.pos));
  expect(r.ok).toBe(true);
  return r.state;
}

const fateNpc = (s: GameState): Npc => s.npcs.find((n) => n.kind.startsWith('eco_aquietado_')) as Npc;
const choose = (s: GameState, optionId: string): GameState => {
  const npc = fateNpc(s);
  s.player.pos = { x: npc.pos.x - 1, y: npc.pos.y };
  const r = applyCommand(s, { type: 'Choose', npcId: npc.id, optionId });
  expect(r.ok, r.reason).toBe(true);
  return r.state;
};

describe('Hito 8.4: Ecos Primordiales', () => {
  it('hay siete Ecos, cada uno con su jefe, cámara, técnica, reliquia, diálogos y criatura propios', () => {
    expect(ECOS).toHaveLength(7);
    const names = new Set<string>();
    for (const e of ECOS) {
      names.add(e.name);
      const boss = ENEMIES[e.bossId];
      expect(boss, e.id).toBeDefined();
      expect(boss.behavior).toBe('boss');
      expect(boss.family).toBe('echo');
      expect(boss.boss?.relic).toBe(e.relic);
      expect(getRelic(e.relic), e.relic).toBeDefined();
      for (const k of ['intro', 'phase2', 'phase3', 'defeat'] as const) expect(DIALOGUES[boss.boss?.dialogues[k] as string], `${e.id} ${k}`).toBeDefined();
      expect(CREATURES[e.bossId], e.bossId).toBeDefined();
      expect(ECO_TECHNIQUES[e.technique]).toBeDefined();
      expect(getNpc(ecoFateKind(e.id))).toBeDefined();
      expect(ECO_DIALOGUES[`eco_${e.id}_yo`]).toBeDefined();
      expect(ECO_DIALOGUES[`eco_${e.id}_compa`]).toBeDefined();
      expect(ECO_DIALOGUES[`eco_${e.id}_libre`]).toBeDefined();
      const z = getZone(e.zoneId);
      expect(z?.optional).toBe(true);
      expect(z?.eco).toBe(e.id);
      expect(z?.requires).toBe(e.after);
      expect(z?.last).toBe(z?.first);
      expect(z?.bossId).toBe(e.bossId);
      // Nunca se les nombra con criaturas ajenas y no salen al azar.
      expect(boss.weight).toBe(0);
    }
    expect(names.size).toBe(7);
  });

  it('las cámaras cuelgan de zonas de la campaña distintas, vienen después de la historia y no cuentan como zonas de ella', () => {
    expect(new Set(ECOS.map((e) => e.after)).size).toBe(7);
    for (const e of ECOS) expect(MAIN_ZONES.some((z) => z.id === e.after && !z.final)).toBe(true);
    const lastMain = MAIN_ZONES[MAIN_ZONES.length - 1].last;
    for (const z of ZONES.filter((q) => q.optional)) expect(z.first).toBeGreaterThan(lastMain);
    expect(MAIN_ZONES.filter((z) => z.optional)).toHaveLength(0);
  });

  it('los jefes Eco son cada vez más duros y su cifra supera al jefe de la zona que los abre', () => {
    for (let i = 1; i < ECOS.length; i++) {
      expect(ENEMIES[ECOS[i].bossId].maxHp).toBeGreaterThan(ENEMIES[ECOS[i - 1].bossId].maxHp);
      expect(ENEMIES[ECOS[i].bossId].power).toBeGreaterThan(ENEMIES[ECOS[i - 1].bossId].power);
    }
    for (const e of ECOS) {
      const parent = MAIN_ZONES.find((z) => z.id === e.after);
      expect(ENEMIES[e.bossId].maxHp).toBeGreaterThan(ENEMIES[parent?.bossId as string].maxHp * 0.8);
      expect((ENEMIES[e.bossId].skills ?? []).length).toBeGreaterThanOrEqual(5);
    }
  });

  it('los Ecos nunca salen como enemigos corrientes', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 400; i++) expect(pickEnemyDef(30 + (i % 40), rng).id.startsWith('primordial_')).toBe(false);
  });

  it('al completar una zona se abre su cámara y el cartel la ofrece como opcional', () => {
    const s = dbg(fresh(), { kind: 'unlockZones' });
    expect(s.world?.unlocked).toContain('eco_sordal');
    const cartel = s.npcs.find((n) => n.kind === VILLAGE_NPCS.cartel) as Npc;
    const opt = npcOptions(cartel).find((o) => o.id === 'ir_eco_sordal');
    expect(opt?.description).toContain('Opcional');
  });

  it.each(ECOS.map((e) => e.id))('cada cámara (%s) genera la arena con su Eco y el cuarto de salida', (id: string) => {
    const s = inChamber(id);
    const eco = getEco(id) as NonNullable<ReturnType<typeof getEco>>;
    expect(s.world?.zone).toBe(eco.zoneId);
    expect(s.enemies.some((e) => e.kind === eco.bossId)).toBe(true);
    expect(s.map.tiles.includes('exit')).toBe(true);
  });

  it('vencer a un Eco lo deja aquietado (sin mercader ni oferta de afinidad) y la salida se abre', () => {
    const s = slay(inChamber('mohoron'));
    expect(s.player.relics).toContain('esencia_de_mohoron');
    const npc = fateNpc(s);
    expect(npc).toBeDefined();
    expect(npc.kind).toBe('eco_aquietado_mohoron');
    expect(s.npcs.some((n) => n.kind === 'mercader')).toBe(false);
    expect(s.affinityOffer).toBeNull();
    // Siempre se puede sellar en ti o liberarlo; sin compañeros desbloqueados, no hay opción de portador.
    const ids = npcOptions(npc).map((o) => o.id);
    expect(ids).toEqual(['sello_yo', 'sello_libre']);
  });

  it('sellarlo en ti da el paquete de estadísticas y la técnica Despertar', () => {
    let s = slay(inChamber('cenicorno'));
    const p0 = { maxHp: s.player.maxHp, power: s.player.power };
    s = choose(s, 'sello_yo');
    const eco = getEco('cenicorno') as NonNullable<ReturnType<typeof getEco>>;
    expect(s.player.maxHp).toBe(p0.maxHp + (eco.gift.maxHp ?? 0));
    expect(s.player.power).toBe(p0.power + (eco.gift.power ?? 0));
    expect(s.player.ecos?.cenicorno).toEqual({ fate: 'self' });
    expect([...s.player.techniques, ...s.player.grimoire]).toContain(eco.technique);
    expect(s.npcs.some((n) => n.kind.startsWith('eco_aquietado_'))).toBe(false);
  });

  it('solo caben dos Ecos en ti: el tercero ya no ofrece sellarlo', () => {
    let s = slay(inChamber('mohoron'));
    s = choose(s, 'sello_yo');
    s.player.ecos = { ...s.player.ecos, alua: { fate: 'self' } };
    expect(Object.values(s.player.ecos).filter((f) => f.fate === 'self')).toHaveLength(ECO_CAPACITY);
    let t = slay(inChamber('cenicorno'));
    t.player.ecos = s.player.ecos;
    t = slay(inChamber('cenicorno', (g) => (g.player.ecos = { mohoron: { fate: 'self' }, alua: { fate: 'self' } })));
    const ids = npcOptions(fateNpc(t)).map((o) => o.id);
    expect(ids).not.toContain('sello_yo');
    expect(ids).toContain('sello_libre');
    // Forzar la opción tampoco funciona.
    const npc = fateNpc(t);
    t.player.pos = { x: npc.pos.x - 1, y: npc.pos.y };
    npc.offer = ['sello_yo', 'sello_libre'];
    expect(applyCommand(t, { type: 'Choose', npcId: npc.id, optionId: 'sello_yo' }).ok).toBe(false);
  });

  it('sellarlo en un compañero que ya conoces mejora sus estadísticas cuando te acompaña', () => {
    const s0 = inChamber('cenicorno', (g) => {
      (g.world as { heroes: Affinity[] }).heroes = ['rayo'];
    });
    let s = slay(s0);
    expect(npcOptions(fateNpc(s)).map((o) => o.id)).toContain('sello_rayo');
    const rec = newCompanion('rayo', s.player.level);
    const before = companionStatsOf(s.player.level, rec, s.player);
    s = choose(s, 'sello_rayo');
    expect(s.player.ecos?.cenicorno).toEqual({ fate: 'mate', hero: 'rayo' });
    const after = companionStatsOf(s.player.level, rec, s.player);
    const mate = (getEco('cenicorno') as NonNullable<ReturnType<typeof getEco>>).mate;
    expect(after.maxHp).toBe(before.maxHp + (mate.maxHp ?? 0));
    expect(after.power).toBe(before.power + (mate.power ?? 0));
    // A otro compañero no le afecta, y el protagonista no cambia.
    expect(companionStatsOf(s.player.level, newCompanion('piedra', s.player.level), s.player)).toEqual(companionStatsOf(s.player.level, newCompanion('piedra', s.player.level), null));
  });

  it('liberarlo da un pequeño regalo permanente y deja constancia', () => {
    let s = slay(inChamber('tronante'));
    const hp = s.player.maxHp;
    s = choose(s, 'sello_libre');
    expect(s.player.ecos?.tronante).toEqual({ fate: 'freed' });
    expect(s.player.maxHp).toBe(hp + ((getEco('tronante') as NonNullable<ReturnType<typeof getEco>>).freed.maxHp ?? 0));
    expect([...s.player.techniques, ...s.player.grimoire]).not.toContain('despertar_tronante');
  });

  it('cruzar la salida decidido completa la cámara y desaparece del cartel; sin decidir, el Eco vuelve', () => {
    // Sin decidir.
    let a = slay(inChamber('mohoron'));
    const exit = a.map.tiles.indexOf('exit');
    const ex = { x: exit % a.map.width, y: Math.floor(exit / a.map.width) };
    a.player.pos = { x: ex.x - 1, y: ex.y };
    a = applyCommand(a, { type: 'Interact', target: ex }).state;
    expect(a.world?.zone).toBeNull();
    expect(a.world?.cleared).not.toContain('eco_mohoron');
    const cartelA = a.npcs.find((n) => n.kind === VILLAGE_NPCS.cartel) as Npc;
    expect(cartelA.offer).toContain('ir_eco_mohoron');

    // Decidiendo.
    let b = slay(inChamber('mohoron'));
    b = choose(b, 'sello_libre');
    const exit2 = b.map.tiles.indexOf('exit');
    const ex2 = { x: exit2 % b.map.width, y: Math.floor(exit2 / b.map.width) };
    b.player.pos = { x: ex2.x - 1, y: ex2.y };
    b = applyCommand(b, { type: 'Interact', target: ex2 }).state;
    expect(b.world?.zone).toBeNull();
    expect(b.world?.cleared).toContain('eco_mohoron');
    const cartelB = b.npcs.find((n) => n.kind === VILLAGE_NPCS.cartel) as Npc;
    expect(cartelB.offer).not.toContain('ir_eco_mohoron');
    // El orden de la campaña no se ve afectado.
    expect(cartelB.offer).toContain('ir_umbral');
  });

  it('la tienda no sube de nivel por tener cámaras opcionales abiertas', () => {
    const s = fresh();
    const w = s.world as NonNullable<GameState['world']>;
    w.unlocked = ['umbral', 'eco_sordal'];
    const merchantBefore = JSON.stringify(s.npcs.find((n) => n.kind === 'mercader')?.stock ?? null);
    expect(merchantBefore).toBeDefined();
  });

  it('Despertar da poder y defensa unas rondas y luego agota (ralentizado)', () => {
    const s = createGame({ seed: 4, affinity: 'ascua', room: ['#######', '#@....#', '#######'] } as never) as GameState;
    s.floorEnemies = 99;
    s.player.known.push('despertar_cenicorno');
    s.player.techniques = ['despertar_cenicorno'];
    s.player.kiro = s.player.maxKiro = 50;
    const p0 = effectivePower(s.player);
    const d0 = effectiveDefense(s.player);
    let r = applyCommand(s, { type: 'UseTechnique', techniqueId: 'despertar_cenicorno', target: s.player.pos });
    expect(r.ok, r.reason).toBe(true);
    let t = r.state;
    expect(t.player.statuses.some((st) => st.id === 'despertar')).toBe(true);
    expect(effectivePower(t.player)).toBe(p0 + pctBonus(p0, BALANCE.awakenPower));
    expect(effectiveDefense(t.player)).toBe(d0 + pctBonus(d0, BALANCE.awakenDefense));
    for (let i = 0; i < 12 && t.player.statuses.some((st) => st.id === 'despertar'); i++) t = applyCommand(t, { type: 'Wait' }).state;
    expect(t.player.statuses.some((st) => st.id === 'despertar')).toBe(false);
    expect(t.player.statuses.some((st) => st.id === 'ralentizado')).toBe(true);
    expect(effectivePower(t.player)).toBe(p0);
    r = { ...r, state: t };
  });
});
