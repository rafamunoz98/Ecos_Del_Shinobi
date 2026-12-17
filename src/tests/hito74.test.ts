import { describe, expect, it } from 'vitest';
import { HERO_IDS } from '../content/heroes';
import { BALANCE } from '../content/balance';
import { getEnemy } from '../content/enemies';
import { RECRUITS, isRecruitKind, isRivalKind, recruitFloor, recruitHeroOf, recruitKind, recruitWhere, recruitsInVillage, recruitsOnFloor, rivalKind, rivalStats } from '../content/recruits';
import { COMPANION_NONE, DIALOGUES, NPCS, VILLAGE_NPCS, companionOptionId, npcOptions, rumorOptionId } from '../content/story';
import { ZONES, ZONE_BOSS_FLOORS } from '../content/world';
import { generateLevel } from '../dungeon/generator';
import { VISITOR_SPOT } from '../dungeon/village';
import { applyCommand, applyDebug, optionBlocker } from '../core/engine';
import { isWalkable } from '../core/grid';
import { createGame } from '../core/newGame';
import type { Affinity, Command, GameEvent, GameState, HeroId, Npc, Vec } from '../core/types';

// ---------- Utilidades ----------

const world = (seed = 7, own: Affinity = 'vendaval'): GameState => createGame({ seed, affinity: own, world: true });
/** Entra directamente en un sector de una zona (como el panel debug). */
const visit = (seed: number, own: Affinity, zone: string, floor: number): GameState => applyDebug(world(seed, own), { kind: 'goto', zone, floor }).state;
const run = (s: GameState, cmd: Command): { state: GameState; events: GameEvent[] } => {
  const r = applyCommand(s, cmd);
  expect(r.ok, `${cmd.type}: ${r.message ?? ''}`).toBe(true);
  return { state: r.state, events: r.events };
};
const npcOfKind = (s: GameState, kind: string): Npc => {
  const n = s.npcs.find((x) => x.kind === kind);
  if (!n) throw new Error(`No hay PNJ ${kind}`);
  return n;
};
/** Junto al PNJ (a su izquierda, aunque ahí haya pared: las órdenes solo miran la distancia). */
const beside = (s: GameState, kind: string): Npc => {
  const n = npcOfKind(s, kind);
  s.player.pos = { x: n.pos.x - 1, y: n.pos.y };
  return n;
};
const heroes = (s: GameState): HeroId[] => s.world?.heroes ?? [];
const choose = (s: GameState, kind: string, optionId: string) => {
  const n = beside(s, kind);
  return run(s, { type: 'Choose', npcId: n.id, optionId });
};
/** Casillas alcanzables desde la entrada sin cruzar a los PNJ ni a los enemigos. */
function reachable(level: ReturnType<typeof generateLevel>): number {
  const { map } = level;
  const blocked = new Set<number>();
  for (const n of level.npcs) blocked.add(n.pos.y * map.width + n.pos.x);
  for (const c of level.chests) blocked.add(c.pos.y * map.width + c.pos.x);
  const seen = new Set<number>();
  const stack: Vec[] = [level.playerStart];
  while (stack.length) {
    const p = stack.pop() as Vec;
    const i = p.y * map.width + p.x;
    if (seen.has(i) || blocked.has(i) || !isWalkable(map, p)) continue;
    seen.add(i);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) stack.push({ x: p.x + dx, y: p.y + dy });
  }
  return seen.size;
}

// ---------- Los datos ----------

describe('Hito 7.4: los datos del reclutamiento', () => {
  it('cada héroe tiene su encuentro, y se ganan de cinco formas distintas (ninguna sola domina)', () => {
    expect(Object.keys(RECRUITS).sort()).toEqual([...HERO_IDS].sort());
    const methods = HERO_IDS.map((a) => RECRUITS[a].method);
    expect(new Set(methods)).toEqual(new Set(['talk', 'duel', 'rescue', 'gift', 'pay']));
    for (const m of ['talk', 'duel', 'rescue', 'gift', 'pay'] as const) expect(methods.filter((x) => x === m).length, m).toBeLessThanOrEqual(6);
  });

  it('los pisos están dentro de su zona (nunca la arena del jefe) y no empiezan hasta un poco avanzado el juego', () => {
    for (const a of HERO_IDS) {
      const def = RECRUITS[a];
      if (def.place.kind === 'village') {
        expect(ZONES.some((z) => z.id === (def.place as { after: string }).after)).toBe(true);
        continue;
      }
      const zone = ZONES.find((z) => z.id === (def.place as { zone: string }).zone);
      expect(zone).toBeDefined();
      const floor = recruitFloor(def) as number;
      expect(floor).toBeGreaterThanOrEqual(3); // nadie en los dos primeros pisos
      expect(floor).toBeLessThan((zone as { last: number }).last);
      expect(ZONE_BOSS_FLOORS).not.toContain(floor);
    }
  });

  it('las dos primeras misiones (zonas) reparten uno o dos, y ninguna más de dos, juegues con quien juegues', () => {
    for (const own of HERO_IDS) {
      for (const z of ZONES) {
        const inZone = HERO_IDS.filter((a) => a !== own && RECRUITS[a].place.kind === 'floor' && (RECRUITS[a].place as { zone: string }).zone === z.id);
        if (z.id === 'umbral' || z.id === 'raices') expect(inZone.length).toBeGreaterThanOrEqual(1);
        expect(inZone.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it('cada recluta tiene su PNJ, su presentación y su despedida; las charlas tienen una sola respuesta correcta', () => {
    for (const a of HERO_IDS) {
      const kind = recruitKind(a);
      expect(isRecruitKind(kind)).toBe(true);
      expect(recruitHeroOf(kind)).toBe(a);
      expect(NPCS[kind]).toBeDefined();
      expect(DIALOGUES[`${kind}_intro`].lines.length).toBeGreaterThan(0);
      expect(DIALOGUES[`${kind}_ok`].lines.length).toBeGreaterThan(0);
      expect(DIALOGUES[rumorOptionId(a)] ?? DIALOGUES[`rumor_${a}`]).toBeDefined();
      const opts = NPCS[kind].options;
      expect(opts.length).toBeGreaterThan(0);
      if (RECRUITS[a].method === 'talk') {
        expect(opts.filter((o) => o.gains.some((g) => g.kind === 'recruit')).length).toBe(1);
        expect(opts.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('los rumores de la posada dicen dónde está cada uno', () => {
    expect(recruitWhere(RECRUITS.marea)).toContain('tercer piso');
    expect(recruitWhere(RECRUITS.marea)).toContain('Umbral');
    expect(recruitWhere(RECRUITS.ascua)).toContain('Raíces');
    expect(recruitWhere(RECRUITS.vendaval)).toContain('aldea');
    expect(DIALOGUES.rumor_rayo.lines.join(' ')).toContain('Umbral');
  });

  it('los rivales existen para las cinco afinidades, no cuentan para despejar el sector y se escalan con el piso', () => {
    for (const a of HERO_IDS) {
      const def = getEnemy(rivalKind(a));
      expect(def?.summoned).toBe(true);
      expect(def?.noLoot).toBe(true);
      expect(def?.skills?.length).toBeGreaterThan(0);
      expect(isRivalKind(rivalKind(a))).toBe(true);
    }
    expect(rivalStats(5).maxHp).toBeGreaterThan(rivalStats(2).maxHp);
    expect(rivalStats(50)).toEqual(rivalStats(12));
  });

  it('qué espera en cada piso: nunca el héroe que juegas ni uno ya conseguido', () => {
    expect(recruitsOnFloor(3, [], 'ascua')).toEqual(['marea']);
    expect(recruitsOnFloor(3, [], 'marea')).toEqual([]);
    expect(recruitsOnFloor(3, ['marea'], 'ascua')).toEqual([]);
    expect(recruitsOnFloor(1, [], 'ascua')).toEqual([]);
    expect(recruitsInVillage([], [], 'ascua')).toEqual([]);
    expect(recruitsInVillage(['umbral'], [], 'ascua')).toEqual(['vendaval']);
    expect(recruitsInVillage(['umbral'], [], 'vendaval')).toEqual([]);
    expect(recruitsInVillage(['umbral'], ['vendaval'], 'ascua')).toEqual([]);
  });
});

// ---------- La posada al empezar ----------

describe('Hito 7.4: la posada solo ofrece a quienes ya has conocido', () => {
  it('al empezar nadie se ha unido: solo ir solo y un rumor por cada uno de los demás', () => {
    const s = world(7, 'ascua');
    expect(heroes(s)).toEqual([]);
    const inn = npcOfKind(s, VILLAGE_NPCS.posada);
    expect(inn.offer).toEqual([COMPANION_NONE, ...HERO_IDS.filter((a) => a !== 'ascua').map(rumorOptionId)]);
  });

  it('no se puede llamar a quien no se ha conocido', () => {
    const s = world(7, 'ascua');
    const n = beside(s, VILLAGE_NPCS.posada);
    const r = applyCommand(s, { type: 'Choose', npcId: n.id, optionId: companionOptionId('marea') });
    expect(r.ok).toBe(false);
    expect(s.companion).toBeNull();
  });

  it('preguntar por un rumor cuenta dónde está y no gasta la opción', () => {
    const s = world(7, 'ascua');
    const { state, events } = choose(s, VILLAGE_NPCS.posada, rumorOptionId('marea'));
    expect(events.some((e) => e.type === 'Dialogue' && e.id === 'rumor_marea')).toBe(true);
    expect(npcOfKind(state, VILLAGE_NPCS.posada).used).toBe(false);
    expect(heroes(state)).toEqual([]);
  });

  it('un héroe conseguido sale de los rumores y entra en la lista de compañeros', () => {
    let s = world(7, 'ascua');
    s = applyDebug(s, { kind: 'unlockHeroes' }).state;
    const inn = npcOfKind(s, VILLAGE_NPCS.posada);
    expect(inn.offer).toEqual([...HERO_IDS.filter((a) => a !== 'ascua').map(companionOptionId), COMPANION_NONE]);
    const r = choose(s, VILLAGE_NPCS.posada, companionOptionId('rayo'));
    expect(r.state.companion?.hero).toBe('rayo');
  });
});

// ---------- Dónde aparecen ----------

describe('Hito 7.4: los shinobi esperan en su sitio, sin tocar el resto del sector', () => {
  const spots: [Affinity, string, number][] = [
    ['marea', 'umbral', 3],
    ['rayo', 'umbral', 5],
    ['ascua', 'raices', 10],
    ['piedra', 'raices', 12],
  ];

  it('cada uno aparece en su piso (y solo ahí)', () => {
    for (const seed of [1, 2, 3]) {
      for (const [hero, zone, floor] of spots) {
        const s = visit(seed, 'vendaval', zone, floor);
        expect(s.npcs.some((n) => n.kind === recruitKind(hero)), `${hero} en ${floor} (semilla ${seed})`).toBe(true);
        expect(s.npcs.filter(isRecruitNpc).length).toBe(1);
      }
      for (const floor of [1, 2, 4, 6]) expect(visit(seed, 'vendaval', 'umbral', floor).npcs.some(isRecruitNpc)).toBe(false);
      expect(visit(seed, 'vendaval', 'raices', 13).npcs.some(isRecruitNpc)).toBe(false);
    }
  });

  it('el héroe que juegas no espera en ningún sitio', () => {
    for (const [hero, zone, floor] of spots) expect(visit(5, hero, zone, floor).npcs.some((n) => n.kind === recruitKind(hero))).toBe(false);
  });

  it('el sector es el mismo con o sin recluta (mismo mapa, enemigos, cofres y objetos) y no corta ningún paso', () => {
    for (let seed = 1; seed <= 25; seed++) {
      for (const [hero, , floor] of spots) {
        const base = generateLevel({ seed, floor });
        const withHero = generateLevel({ seed, floor, recruits: [hero] });
        expect(withHero.map).toEqual(base.map);
        expect(withHero.enemies).toEqual(base.enemies);
        expect(withHero.chests).toEqual(base.chests);
        expect(withHero.drops).toEqual(base.drops);
        expect(withHero.npcs.length).toBe(base.npcs.length + 1);
        // Nada queda aislado: el recluta ocupa exactamente una casilla y el resto sigue alcanzable.
        expect(reachable(withHero)).toBe(reachable(base) - 1);
        const spot = withHero.npcs[withHero.npcs.length - 1];
        expect(spot.kind).toBe(recruitKind(hero));
        expect(spot.pos).not.toEqual(withHero.playerStart);
        expect(spot.pos).not.toEqual(withHero.exit);
      }
    }
  });

  it('el prisionero va a la sala más custodiada y los demás a la más tranquila', () => {
    const roomOf = (lvl: ReturnType<typeof generateLevel>, p: Vec) => lvl.rooms.findIndex((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h);
    let strictlyDifferent = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const calm = generateLevel({ seed, floor: 3, recruits: ['marea'] });
      const jail = generateLevel({ seed, floor: 10, recruits: ['ascua'] });
      const guards = (lvl: typeof calm, kind: string): number => {
        const r = roomOf(lvl, (lvl.npcs.find((n) => n.kind === kind) as Npc).pos);
        return lvl.enemies.filter((e) => roomOf(lvl, e.pos) === r).length;
      };
      const mostCalm = Math.min(...calm.rooms.map((_, i) => calm.enemies.filter((e) => roomOf(calm, e.pos) === i).length));
      expect(guards(calm, recruitKind('marea'))).toBeGreaterThanOrEqual(mostCalm);
      if (guards(jail, recruitKind('ascua')) > 0) strictlyDifferent++;
    }
    expect(strictlyDifferent).toBeGreaterThan(0);
  });

  it('al entrar, el registro avisa de que alguien espera (sin decir cómo convencerlo)', () => {
    const s = visit(2, 'vendaval', 'umbral', 5);
    expect(s.log.slice(-6).join(' ')).toContain('Hay alguien en este sector que quizá se una a ti');
  });

  it('si no lo consigues, vuelve a esperarte al repetir la zona (y deja de hacerlo cuando ya se ha unido)', () => {
    let s = applyDebug(world(3, 'vendaval'), { kind: 'goto', zone: 'umbral', floor: 3 }).state;
    expect(s.npcs.some((n) => n.kind === recruitKind('marea'))).toBe(true);
    s.world?.cleared.push('umbral');
    s = applyDebug(s, { kind: 'goto', zone: 'umbral', floor: 3 }).state;
    expect(s.npcs.some((n) => n.kind === recruitKind('marea'))).toBe(true);
    s = choose(s, recruitKind('marea'), 'charla_3').state;
    s = applyDebug(s, { kind: 'goto', zone: 'umbral', floor: 3 }).state;
    expect(s.npcs.some((n) => n.kind === recruitKind('marea'))).toBe(false);
  });

  it('el estado con un recluta pendiente sobrevive a un guardado en JSON', () => {
    const s = visit(4, 'vendaval', 'umbral', 3);
    const back = JSON.parse(JSON.stringify(s)) as GameState;
    expect(back.npcs.map((n) => n.kind)).toEqual(s.npcs.map((n) => n.kind));
    const r = choose(back, recruitKind('marea'), 'charla_3');
    expect(heroes(r.state)).toContain('marea');
  });
});

const isRecruitNpc = (n: Npc): boolean => isRecruitKind(n.kind);

// ---------- Cada forma de ganárselos ----------

describe('Hito 7.4: hablar (Mizuna)', () => {
  it('una respuesta equivocada solo alarga la charla; la correcta la convence y se marcha a la aldea', () => {
    const s = visit(3, 'vendaval', 'umbral', 3);
    const kind = recruitKind('marea');
    // La primera vez se presenta.
    const n = beside(s, kind);
    const talk = run(s, { type: 'Interact', target: n.pos });
    expect(talk.events.some((e) => e.type === 'NpcTalked')).toBe(true);
    expect(talk.events.some((e) => e.type === 'Dialogue' && e.id === `${kind}_intro`)).toBe(true);
    // Una respuesta equivocada: contesta, no pasa nada más y se puede volver a probar.
    let r = choose(talk.state, kind, 'charla_1');
    expect(r.events.some((e) => e.type === 'Dialogue' && e.id === `${kind}_charla_1`)).toBe(true);
    expect(heroes(r.state)).toEqual([]);
    expect(npcOfKind(r.state, kind).used).toBe(false);
    r = choose(r.state, kind, 'charla_2');
    expect(heroes(r.state)).toEqual([]);
    // La correcta.
    r = choose(r.state, kind, 'charla_3');
    expect(heroes(r.state)).toEqual(['marea']);
    expect(r.state.npcs.some((x) => x.kind === kind)).toBe(false);
    expect(r.events.some((e) => e.type === 'HeroUnlocked' && e.hero === 'marea')).toBe(true);
    expect(r.events.some((e) => e.type === 'Dialogue' && e.id === `${kind}_ok`)).toBe(true);
  });

  it('cada respuesta es una acción normal (gasta un turno, como las de maestros y altares)', () => {
    const s = visit(3, 'vendaval', 'umbral', 3);
    const turn = s.turn;
    const r = choose(s, recruitKind('marea'), 'charla_1');
    expect(r.state.turn).toBe(turn + 1);
  });
});

describe('Hito 7.4: el duelo (Tōma)', () => {
  const kind = recruitKind('rayo');

  it('aceptar retira al PNJ y planta al rival con la fuerza de su piso, ya alerta', () => {
    const s = visit(3, 'vendaval', 'umbral', 5);
    const before = s.floorEnemies;
    const pos = { ...npcOfKind(s, kind).pos };
    const r = choose(s, kind, 'duelo');
    expect(r.state.npcs.some((n) => n.kind === kind)).toBe(false);
    const rival = r.state.enemies.find((e) => e.kind === rivalKind('rayo'));
    expect(rival).toBeDefined();
    const st = rivalStats(5);
    expect(rival?.maxHp).toBe(st.maxHp);
    expect(rival?.power).toBe(st.power);
    expect(rival?.defense).toBe(st.defense);
    expect(rival?.pos).toEqual(pos);
    expect(rival?.alert).toBeGreaterThan(0);
    expect(r.events.some((e) => e.type === 'DuelStarted' && e.hero === 'rayo')).toBe(true);
    expect(heroes(r.state)).toEqual([]);
    expect(r.state.floorEnemies).toBe(before); // el rival no cuenta para despejar el sector
  });

  it('vencerlo lo recluta y deja un obsequio; no cuenta como baja del sector', () => {
    const s0 = visit(3, 'vendaval', 'umbral', 5);
    const s = choose(s0, kind, 'duelo').state;
    const killedBefore = s.floorKilled;
    const rival = s.enemies.find((e) => e.kind === rivalKind('rayo')) as GameState['enemies'][number];
    rival.hp = 1;
    rival.defense = 0;
    s.player.pos = { x: rival.pos.x - 1, y: rival.pos.y };
    s.player.hp = s.player.maxHp = 999;
    const r = run(s, { type: 'BasicAttack', target: rival.pos });
    expect(r.state.enemies.some((e) => e.kind === rivalKind('rayo'))).toBe(false);
    expect(heroes(r.state)).toEqual(['rayo']);
    expect(r.state.floorKilled).toBe(killedBefore);
    expect(r.events.some((e) => e.type === 'HeroUnlocked' && e.hero === 'rayo')).toBe(true);
    expect(r.events.some((e) => e.type === 'Dialogue' && e.id === `${kind}_ok`)).toBe(true);
    const gifts = r.state.drops.filter((d) => d.pos.x === rival.pos.x && d.pos.y === rival.pos.y).map((d) => d.itemId);
    expect(gifts).toContain('moneda');
    expect(gifts).toContain('esquirla');
  });

  it('no se puede aceptar dos duelos a la vez', () => {
    const s = visit(3, 'vendaval', 'umbral', 5);
    const n = beside(s, kind);
    const opt = npcOptions(n)[0];
    expect(optionBlocker(s, opt)).toBeNull();
    s.enemies.push({ ...(s.enemies[0] ?? ({} as never)), id: 'x', kind: rivalKind('marea') });
    expect(optionBlocker(s, opt)).toBe('Ya hay un duelo en marcha.');
  });

  it('si huyes a otro piso, el duelo queda sin hacer y el héroe sigue sin unirse', () => {
    const s = choose(visit(3, 'vendaval', 'umbral', 5), kind, 'duelo').state;
    const next = applyDebug(s, { kind: 'goto', zone: 'umbral', floor: 4 }).state;
    expect(next.enemies.some((e) => e.kind === rivalKind('rayo'))).toBe(false);
    expect(heroes(next)).toEqual([]);
  });
});

describe('Hito 7.4: liberar (Jūrō)', () => {
  it('cortar las ataduras lo recluta y su PNJ desaparece', () => {
    const s = visit(2, 'vendaval', 'raices', 10);
    const kind = recruitKind('ascua');
    const r = choose(s, kind, 'liberar');
    expect(heroes(r.state)).toEqual(['ascua']);
    expect(r.state.npcs.some((n) => n.kind === kind)).toBe(false);
    expect(r.state.companion?.hero).toBe('ascua'); // Hito 9.6: reclutado en plena misión, y sin compañero, se une en el acto
  });
});

describe('Hito 7.4: entregar algo (Momoka)', () => {
  const kind = recruitKind('piedra');

  it('sin esquirlas ni monedas suficientes no se puede', () => {
    const s = visit(2, 'vendaval', 'raices', 12);
    s.player.coins = 0;
    s.player.shards = 0;
    const n = beside(s, kind);
    for (const o of npcOptions(n)) expect(optionBlocker(s, o)).not.toBeNull();
    const r = applyCommand(s, { type: 'Choose', npcId: n.id, optionId: npcOptions(n)[0].id });
    expect(r.ok).toBe(false);
  });

  it('con esquirlas, las entrega (solo las que pide) y se une', () => {
    const s = visit(2, 'vendaval', 'raices', 12);
    s.player.shards = 5;
    s.player.coins = 10;
    const r = choose(s, kind, 'entrega_1');
    expect(r.state.player.shards).toBe(2);
    expect(r.state.player.coins).toBe(10);
    expect(heroes(r.state)).toEqual(['piedra']);
  });

  it('o con monedas, si ya gastaste las esquirlas', () => {
    const s = visit(2, 'vendaval', 'raices', 12);
    s.player.shards = 0;
    s.player.coins = 55;
    const n = beside(s, kind);
    expect(optionBlocker(s, npcOptions(n)[0])).not.toBeNull();
    expect(optionBlocker(s, npcOptions(n)[1])).toBeNull();
    const r = choose(s, kind, 'entrega_2');
    expect(r.state.player.coins).toBe(15);
    expect(heroes(r.state)).toEqual(['piedra']);
  });
});

describe('Hito 7.4: pagar (Ren), en la aldea', () => {
  /** Vuelve a la aldea con el Umbral ya completado. */
  const afterUmbral = (own: Affinity = 'ascua'): GameState => {
    const s = world(4, own);
    s.world?.cleared.push('umbral');
    return applyDebug(s, { kind: 'goto', zone: null }).state;
  };

  it('no aparece hasta completar el Umbral', () => {
    const s = world(4, 'ascua');
    expect(s.npcs.some((n) => n.kind === recruitKind('vendaval'))).toBe(false);
    const done = afterUmbral();
    const ren = npcOfKind(done, recruitKind('vendaval'));
    expect(ren.pos).toEqual(VISITOR_SPOT);
  });

  it('si juegas con Ren, no está', () => {
    expect(afterUmbral('vendaval').npcs.some((n) => isRecruitKind(n.kind))).toBe(false);
  });

  it('cuesta 30 monedas: sin ellas no se puede y con ellas se paga y se une', () => {
    const s = afterUmbral();
    const n = beside(s, recruitKind('vendaval'));
    s.player.coins = 29;
    expect(optionBlocker(s, npcOptions(n)[0])).not.toBeNull();
    s.player.coins = 100;
    const merchant = npcOfKind(s, 'mercader');
    expect(merchant.stock?.length).toBeGreaterThan(0);
    (merchant.stock as NonNullable<Npc['stock']>)[0].sold = true;
    const r = run(s, { type: 'Choose', npcId: n.id, optionId: 'pago_1' });
    expect(r.state.player.coins).toBe(70);
    expect(heroes(r.state)).toEqual(['vendaval']);
    expect(r.state.npcs.some((x) => x.kind === recruitKind('vendaval'))).toBe(false);
    // Contratarlo no repone el género del mercader (lo ya vendido sigue vendido).
    expect(npcOfKind(r.state, 'mercader').stock?.[0].sold).toBe(true);
    // Y ya aparece en la posada.
    expect(npcOfKind(r.state, VILLAGE_NPCS.posada).offer).toContain(companionOptionId('vendaval'));
  });

  it('si ya lo has conseguido antes (con la depuración), no aparece', () => {
    const s = world(4, 'ascua');
    s.world?.cleared.push('umbral');
    const all = applyDebug(s, { kind: 'unlockHeroes' }).state;
    expect(applyDebug(all, { kind: 'goto', zone: null }).state.npcs.some((n) => isRecruitKind(n.kind))).toBe(false);
  });
});

// ---------- Conjunto ----------

describe('Hito 7.4: de punta a punta', () => {
  it('cuando se consigue a alguien en una zona, se le puede llamar desde la posada al volver', () => {
    let s = visit(6, 'vendaval', 'umbral', 3);
    s = choose(s, recruitKind('marea'), 'charla_3').state;
    expect(s.world?.heroes).toEqual(['marea']);
    expect(s.companion?.hero).toBe('marea'); // Hito 9.6: se une en el acto
    // Vuelve a la aldea (como al completar o caer): conserva lo conseguido.
    s = applyDebug(s, { kind: 'goto', zone: null }).state;
    expect(npcOfKind(s, VILLAGE_NPCS.posada).offer?.[0]).toBe(companionOptionId('marea'));
    expect(npcOfKind(s, VILLAGE_NPCS.posada).offer).not.toContain(rumorOptionId('marea'));
    // En la posada se la puede despedir y volver a llamar.
    s = choose(s, VILLAGE_NPCS.posada, COMPANION_NONE).state;
    expect(s.companion).toBeNull();
    const r = choose(s, VILLAGE_NPCS.posada, companionOptionId('marea'));
    expect(r.state.companion?.hero).toBe('marea');
  });

  it('desbloquear a todos con la depuración los pone en la posada y respeta al que juegas', () => {
    const s = applyDebug(world(1, 'piedra'), { kind: 'unlockHeroes' }).state;
    expect(heroes(s).sort()).toEqual(HERO_IDS.filter((a) => a !== 'piedra').sort());
  });

  it('los números de siempre no cambian: el compañero sigue costando lo mismo', () => {
    expect(BALANCE.companion.floor).toBe(2);
  });
});
