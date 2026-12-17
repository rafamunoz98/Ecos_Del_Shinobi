import { describe, expect, it } from 'vitest';
import { ALCHEMIST_KIND } from '../content/alchemy';
import { ENCHANTER_KIND, getCrystalRecipe } from '../content/enchanting';
import { applyCommand, applyDebug, validateCommand, workshopInventory } from '../core/engine';
import { createGame } from '../core/newGame';
import { companionKind } from '../content/allies';
import { newCompanion } from '../content/companions';
import { recruitKind } from '../content/recruits';
import { getWeapon } from '../content/weapons';
import { ZONES, hasWallExit } from '../content/world';
import { FORGE_KIND, generateLevel } from '../dungeon/generator';
import { isWallExit } from '../presentation/art/zonewalls';
import type { Command, Enemy, GameState, HeroId, Npc, WorldState } from '../core/types';
import { attack, makeGame, move, wait } from './helpers';

const hunt = (g: GameState, i: number, at: { x: number; y: number }): Enemy => {
  const e = g.enemies[i];
  e.alert = 12;
  e.lastSeen = { ...at };
  e.hp = e.maxHp = 40;
  e.power = 0;
  return e;
};

describe('Hito 9.6: dos enemigos nunca comparten casilla', () => {
  it('un perseguidor no entra en la casilla donde otro enemigo espera aunque sea su meta', () => {
    // El enemigo A fue a por tu rastro: su meta (donde te vio) está ocupada por B, que no se mueve.
    const s = makeGame(['###########', '#@#.E...E.#', '###########'], (g) => {
      g.enemies[0].pos = { x: 4, y: 1 };
      g.enemies[1].pos = { x: 8, y: 1 };
      hunt(g, 0, { x: 8, y: 1 });
      hunt(g, 1, { x: 8, y: 1 });
      g.enemies[1].aggroRange = 0;
    });
    let cur = s;
    for (let i = 0; i < 12; i++) {
      cur = applyCommand(cur, wait()).state;
      const keys = cur.enemies.filter((e) => e.hp > 0).map((e) => `${e.pos.x},${e.pos.y}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe('Hito 9.6: emboscada tras una puerta', () => {
  const doorRoom = ['##########', '#.@+.E...#', '##########'];
  const openRoom = ['##########', '#.@..E...#', '##########'];

  it('el enemigo que va tras tu rastro y cruza la puerta sin verte recibe un golpe furtivo', () => {
    let s = makeGame(doorRoom, (g) => {
      hunt(g, 0, { x: 2, y: 1 });
      g.enemies[0].pos = { x: 5, y: 1 };
    });
    s = applyCommand(s, wait()).state; // (4,1): la puerta le tapa la vista
    s = applyCommand(s, wait()).state; // entra en la puerta, pegado a ti
    expect(s.enemies[0].pos).toEqual({ x: 3, y: 1 });
    expect(s.enemies[0].unseen).toBe(true);
    const r = applyCommand(s, attack({ x: 3, y: 1 }));
    expect(r.events.some((e) => e.type === 'SneakAttack')).toBe(true);
  });

  it('sin nada de por medio te ve venir y el golpe es normal', () => {
    let s = makeGame(openRoom, (g) => {
      hunt(g, 0, { x: 2, y: 1 });
      g.enemies[0].pos = { x: 5, y: 1 };
    });
    s = applyCommand(s, wait()).state;
    s = applyCommand(s, wait()).state;
    const r = applyCommand(s, attack({ x: s.enemies[0].pos.x, y: 1 }));
    expect(r.events.some((e) => e.type === 'SneakAttack')).toBe(false);
  });

  it('el golpe furtivo solo vale una vez: tras recibirlo, el enemigo ya sabe de ti', () => {
    let s = makeGame(doorRoom, (g) => {
      hunt(g, 0, { x: 2, y: 1 });
      g.enemies[0].pos = { x: 5, y: 1 };
    });
    s = applyCommand(s, wait()).state;
    s = applyCommand(s, wait()).state;
    const first = applyCommand(s, attack({ x: 3, y: 1 }));
    expect(first.events.some((e) => e.type === 'SneakAttack')).toBe(true);
    const second = applyCommand(first.state, attack({ x: 3, y: 1 }));
    expect(second.events.some((e) => e.type === 'SneakAttack')).toBe(false);
  });
});

// ---------- Tirar objetos ----------

describe('Hito 9.6: tirar cosas de la mochila', () => {
  const room = ['#######', '#@....#', '#######'];
  const withItems = (tweak?: (g: GameState) => void): GameState =>
    makeGame(room, (g) => {
      g.player.inventory = { 'pocion:sanacion': 3, 'ing:hierba_vital': 5 };
      tweak?.(g);
    });

  it('tira una unidad o la pila entera, gasta un turno y queda en el suelo bajo tus pies', () => {
    const g = withItems();
    const one = applyCommand(g, { type: 'Drop', itemId: 'pocion:sanacion', count: 1 });
    expect(one.ok).toBe(true);
    expect(one.state.player.inventory['pocion:sanacion']).toBe(2);
    expect(one.state.drops.find((d) => d.itemId === 'pocion:sanacion')).toMatchObject({ count: 1, pos: { x: 1, y: 1 } });
    expect(one.events.some((e) => e.type === 'ItemDropped')).toBe(true);
    expect(one.state.turn).toBe(g.turn + 1);
    const all = applyCommand(g, { type: 'Drop', itemId: 'ing:hierba_vital' });
    expect(all.state.player.inventory['ing:hierba_vital']).toBeUndefined();
    expect(all.state.drops.find((d) => d.itemId === 'ing:hierba_vital')?.count).toBe(5);
  });

  it('no lo recoge al instante, pero sí al volver a pisar la casilla', () => {
    let g = applyCommand(withItems(), { type: 'Drop', itemId: 'pocion:sanacion', count: 2 }).state;
    g = applyCommand(g, wait()).state;
    expect(g.player.inventory['pocion:sanacion']).toBe(1);
    g = applyCommand(g, move(1, 0)).state;
    g = applyCommand(g, move(-1, 0)).state;
    expect(g.player.inventory['pocion:sanacion']).toBe(3);
    expect(g.drops.some((d) => d.itemId === 'pocion:sanacion')).toBe(false);
  });

  it('libera huecos de la mochila', () => {
    const g = withItems((s) => (s.player.inventory = { 'mat:carbon_vivo': 10 }));
    const used = (st: GameState) => Object.keys(st.player.inventory).length;
    const r = applyCommand(g, { type: 'Drop', itemId: 'mat:carbon_vivo', count: 10 });
    expect(used(r.state)).toBe(0);
  });

  it('se puede tirar equipo que no llevas puesto, pero no el puesto ni monedas, esquirlas o llaves', () => {
    const g = withItems((s) => {
      s.player.weapons = ['hoja_afilada', 'latigo_de_cadena'];
      s.player.equipment.weapon = 'hoja_afilada';
      s.player.coins = 50;
    });
    expect(validateCommand(g, { type: 'Drop', itemId: 'latigo_de_cadena' })).toBeNull();
    expect(validateCommand(g, { type: 'Drop', itemId: 'hoja_afilada' })).toBe('already_equipped');
    expect(validateCommand(g, { type: 'Drop', itemId: 'moneda' })).toBe('cannot_drop');
    expect(validateCommand(g, { type: 'Drop', itemId: 'esquirla' })).toBe('cannot_drop');
    expect(validateCommand(g, { type: 'Drop', itemId: 'llave_hierro' })).toBe('cannot_drop');
    expect(validateCommand(g, { type: 'Drop', itemId: 'pocion:veneno' })).toBe('no_item');
    const r = applyCommand(g, { type: 'Drop', itemId: 'latigo_de_cadena' });
    expect(r.state.player.weapons).toEqual(['hoja_afilada']);
    const back = applyCommand(applyCommand(applyCommand(r.state, wait()).state, move(1, 0)).state, move(-1, 0)).state;
    expect(back.player.weapons).toContain('latigo_de_cadena');
  });

  it('en la aldea no se tira nada (para eso está el baúl)', () => {
    const g = withItems((s) => {
      s.floor = 0;
      s.world = emptyWorld();
    });
    expect(validateCommand(g, { type: 'Drop', itemId: 'pocion:sanacion' })).toBe('cannot_drop');
  });
});

// ---------- Sin mesas de forja en la mazmorra y fabricar con el baúl ----------

const emptyWorld = (): WorldState => ({ zone: null, unlocked: ['umbral'], cleared: [], incursions: {}, defeats: 0, heroes: [], chest: { weapons: [], armors: [], trinkets: [], items: {} }, quests: [], perks: [], ending: null, endings: [], recipes: [] } as unknown as WorldState);

/** Un taller de aldea (suelo 0, con mundo) con el baúl y la mochila a medida. */
const taller = (kind: string, pack: Record<string, number>, chest: Record<string, number>): GameState =>
  makeGame(['#########', '#@Z.....#', '#.......#', '#########'], (g) => {
    g.floor = 0;
    g.world = emptyWorld();
    g.world.chest.items = { ...chest };
    g.player.inventory = { ...pack };
    g.player.coins = 1000;
    g.npcs.push({ id: 'npc-t', kind, pos: { x: 2, y: 1 }, used: false } as Npc);
  });

describe('Hito 9.6: fabricar con lo que hay en el baúl', () => {
  it('el taller cuenta mochila y baúl en la aldea, pero solo la mochila fuera de ella', () => {
    const g = taller(ENCHANTER_KIND, { 'mat:carbon_vivo': 2 }, { 'mat:carbon_vivo': 3 });
    expect(workshopInventory(g)['mat:carbon_vivo']).toBe(5);
    const out = { ...g, floor: 3 };
    expect(workshopInventory(out)['mat:carbon_vivo']).toBe(2);
  });

  it('Kohaku talla un cristal con materiales que solo están en el baúl, y los gasta de allí', () => {
    const rec = getCrystalRecipe('cri:llama')!;
    const g = taller(ENCHANTER_KIND, {}, { ...rec.needs });
    const cmd: Command = { type: 'CraftCrystal', npcId: 'npc-t', crystalId: 'cri:llama' };
    expect(validateCommand(g, cmd)).toBeNull();
    const r = applyCommand(g, cmd);
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory['cri:llama']).toBe(1);
    for (const id of Object.keys(rec.needs)) expect(r.state.world!.chest.items[id] ?? 0).toBe(0);
    // La misma tallista, fuera de la aldea, no ve el baúl.
    expect(validateCommand({ ...g, floor: 3 }, cmd)).toBe('missing_materials');
  });

  it('Ginjirō enseña una receta y prepara pociones con ingredientes del baúl y de la mochila a la vez', () => {
    // sanación: 3 hierbas vitales de muestra; preparar: 2 hierbas + 1 frasco por poción.
    let g = taller(ALCHEMIST_KIND, { 'ing:hierba_vital': 1 }, { 'ing:hierba_vital': 2 });
    const learn = applyCommand(g, { type: 'LearnRecipe', npcId: 'npc-t', recipeId: 'p_sanacion' });
    expect(learn.ok).toBe(true);
    g = learn.state;
    expect((g.player.inventory['ing:hierba_vital'] ?? 0) + (g.world!.chest.items['ing:hierba_vital'] ?? 0)).toBe(0);
    g.world!.chest.items = { 'ing:hierba_vital': 4, 'ing:frasco': 2 };
    g.player.inventory = {};
    const brew = applyCommand(g, { type: 'Brew', npcId: 'npc-t', recipeId: 'p_sanacion', count: 2 });
    expect(brew.ok).toBe(true);
    expect(brew.state.player.inventory['pocion:sanacion']).toBe(2);
    expect(brew.state.world!.chest.items['ing:hierba_vital'] ?? 0).toBe(0);
    expect(brew.state.world!.chest.items['ing:frasco'] ?? 0).toBe(0);
  });

  it('primero gasta de la mochila y solo el resto del baúl', () => {
    let g = taller(ALCHEMIST_KIND, { 'ing:hierba_vital': 3 }, { 'ing:hierba_vital': 5, 'ing:frasco': 1 });
    g = applyCommand(g, { type: 'LearnRecipe', npcId: 'npc-t', recipeId: 'p_sanacion' }).state; // 3 de muestra: sale de la mochila
    expect(g.player.inventory['ing:hierba_vital'] ?? 0).toBe(0);
    expect(g.world!.chest.items['ing:hierba_vital']).toBe(5);
    g.player.inventory = { 'ing:hierba_vital': 1 };
    const r = applyCommand(g, { type: 'Brew', npcId: 'npc-t', recipeId: 'p_sanacion' }); // 2 hierbas: 1 de la mochila y 1 del baúl
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory['ing:hierba_vital'] ?? 0).toBe(0);
    expect(r.state.world!.chest.items['ing:hierba_vital']).toBe(4);
  });

  it('en la mazmorra el baúl no cuenta', () => {
    const g = taller(ALCHEMIST_KIND, {}, { 'ing:hierba_vital': 9, 'ing:frasco': 9 });
    g.world!.recipes = ['p_sanacion'];
    g.floor = 2; // lejos de la aldea
    expect(validateCommand(g, { type: 'Brew', npcId: 'npc-t', recipeId: 'p_sanacion' })).toBe('missing_materials');
  });

  it('la forja fabrica con materiales del baúl', () => {
    const g = taller(FORGE_KIND, {}, {});
    // Cualquier receta de forja del primer tramo: con el baúl lleno de lo que pide, debe poder fabricarse.
    return import('../content/crafting').then(({ RECIPES }) => {
      const r = RECIPES.find((x) => !x.relic)!;
      g.world!.chest.items = { ...r.needs };
      g.player.coins = r.coins + 10;
      expect(validateCommand(g, { type: 'Craft', npcId: 'npc-t', recipeId: r.id })).toBeNull();
      const done = applyCommand(g, { type: 'Craft', npcId: 'npc-t', recipeId: r.id });
      expect(done.ok).toBe(true);
      expect(Object.values(done.state.world!.chest.items).every((n) => n === 0 || n === undefined)).toBe(true);
    });
  });
});

// ---------- Salidas de bosque y cofres centrados ----------

describe('Hito 9.6: salidas en pared y cofres en el centro', () => {
  it('las zonas naturales (bosque, raíces, marea, cumbre) piden siempre una salida en la pared; las demás, no', () => {
    const natural = ZONES.filter((z) => hasWallExit(z)).map((z) => z.id);
    expect(natural).toEqual(expect.arrayContaining(['umbral', 'raices']));
    expect(natural.length).toBeGreaterThanOrEqual(3);
    expect(ZONES.some((z) => !hasWallExit(z))).toBe(true);
  });

  it('con wallExit la salida es siempre un hueco en la pared (nunca una escalera en medio de la sala)', () => {
    for (let seed = 1; seed <= 120; seed++) {
      for (const floor of [1, 2, 3, 4, 5]) {
        const lv = generateLevel({ seed, floor, wallExit: true });
        expect(isWallExit(lv.map, lv.exit.x, lv.exit.y), `semilla ${seed} sector ${floor}`).toBe(true);
      }
    }
  });

  it('sin wallExit sigue habiendo escaleras en medio de la sala en una parte de los sectores', () => {
    let mid = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const lv = generateLevel({ seed, floor: 2 });
      if (!isWallExit(lv.map, lv.exit.x, lv.exit.y)) mid++;
    }
    expect(mid).toBeGreaterThan(5);
  });

  it('ningún cofre toca una pared ni la boca de un pasillo: están en el interior de la sala', () => {
    for (let seed = 1; seed <= 80; seed++) {
      for (const floor of [1, 2, 3, 4, 5, 7]) {
        const lv = generateLevel({ seed, floor });
        for (const ch of lv.chests) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const t = lv.map.tiles[(ch.pos.y + dy) * lv.map.width + ch.pos.x + dx];
              expect(t === 'wall' || t === 'cracked' || t === 'secret', `semilla ${seed} sector ${floor} cofre ${ch.id}`).toBe(false);
            }
          }
        }
      }
    }
  });
});

// ---------- Reclutar en plena misión: te acompaña o te pregunta si sustituye a tu compañero ----------

describe('Hito 9.6: reclutar en misión', () => {
  const recruitScene = (companion: HeroId | null): GameState => {
    const g = createGame({ seed: 3, affinity: 'vendaval', world: true });
    const s = applyDebug(g, { kind: 'goto', zone: 'umbral', floor: 3 }).state;
    if (companion) {
      s.world?.heroes.push(companion);
      s.companion = newCompanion(companion, s.player.level);
    }
    const n = s.npcs.find((x) => x.kind === recruitKind('marea'));
    if (!n) throw new Error('No hay Mizuna en el sector 3');
    s.player.pos = { x: n.pos.x - 1, y: n.pos.y };
    // La charla correcta: la que convence (misma que en Hito 7.4).
    return s;
  };
  const talkWin = (s: GameState): ReturnType<typeof applyCommand> => {
    const n = s.npcs.find((x) => x.kind === recruitKind('marea')) as Npc;
    return applyCommand(s, { type: 'Choose', npcId: n.id, optionId: 'charla_3' });
  };

  it('sin compañero, el recién reclutado se une al instante', () => {
    const r = talkWin(recruitScene(null));
    expect(r.ok).toBe(true);
    expect(r.state.pick).toBeNull();
    expect(r.state.companion?.hero).toBe('marea');
    expect(r.state.allies.some((a) => a.companion)).toBe(true);
    expect(r.events.some((e) => e.type === 'CompanionJoined' && e.affinity === 'marea')).toBe(true);
    expect(r.state.world?.heroes).toContain('marea');
  });

  it('con compañero, se te pregunta: el actual no se toca hasta que respondes y no se puede hacer otra cosa mientras', () => {
    const r = talkWin(recruitScene('rayo'));
    expect(r.state.pick).toEqual({ kind: 'recruit', hero: 'marea', options: ['replace', 'wait'] });
    expect(r.state.companion?.hero).toBe('rayo');
    expect(r.state.world?.heroes).toContain('marea');
    expect(validateCommand(r.state, wait())).toBe('pick_pending');
    expect(validateCommand(r.state, { type: 'Pick', choice: 'otra' })).toBe('not_offered');
  });

  it('«Seguir con mi compañero»: el reclutado espera en la posada y todo sigue igual', () => {
    const r = talkWin(recruitScene('rayo'));
    const turn = r.state.turn;
    const allies = r.state.allies.length;
    const a = applyCommand(r.state, { type: 'Pick', choice: 'wait' });
    expect(a.ok).toBe(true);
    expect(a.state.pick).toBeNull();
    expect(a.state.companion?.hero).toBe('rayo');
    expect(a.state.allies).toHaveLength(allies);
    expect(a.state.turn).toBe(turn); // responder no gasta turno
  });

  it('«Que venga el nuevo»: sustituye al compañero y este deja su equipo en el baúl de la aldea', () => {
    const s0 = recruitScene('rayo');
    const sword = 'latigo_de_cadena';
    expect(getWeapon(sword)).toBeDefined();
    if (s0.companion) s0.companion.equipment.weapon = sword;
    const r = talkWin(s0);
    const a = applyCommand(r.state, { type: 'Pick', choice: 'replace' });
    expect(a.ok).toBe(true);
    expect(a.state.pick).toBeNull();
    expect(a.state.companion?.hero).toBe('marea');
    const mates = a.state.allies.filter((x) => x.companion);
    expect(mates).toHaveLength(1);
    expect(mates[0].kind).toBe(companionKind('marea'));
    expect(a.state.world?.chest.weapons).toContain(sword);
    expect(a.events.some((e) => e.type === 'CompanionJoined' && e.affinity === 'marea')).toBe(true);
  });

  it('el estado con la decisión pendiente sobrevive a un guardado en JSON', () => {
    const r = talkWin(recruitScene('rayo'));
    const back = JSON.parse(JSON.stringify(r.state)) as GameState;
    const a = applyCommand(back, { type: 'Pick', choice: 'replace' });
    expect(a.ok).toBe(true);
    expect(a.state.companion?.hero).toBe('marea');
  });
});
