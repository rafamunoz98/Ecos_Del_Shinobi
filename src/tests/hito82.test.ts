import { describe, expect, it } from 'vitest';
import { getMaterial } from '../content/crafting';
import { ENEMIES } from '../content/enemies';
import { QUEST_ARMORS, QUEST_TRINKETS, QUEST_WEAPONS } from '../content/gear_quests';
import { CHEST_LOOT, LACQUER_LOOT, lootTableFor } from '../content/items';
import { NAMED_ENEMIES } from '../content/quest_enemies';
import { MAX_ACTIVE_QUESTS, PERKS, QUESTS, availableQuests, getQuest, huntFloor, objectiveText, questOptionIds, rewardsText } from '../content/quests';
import { DIALOGUES, VILLAGE_NPCS, getNpc, npcOptions } from '../content/story';
import { getTechnique } from '../content/techniques';
import { getEquipment } from '../content/items';
import { getTrinket, rollTrinket } from '../content/trinkets';
import { getWeapon } from '../content/weapons';
import { ZONES, getZone } from '../content/world';
import { applyCommand, applyDebug, upgradeQuote, validateCommand } from '../core/engine';
import { createGame } from '../core/newGame';
import type { Command, DebugAction, GameState, Npc } from '../core/types';
import { createEnemy } from '../dungeon/spawn';
import { SHINOBI_STYLES } from '../presentation/art/shinobi';
import { attack } from './helpers';

const dbg = (s: GameState, a: DebugAction): GameState => applyDebug(s, a).state;
const fresh = (seed = 5): GameState => dbg(createGame({ seed, affinity: 'ascua', world: true, debug: true }), { kind: 'unlockZones' });
const board = (s: GameState): Npc => s.npcs.find((n) => n.kind === VILLAGE_NPCS.tablon) as Npc;
const act = (s: GameState, cmd: Command): GameState => {
  const r = applyCommand(s, cmd);
  expect(r.ok, `${cmd.type}: ${r.reason ?? ''} ${r.message ?? ''}`).toBe(true);
  return r.state;
};
const atBoard = (s: GameState): GameState => {
  const b = board(s);
  s.player.pos = { x: b.pos.x - 1, y: b.pos.y };
  return s;
};
const choose = (s: GameState, optionId: string): GameState => act(atBoard(s), { type: 'Choose', npcId: board(s).id, optionId });
const accept = (s: GameState, id: string): GameState => choose(s, questOptionIds.accept(id));
const offered = (s: GameState): string[] => npcOptions(board(s)).map((o) => o.id);

describe('Hito 8.2: contenido de los encargos', () => {
  it('hay al menos 18 encargos, con id único y todos con diálogos de inicio y de final', () => {
    expect(QUESTS.length).toBeGreaterThanOrEqual(18);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
    for (const q of QUESTS) {
      expect(DIALOGUES[`${q.id}_inicio`], q.id).toBeDefined();
      expect(DIALOGUES[`${q.id}_fin`], q.id).toBeDefined();
      expect(q.start.length).toBeGreaterThan(0);
      expect(q.done.length).toBeGreaterThan(0);
      expect(objectiveText(q).length).toBeGreaterThan(10);
      expect(rewardsText(q).length).toBeGreaterThan(3);
    }
  });

  it('todos reparten por las zonas principales y hay cuatro tipos de objetivo', () => {
    const zones = new Set(QUESTS.map((q) => q.zone));
    for (const z of ZONES.filter((x) => !x.optional)) expect(zones.has(z.id), z.id).toBe(true);
    expect(new Set(QUESTS.map((q) => q.objective.kind))).toEqual(new Set(['kill', 'hunt', 'gather', 'clear']));
  });

  it('los objetivos y recompensas apuntan a cosas que existen', () => {
    for (const q of QUESTS) {
      expect(getZone(q.zone), q.id).toBeDefined();
      if (q.requires) expect(getQuest(q.requires), q.id).toBeDefined();
      const o = q.objective;
      if (o.kind === 'hunt') {
        expect(NAMED_ENEMIES[o.enemy], q.id).toBeDefined();
        const f = huntFloor(q) as number;
        const z = getZone(q.zone) as { first: number; last: number };
        expect(f).toBeGreaterThanOrEqual(z.first);
        expect(f).toBeLessThan(z.last); // nunca en la arena del jefe
      }
      if (o.kind === 'kill') for (const id of o.enemy ?? []) expect(ENEMIES[id], `${q.id}: ${id}`).toBeDefined();
      if (o.kind === 'gather') expect(getMaterial(o.item), q.id).toBeDefined();
      for (const r of q.rewards) {
        if (r.kind === 'gear') expect(getWeapon(r.id) ?? getEquipment(r.id) ?? getTrinket(r.id), `${q.id}: ${r.id}`).toBeDefined();
        if (r.kind === 'technique' && r.id !== 'next') expect(getTechnique(r.id), r.id).toBeDefined();
        if (r.kind === 'perk') expect(PERKS[r.id], r.id).toBeDefined();
        if (r.kind === 'item' && r.id.startsWith('mat:')) expect(getMaterial(r.id), r.id).toBeDefined();
      }
    }
  });

  it('el equipo de encargo es único: no sale en cofres, tiendas ni joyas al azar', () => {
    const ids = [...Object.keys(QUEST_WEAPONS), ...Object.keys(QUEST_ARMORS), ...QUEST_TRINKETS.map((t) => t.id)];
    expect(ids.length).toBeGreaterThanOrEqual(14);
    const given = new Set(QUESTS.flatMap((q) => q.rewards.flatMap((r) => (r.kind === 'gear' ? [r.id] : []))));
    for (const id of ids) expect(given.has(id), `${id} sin encargo`).toBe(true);
    for (const f of [1, 10, 25, 45, 69]) {
      const loot = [...lootTableFor(f, CHEST_LOOT), ...lootTableFor(f, LACQUER_LOOT)].map((e) => e.id);
      for (const id of ids) expect(loot, `${id} en el piso ${f}`).not.toContain(id);
    }
    for (let i = 0; i < 300; i++) for (const f of [5, 30, 65]) expect(ids).not.toContain(rollTrinket(i / 300, [], 0.3, f));
  });

  it('los shinobi con nombre no salen al azar, tienen habilidades y arte propio', () => {
    for (const e of Object.values(NAMED_ENEMIES)) {
      expect(e.weight).toBe(0);
      expect(e.behavior).not.toBe('boss');
      expect((e.skills ?? []).length).toBeGreaterThanOrEqual(2);
      expect(SHINOBI_STYLES[e.id], e.id).toBeDefined();
    }
    const hp = Object.values(NAMED_ENEMIES).map((e) => e.maxHp);
    expect([...hp].sort((a, b) => a - b)).toEqual(hp); // cada zona, uno más duro
  });

  it('el tablón ofrece solo lo que toca: al principio, los encargos del Umbral', () => {
    const s = fresh();
    const mine = availableQuests(s.world as NonNullable<GameState['world']>).map((q) => q.zone);
    expect(offered(s).every((id) => id.startsWith('aceptar:'))).toBe(true);
    expect(offered(s).length).toBe(mine.length);
    expect(getNpc(VILLAGE_NPCS.tablon)).toBeDefined();
    const fresh2 = createGame({ seed: 5, affinity: 'ascua', world: true });
    expect(offered(fresh2).sort()).toEqual(QUESTS.filter((q) => q.zone === 'umbral').map((q) => questOptionIds.accept(q.id)).sort());
  });
});

describe('Hito 8.2: aceptar, cumplir y cobrar', () => {
  it('al aceptar un encargo pasa de «aceptar» a «en curso» y el límite son cuatro', () => {
    let s = fresh();
    expect(offered(s)).toContain(questOptionIds.accept('q_hilos_grises'));
    s = accept(s, 'q_hilos_grises');
    expect(offered(s)).not.toContain(questOptionIds.accept('q_hilos_grises'));
    expect(offered(s)).toContain(questOptionIds.status('q_hilos_grises'));
    const other = QUESTS.filter((q) => q.id !== 'q_hilos_grises' && !q.requires);
    for (const q of other.slice(0, MAX_ACTIVE_QUESTS - 1)) s = accept(s, q.id);
    const extra = other[MAX_ACTIVE_QUESTS - 1];
    const b = board(atBoard(s));
    expect(validateCommand(s, { type: 'Choose', npcId: b.id, optionId: questOptionIds.accept(extra.id) })).toBe('option_unavailable');
    // Ya aceptado: tampoco se puede repetir.
    expect(validateCommand(s, { type: 'Choose', npcId: b.id, optionId: questOptionIds.accept('q_hilos_grises') })).toBe('unknown_option');
  });

  it('consultar un encargo en curso cuenta cuánto llevas', () => {
    let s = accept(fresh(), 'q_hilos_grises');
    s = choose(s, questOptionIds.status('q_hilos_grises'));
    expect(s.log.some((l) => l.includes('0/6'))).toBe(true);
  });

  it('matar enemigos de la zona avanza el encargo; fuera de la zona no cuenta; al cumplirlo se puede cobrar', () => {
    let s = accept(fresh(), 'q_lobos_de_raiz');
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor: 1 });
    const kill = (g: GameState, kind: string): GameState => {
      const def = ENEMIES[kind];
      const e = { ...createEnemy(def, `k-${g.turn}-${g.enemies.length}`, { x: g.player.pos.x + 1, y: g.player.pos.y }, 1), alert: 12, hp: 1 };
      g.enemies = [e];
      return act(g, attack(e.pos));
    };
    s = kill(s, 'lobo_de_raiz');
    expect(s.world?.quests?.q_lobos_de_raiz.progress).toBe(0); // zona equivocada (Umbral)
    s = dbg(s, { kind: 'goto', zone: 'raices', floor: 7 });
    for (let i = 0; i < 5; i++) s = kill(s, 'lobo_de_raiz');
    expect(s.world?.quests?.q_lobos_de_raiz.progress).toBe(5);
    s = kill(s, 'lobo_de_raiz');
    expect(s.world?.quests?.q_lobos_de_raiz.status).toBe('ready');
    expect(s.log.some((l) => l.includes('Encargo cumplido'))).toBe(true);
    s = dbg(s, { kind: 'goto', zone: null });
    expect(offered(s)).toContain(questOptionIds.claim('q_lobos_de_raiz'));
    const coins = s.player.coins;
    s = choose(s, questOptionIds.claim('q_lobos_de_raiz'));
    expect(s.world?.quests?.q_lobos_de_raiz.status).toBe('done');
    expect(s.player.coins).toBe(coins + 50);
    expect(s.player.trinkets).toContain('colgante_del_cazador');
    expect(offered(s)).not.toContain(questOptionIds.claim('q_lobos_de_raiz'));
    expect(offered(s)).not.toContain(questOptionIds.accept('q_lobos_de_raiz'));
  });

  it('no se puede cobrar lo que no está cumplido', () => {
    const s = accept(fresh(), 'q_hilos_grises');
    const b = board(atBoard(s));
    expect(validateCommand(s, { type: 'Choose', npcId: b.id, optionId: questOptionIds.claim('q_hilos_grises') })).toBe('unknown_option');
  });

  it('despejar sectores cuenta como avance en los encargos de «despejar»', () => {
    let s = accept(fresh(), 'q_despejar_ceniza');
    s = dbg(s, { kind: 'goto', zone: 'ceniza', floor: 14 });
    const before = s.world?.quests?.q_despejar_ceniza.progress;
    expect(before).toBe(0);
    const only = s.enemies[0];
    s.enemies = [only];
    only.hp = 1;
    only.pos = { x: s.player.pos.x + 1, y: s.player.pos.y };
    s.floorEnemies = 1;
    s.floorKilled = 0;
    s = act(s, attack(only.pos));
    expect(s.world?.quests?.q_despejar_ceniza.progress).toBe(1);
  });

  it('la entrega de materiales pide tenerlos en la bolsa y los gasta al cobrar; da la mejora de aldea', () => {
    let s = accept(fresh(), 'q_savia_herbolaria');
    expect(offered(s)).toContain(questOptionIds.status('q_savia_herbolaria'));
    s.player.inventory['mat:savia_endurecida'] = 5;
    s = dbg(s, { kind: 'goto', zone: null });
    expect(offered(s)).toContain(questOptionIds.claim('q_savia_herbolaria'));
    s = choose(s, questOptionIds.claim('q_savia_herbolaria'));
    expect(s.player.inventory['mat:savia_endurecida'] ?? 0).toBe(0);
    expect(s.world?.perks).toContain('ofrenda_del_pueblo');
    expect(s.player.inventory['pocion:sanacion']).toBeGreaterThanOrEqual(2);
  });

  it('una cacería hace aparecer a su shinobi en el sector indicado, y al vencerlo se cobra su equipo único', () => {
    let s = accept(fresh(), 'q_hoja_errante');
    const q = getQuest('q_hoja_errante') as NonNullable<ReturnType<typeof getQuest>>;
    const floor = huntFloor(q) as number;
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor: floor - 1 });
    expect(s.enemies.some((e) => e.kind === 'hajime_hoja_errante')).toBe(false);
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor });
    const target = s.enemies.find((e) => e.kind === 'hajime_hoja_errante');
    expect(target, 'Hajime debe esperar en su sector').toBeDefined();
    const t = target as NonNullable<typeof target>;
    t.hp = 1;
    s.player.pos = { x: t.pos.x - 1, y: t.pos.y };
    s.player.hp = s.player.maxHp = 999;
    s = act(s, attack(t.pos));
    expect(s.world?.quests?.q_hoja_errante.status).toBe('ready');
    s = dbg(s, { kind: 'goto', zone: null });
    s = choose(s, questOptionIds.claim('q_hoja_errante'));
    expect(s.player.weapons).toContain('hoja_errante');
    expect(s.player.identified).toContain('hoja_errante');
    expect(s.world?.quests?.q_hoja_errante.status).toBe('done');
  });

  it('si repites el sector, la cacería sigue activa hasta vencerlo (y no aparece si no la aceptaste)', () => {
    let s = fresh();
    const q = getQuest('q_hoja_errante') as NonNullable<ReturnType<typeof getQuest>>;
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor: huntFloor(q) as number });
    expect(s.enemies.some((e) => e.kind === 'hajime_hoja_errante')).toBe(false);
    s = accept(dbg(s, { kind: 'goto', zone: null }), 'q_hoja_errante');
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor: huntFloor(q) as number });
    expect(s.enemies.filter((e) => e.kind === 'hajime_hoja_errante')).toHaveLength(1);
    s = dbg(s, { kind: 'goto', zone: null });
    s = dbg(s, { kind: 'goto', zone: 'umbral', floor: huntFloor(q) as number });
    expect(s.enemies.filter((e) => e.kind === 'hajime_hoja_errante')).toHaveLength(1);
  });

  it('los requisitos encadenan: el carbón de Gonbei exige haber cobrado antes la savia', () => {
    let s = fresh();
    expect(offered(s)).not.toContain(questOptionIds.accept('q_carbon_para_gonbei'));
    s = accept(s, 'q_savia_herbolaria');
    s.player.inventory['mat:savia_endurecida'] = 5;
    s = dbg(dbg(s, { kind: 'goto', zone: 'umbral', floor: 1 }), { kind: 'goto', zone: null });
    s = choose(s, questOptionIds.claim('q_savia_herbolaria'));
    expect(offered(s)).toContain(questOptionIds.accept('q_carbon_para_gonbei'));
  });
});

describe('Hito 8.2: mejoras de la aldea', () => {
  it('Herrería rebajada baja un 25 % lo que cuesta mejorar un arma', () => {
    const s = fresh();
    const w = s.player.equipment.weapon ?? s.player.weapons[0] ?? 'kunai_de_hierro';
    const base = upgradeQuote(s, w);
    (s.world as NonNullable<GameState['world']>).perks = ['herreria_rebajada'];
    const cheap = upgradeQuote(s, w);
    expect(cheap.coins).toBeLessThan(base.coins);
    expect(cheap.coins).toBe(Math.round(base.coins * 0.75));
  });

  it('Mercader amigo rebaja el género del mercader un 20 % al volver a la aldea', () => {
    const s = fresh();
    const full = (g: GameState): number[] => (g.npcs.find((n) => n.kind === 'mercader')?.stock ?? []).map((o) => o.price);
    const a = full(s);
    expect(a.length).toBeGreaterThan(0);
    (s.world as NonNullable<GameState['world']>).perks = ['mercader_amigo'];
    const home = dbg(dbg(s, { kind: 'goto', zone: 'umbral', floor: 1 }), { kind: 'goto', zone: null });
    const b = full(home);
    expect(b.reduce((x, y) => x + y, 0)).toBeLessThan(a.reduce((x, y) => x + y, 0));
  });
});
