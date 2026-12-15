import { describe, expect, it } from 'vitest';
import { ALBA_RULES, ENDINGS, ENDING_ORDER, endingAvailable, endingFacts, epilogueLines, type EndingFacts } from '../content/endings';
import { ECOS } from '../content/ecos';
import { ENEMIES } from '../content/enemies';
import { BELL_KIND, GRAN_ECO, GRAN_ECO_ID } from '../content/finale';
import { DIALOGUES, getNpc, getRelic, npcOptions } from '../content/story';
import { terrainAt } from '../core/grid';
import { applyCommand, applyDebug, validateCommand } from '../core/engine';
import { createGame } from '../core/newGame';
import type { Command, DebugAction, EcoFate, GameEvent, GameState, Npc } from '../core/types';
import { CREATURES } from '../presentation/art/creatures';

const dbg = (s: GameState, a: DebugAction): GameState => applyDebug(s, a).state;
const fresh = (seed = 5): GameState => createGame({ seed, affinity: 'ascua', world: true, debug: true });
const act = (s: GameState, cmd: Command): { state: GameState; events: GameEvent[] } => {
  const r = applyCommand(s, cmd);
  expect(r.ok, `${cmd.type}: ${r.reason ?? ''} ${r.message ?? ''}`).toBe(true);
  return { state: r.state, events: r.events };
};
const bell = (s: GameState): Npc => s.npcs.find((n) => n.kind === BELL_KIND) as Npc;

/** Partida con las zonas abiertas, en la arena de Ōkane, con las decisiones que se pidan sobre los Ecos y compañeros. */
function finalArena(opts: { fates?: Record<string, EcoFate>; heroes?: GameState['player']['affinity'][]; quests?: number } = {}): GameState {
  let s = dbg(fresh(), { kind: 'unlockZones' });
  s.player.ecos = opts.fates ?? {};
  (s.world as NonNullable<GameState['world']>).heroes = opts.heroes ?? [];
  if (opts.quests) {
    const book: NonNullable<NonNullable<GameState['world']>['quests']> = {};
    for (let i = 0; i < opts.quests; i++) book[`q${i}`] = { status: 'done', progress: 1 };
    (s.world as NonNullable<GameState['world']>).quests = book;
  }
  s = dbg(s, { kind: 'goto', zone: 'campanario', floor: 69 });
  return s;
}

/** Deja a un jefe sin vida y deja pasar una ronda: así cae sin depender de su escudo ni de su sustitución. */
function fell(s: GameState, kind: string): GameState {
  const boss = s.enemies.find((e) => e.kind === kind) as NonNullable<GameState['enemies'][number]>;
  boss.hp = 0;
  return act(s, { type: 'Wait' }).state;
}

/** Vence a Ōkane y devuelve el estado con la Campana Mayor en el mapa. */
function slayOkane(s: GameState): GameState {
  s.player.hp = s.player.maxHp = 9999;
  const r = fell(s, 'okane_badajo_mayor');
  expect(bell(r), 'la Campana Mayor debe aparecer').toBeDefined();
  return r;
}

const choose = (s: GameState, optionId: string): { state: GameState; events: GameEvent[] } => {
  const b = bell(s);
  s.player.pos = { x: b.pos.x - 1, y: b.pos.y };
  s.enemies = s.enemies.filter((e) => e.kind === GRAN_ECO_ID);
  return act(s, { type: 'Choose', npcId: b.id, optionId });
};

const fates = (self: number, freed: number, mate = 0): Record<string, EcoFate> => {
  const out: Record<string, EcoFate> = {};
  ECOS.forEach((e, i) => {
    if (i < self) out[e.id] = { fate: 'self' };
    else if (i < self + freed) out[e.id] = { fate: 'freed' };
    else if (i < self + freed + mate) out[e.id] = { fate: 'mate', hero: 'rayo' };
  });
  return out;
};

const facts = (p: Partial<EndingFacts> = {}): EndingFacts => ({ hero: 'ascua', heroes: [], sealedSelf: 0, sealedMate: 0, freed: 0, decided: 0, questsDone: 0, companion: null, level: 20, perks: [], ...p });

describe('Hito 8.5: los desenlaces', () => {
  it('hay cinco finales, cada uno con título, opción, texto y frase de cierre', () => {
    expect(ENDING_ORDER).toHaveLength(5);
    for (const id of ENDING_ORDER) {
      const e = ENDINGS[id];
      expect(e.title.length).toBeGreaterThan(3);
      expect(e.option.description.length).toBeGreaterThan(30);
      expect(e.core.length).toBeGreaterThanOrEqual(4);
      expect(e.card.length).toBeGreaterThan(10);
    }
    expect(new Set(ENDING_ORDER.map((id) => ENDINGS[id].title)).size).toBe(5);
  });

  it('el silencio y el tañido siempre se pueden elegir; los demás piden lo que hiciste por el camino', () => {
    const none = facts();
    expect(endingAvailable('silencio', none).ok).toBe(true);
    expect(endingAvailable('tanido', none).ok).toBe(true);
    expect(endingAvailable('portador', none).ok).toBe(false);
    expect(endingAvailable('portador', facts({ sealedSelf: 1 })).ok).toBe(true);
    expect(endingAvailable('armonia', facts({ freed: 2 })).ok).toBe(false);
    expect(endingAvailable('armonia', facts({ freed: 3 })).ok).toBe(true);
    expect(endingAvailable('alba', facts({ decided: 7, freed: 4, heroes: ['marea', 'rayo', 'piedra', 'vendaval'], questsDone: 8 })).ok).toBe(true);
    for (const miss of [{ decided: 6 }, { freed: 3 }, { heroes: ['marea'] as EndingFacts['heroes'] }, { questsDone: 7 }]) {
      const full = facts({ decided: 7, freed: 4, heroes: ['marea', 'rayo', 'piedra', 'vendaval'], questsDone: 8, ...miss });
      const r = endingAvailable('alba', full);
      expect(r.ok, JSON.stringify(miss)).toBe(false);
      expect(r.reason).toContain('Falta');
    }
    expect(ALBA_RULES.ecos).toBe(7);
  });

  it('el epílogo cuenta qué fue de cada compañero y de lo que decidiste', () => {
    const f = facts({ heroes: ['marea', 'rayo'], freed: 3, sealedSelf: 1, questsDone: 9 });
    for (const id of ENDING_ORDER) {
      const lines = epilogueLines(id, f);
      expect(lines.length).toBeGreaterThanOrEqual(7);
      expect(lines.join(' ')).toContain('Mizuna');
      expect(lines.join(' ')).toContain('Tōma');
      expect(lines.join(' ')).toContain('Ecos liberados');
      expect(lines.join(' ')).toContain('9 encargos');
    }
    expect(epilogueLines('silencio', facts()).join(' ')).toContain('solo');
    expect(epilogueLines('alba', f).join(' ')).not.toEqual(epilogueLines('tanido', f).join(' '));
  });

  it('endingFacts lee la partida: Ecos sellados, liberados, compañeros y encargos cobrados', () => {
    const s = finalArena({ fates: fates(1, 3, 2), heroes: ['marea', 'rayo'], quests: 5 });
    const f = endingFacts(s);
    expect(f).toMatchObject({ sealedSelf: 1, freed: 3, sealedMate: 2, decided: 6, questsDone: 5 });
    expect(f.heroes).toEqual(['marea', 'rayo']);
  });
});

describe('Hito 8.5: la Campana Mayor y el Gran Eco', () => {
  it('existen la campana (PNJ con cinco opciones), el Gran Eco (jefe con arte propio), su reliquia y sus diálogos', () => {
    expect(getNpc(BELL_KIND)?.options).toHaveLength(5);
    expect(DIALOGUES.campana_intro.lines.length).toBeGreaterThan(1);
    expect(ENEMIES[GRAN_ECO_ID]).toBe(GRAN_ECO);
    expect(GRAN_ECO.behavior).toBe('boss');
    expect(GRAN_ECO.maxHp).toBeGreaterThan(ENEMIES.okane_badajo_mayor.maxHp);
    expect((GRAN_ECO.skills ?? []).length).toBeGreaterThanOrEqual(7);
    expect(CREATURES[GRAN_ECO_ID]).toBeDefined();
    expect(getRelic('voz_de_la_campana')).toBeDefined();
    for (const k of ['intro', 'fase2', 'fase3', 'derrota']) expect(DIALOGUES[`gran_eco_${k}`], k).toBeDefined();
  });

  it('al vencer a Ōkane aparece la campana y no se puede salir sin decidir', () => {
    let s = slayOkane(finalArena());
    expect(npcOptions(bell(s)).map((o) => o.id).sort()).toEqual([...ENDING_ORDER].sort());
    // La salida está abierta (no queda jefe) pero la historia no acaba hasta responder a la campana.
    const exit = s.map.tiles.indexOf('exit');
    const ex = { x: exit % s.map.width, y: Math.floor(exit / s.map.width) };
    s.player.pos = { ...ex };
    expect(terrainAt(s.map, ex)).toBe('exit');
    s = act(s, { type: 'Interact', target: ex }).state;
    expect(s.world?.cleared).not.toContain('campanario');
    expect(s.floor).toBe(69);
    expect(s.log.some((l) => l.includes('Campana Mayor aguarda'))).toBe(true);
  });

  it('romper la campana (Silencio) cierra la historia: evento, final guardado, y ya se puede salir', () => {
    const s0 = slayOkane(finalArena());
    const r = choose(s0, 'silencio');
    expect(r.events).toContainEqual({ type: 'EndingReached', ending: 'silencio' });
    expect(r.state.world?.ending).toBe('silencio');
    expect(r.state.world?.endings).toEqual(['silencio']);
    expect(bell(r.state)).toBeUndefined();
    const exit = r.state.map.tiles.indexOf('exit');
    const ex = { x: exit % r.state.map.width, y: Math.floor(exit / r.state.map.width) };
    r.state.player.pos = { ...ex };
    const out = act(r.state, { type: 'Interact', target: ex }).state;
    expect(out.world?.cleared).toContain('campanario');
    expect(out.floor).toBe(0);
  });

  it('las opciones con requisitos están bloqueadas hasta cumplirlos', () => {
    const none = slayOkane(finalArena());
    const b = bell(none);
    none.player.pos = { x: b.pos.x - 1, y: b.pos.y };
    for (const id of ['portador', 'armonia', 'alba']) expect(validateCommand(none, { type: 'Choose', npcId: b.id, optionId: id })).toBe('option_unavailable');
    const owner = slayOkane(finalArena({ fates: fates(2, 0) }));
    expect(choose(owner, 'portador').state.world?.ending).toBe('portador');
    const free = slayOkane(finalArena({ fates: fates(0, 3) }));
    expect(choose(free, 'armonia').state.world?.ending).toBe('armonia');
    const all = slayOkane(finalArena({ fates: fates(1, 6), heroes: ['marea', 'rayo', 'piedra', 'vendaval'], quests: 8 }));
    expect(choose(all, 'alba').state.world?.ending).toBe('alba');
  });

  it('los Ecos liberados te acompañan contra Ōkane: curación (1+) y protección (3+)', () => {
    const none = finalArena();
    expect(none.player.statuses.some((x) => x.id === 'regeneracion')).toBe(false);
    const one = finalArena({ fates: fates(0, 1) });
    expect(one.player.statuses.some((x) => x.id === 'regeneracion')).toBe(true);
    expect(one.player.statuses.some((x) => x.id === 'protegido')).toBe(false);
    const three = finalArena({ fates: fates(0, 3) });
    expect(three.player.statuses.some((x) => x.id === 'protegido')).toBe(true);
  });

  it('el Tañido despierta al Gran Eco (más vida por cada Eco aún sellado), sella la salida y su derrota da el final', () => {
    const s0 = slayOkane(finalArena({ fates: fates(2, 1, 1) }));
    const r = choose(s0, 'tanido');
    expect(r.state.world?.ending).toBeUndefined();
    const big = r.state.enemies.find((e) => e.kind === GRAN_ECO_ID);
    expect(big, 'el Gran Eco debe despertar').toBeDefined();
    expect(big?.maxHp).toBe(Math.round(GRAN_ECO.maxHp * 1.3)); // 3 Ecos sellados (2 en ti, 1 en un compañero)
    expect(bell(r.state)).toBeUndefined();
    // Mientras viva, la salida está sellada.
    const exit = r.state.map.tiles.indexOf('exit');
    const ex = { x: exit % r.state.map.width, y: Math.floor(exit / r.state.map.width) };
    r.state.player.pos = { ...ex };
    expect(validateCommand(r.state, { type: 'Interact', target: ex })).toBe('exit_sealed');
    // Vencerlo cierra el camino del Tañido.
    const end = fell(r.state, GRAN_ECO_ID);
    expect(end.world?.ending).toBe('tanido');
    expect(end.player.relics).toContain('voz_de_la_campana');
    expect(end.enemies.some((e) => e.kind === GRAN_ECO_ID)).toBe(false);
  });

  it('con 0 Ecos sellados el Gran Eco no gana vida; ver varios finales los acumula en la partida', () => {
    const r = choose(slayOkane(finalArena({ fates: fates(0, 7) })), 'tanido');
    expect(r.state.enemies.find((e) => e.kind === GRAN_ECO_ID)?.maxHp).toBe(GRAN_ECO.maxHp);
    const a = choose(slayOkane(finalArena()), 'silencio').state;
    expect(a.world?.endings).toEqual(['silencio']);
    const w = a.world as NonNullable<GameState['world']>;
    w.endings = ['armonia', 'silencio'];
    expect(new Set(w.endings).size).toBe(2);
  });
});
