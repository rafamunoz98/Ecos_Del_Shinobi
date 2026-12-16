import { describe, expect, it } from 'vitest';
import { ALCHEMIST_KIND, ALCHEMY_RECIPES, ALCHEMY_SHOP, BATCH_MAX, alchemyIsConsistent, canLearn, getAlchemyRecipe, learnLines, maxBatch } from '../content/alchemy';
import { POTIONS, SCROLLS } from '../content/arcana';
import { itemValue } from '../content/bags';
import { MATERIALS } from '../content/crafting';
import { ENEMIES } from '../content/enemies';
import { INGREDIENT_LIST, INGREDIENTS, ING_PREFIX, rollIngredient } from '../content/ingredients';
import { slotKindOf } from '../content/bags';
import { applyCommand } from '../core/engine';
import { loadOf, roomFor, slotsFor } from '../core/inventory';
import { createEnemy } from '../dungeon/spawn';
import { villageLevel } from '../dungeon/village';
import { hasIcon } from '../presentation/art/icons';
import type { Command, GameState, Npc, WorldState } from '../core/types';
import { attack, makeGame } from './helpers';

const emptyWorld = (): WorldState => ({ zone: null, unlocked: ['umbral'], cleared: [], incursions: {}, defeats: 0, heroes: [], chest: { weapons: [], armors: [], trinkets: [], items: {} }, quests: {}, perks: [] });

const botica = (tweak?: (g: GameState) => void): GameState =>
  makeGame(['#########', '#@Z.....#', '#.......#', '#########'], (g) => {
    g.world = emptyWorld();
    g.player.inventory = {};
    g.player.coins = 1000;
    g.npcs.push({ id: 'npc-z', kind: ALCHEMIST_KIND, pos: { x: 2, y: 1 }, used: false } as Npc);
    tweak?.(g);
  });

const run = (g: GameState, cmd: Command) => applyCommand(g, cmd);
const learn = (g: GameState, id: string) => run(g, { type: 'LearnRecipe', npcId: 'npc-z', recipeId: id });
const brew = (g: GameState, id: string, count?: number) => run(g, { type: 'Brew', npcId: 'npc-z', recipeId: id, count });

describe('Hito 9.3: ingredientes', () => {
  it('cada ingrediente es un material sin tramo con icono, valor y hueco de materiales', () => {
    expect(INGREDIENT_LIST.length).toBeGreaterThanOrEqual(12);
    for (const i of INGREDIENT_LIST) {
      expect(i.id.startsWith(ING_PREFIX), i.id).toBe(true);
      expect(MATERIALS[i.id], i.id).toBe(i);
      expect(i.tier).toBe(0);
      expect(hasIcon(i.id), i.id).toBe(true);
      expect(itemValue(i.id), i.id).toBeGreaterThan(0);
      expect(slotKindOf(i.id), i.id).toBe('material');
    }
  });

  it('los ingredientes se apilan de 20 en 20 (un material corriente, de 10 en 10)', () => {
    expect(slotsFor('ing:hierba_vital', 20)).toBe(1);
    expect(slotsFor('ing:hierba_vital', 21)).toBe(2);
    expect(slotsFor('mat:carbon_vivo', 21)).toBe(3);
    const g = makeGame(['#####', '#@..#', '#####'], (s) => (s.player.inventory = { 'ing:mota_de_kiro': 15 }));
    expect(loadOf(g.player).used.material).toBe(1);
    expect(roomFor(g.player, 'ing:mota_de_kiro', 999)).toBe(5 + 20 * 11);
  });

  it('hay una mota por afinidad y los contenedores se compran, no se encuentran', () => {
    const affs = INGREDIENT_LIST.map((i) => i.affinity).filter(Boolean);
    expect(new Set(affs)).toEqual(new Set(['ascua', 'marea', 'vendaval', 'piedra', 'rayo']));
    expect(ALCHEMY_SHOP.map((s) => s.itemId).sort()).toEqual(['ing:frasco', 'ing:papiro', 'ing:tinta']);
    for (const s of ALCHEMY_SHOP) expect(INGREDIENTS[s.itemId].weight).toBe(0);
  });

  it('las tiradas nunca dan frascos, papiro ni tinta y los enemigos con afinidad sueltan sobre todo su mota', () => {
    const seen = new Set<string>();
    let motes = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      const id = rollIngredient((i + 0.5) / N, 'rayo');
      seen.add(id);
      if (id === 'ing:mota_de_chispa') motes++;
    }
    for (const forbidden of ['ing:frasco', 'ing:papiro', 'ing:tinta']) expect(seen.has(forbidden)).toBe(false);
    expect(motes / N).toBeGreaterThan(0.65);
    expect(motes / N).toBeLessThan(0.8);
    expect(rollIngredient(0.2)).toBe(INGREDIENT_LIST.filter((i) => i.weight > 0)[0].id);
    const neutral = new Set(Array.from({ length: 400 }, (_, i) => rollIngredient((i + 0.5) / 400)));
    expect(neutral.size).toBe(INGREDIENT_LIST.filter((i) => i.weight > 0).length);
  });
});

describe('Hito 9.3: recetas', () => {
  it('el contenido es coherente: resultados, ingredientes, encargos y zonas existen', () => {
    expect(alchemyIsConsistent()).toEqual([]);
  });

  it('hay recetas de pociones, de pergaminos y de lanzables, y no se pueden fabricar las de campaña', () => {
    const results = ALCHEMY_RECIPES.map((r) => r.result);
    expect(results.filter((r) => r.startsWith('pocion:')).length).toBeGreaterThanOrEqual(10);
    expect(results.filter((r) => r.startsWith('pergamino:')).length).toBeGreaterThanOrEqual(9);
    for (const hostile of ['pocion:veneno', 'pocion:niebla_oscura', 'pocion:ignea', 'pocion:estridente']) expect(results).toContain(hostile);
    for (const banned of ['pocion:fuerza', 'pergamino:refuerzo', 'pergamino:estruendo']) expect(results).not.toContain(banned);
    for (const r of ALCHEMY_RECIPES) expect(Object.hasOwn(POTIONS, r.result.slice(7)) || Object.hasOwn(SCROLLS, r.result.slice(10)), r.id).toBe(true);
  });

  it('las pociones piden un frasco y los pergaminos, papiro y tinta', () => {
    for (const r of ALCHEMY_RECIPES) {
      if (r.kind === 'potion') expect(r.needs['ing:frasco'], r.id).toBeGreaterThanOrEqual(1);
      else {
        expect(r.needs['ing:papiro'], r.id).toBeGreaterThanOrEqual(1);
        expect(r.needs['ing:tinta'], r.id).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('se aprende de cuatro maneras: dinero, entrega de ingredientes, encargo cobrado y zona despejada', () => {
    const kinds = new Set<string>();
    for (const r of ALCHEMY_RECIPES) for (const k of Object.keys(r.learn)) kinds.add(k);
    expect(kinds).toEqual(new Set(['coins', 'deliver', 'quest', 'zone']));
  });

  it('lo que cuesta preparar sale más barato que comprar el resultado (si no, no merece la pena)', () => {
    for (const r of ALCHEMY_RECIPES) {
      const raw = Object.entries(r.needs).reduce((n, [id, k]) => n + itemValue(id) * k, 0) + r.coins;
      const arcana = POTIONS[r.result.slice(7)] ?? SCROLLS[r.result.slice(10)];
      expect(raw, r.id).toBeLessThanOrEqual(arcana.price * 1.9);
    }
  });
});

describe('Hito 9.3: Ginjirō en la aldea', () => {
  it('vive junto a la plaza y se llega hasta él', () => {
    const lv = villageLevel();
    const g = lv.npcs.find((n) => n.kind === ALCHEMIST_KIND);
    expect(g?.pos).toEqual({ x: 17, y: 14 });
    const walkable = (x: number, y: number): boolean => lv.map.tiles[y * lv.map.width + x] === 'floor';
    expect([[16, 14], [18, 14], [17, 15], [17, 13]].some(([x, y]) => walkable(x, y))).toBe(true);
  });

  it('hablarle abre la botica (NpcTalked)', () => {
    const g = botica();
    const r = applyCommand(g, { type: 'Interact', target: { x: 2, y: 1 } });
    expect(r.ok).toBe(true);
    expect(r.events.some((e) => e.type === 'NpcTalked')).toBe(true);
  });
});

describe('Hito 9.3: aprender recetas', () => {
  it('con una entrega: se gastan los ingredientes, queda aprendida y se reconoce el efecto', () => {
    const g = botica((s) => {
      s.player.inventory = { 'ing:hierba_vital': 5 };
      s.player.known = [];
    });
    const r = learn(g, 'p_sanacion');
    expect(r.ok).toBe(true);
    expect(r.state.world?.recipes).toEqual(['p_sanacion']);
    expect(r.state.player.inventory['ing:hierba_vital']).toBe(2);
    expect(r.state.player.known).toContain('pocion:sanacion');
    expect(r.events.some((e) => e.type === 'RecipeLearned')).toBe(true);
  });

  it('con dinero: se cobra; sin él, no se aprende', () => {
    const rich = learn(botica(), 'p_veneno');
    expect(rich.ok).toBe(true);
    expect(rich.state.player.coins).toBe(1000 - 20);
    const poor = learn(botica((s) => (s.player.coins = 5)), 'p_veneno');
    expect(poor.ok).toBe(false);
    expect(poor.state.player.coins).toBe(5);
    expect(poor.state.world?.recipes ?? []).toEqual([]);
  });

  it('pide dinero Y entrega a la vez cuando la receta lo exige', () => {
    const r = getAlchemyRecipe('p_kiro_mayor');
    expect(r?.learn.coins).toBeGreaterThan(0);
    expect(Object.keys(r?.learn.deliver ?? {})).toEqual(['ing:mota_de_kiro']);
    expect(learn(botica((s) => (s.player.inventory = { 'ing:mota_de_kiro': 2 })), 'p_kiro_mayor').ok).toBe(false);
    const ok = learn(botica((s) => (s.player.inventory = { 'ing:mota_de_kiro': 3 })), 'p_kiro_mayor');
    expect(ok.ok).toBe(true);
    expect(ok.state.player.inventory['ing:mota_de_kiro']).toBeUndefined();
    expect(ok.state.player.coins).toBe(1000 - (r?.learn.coins ?? 0));
  });

  it('con un encargo del tablón: hasta que no se cobra, Ginjirō no enseña (y el encargo no se gasta)', () => {
    const before = learn(botica(), 'p_regeneracion');
    expect(before.ok).toBe(false);
    const g = botica((s) => {
      (s.world as WorldState).quests = { q_savia_herbolaria: { status: 'ready', progress: 3 } };
    });
    expect(learn(g, 'p_regeneracion').ok).toBe(false);
    const done = botica((s) => {
      (s.world as WorldState).quests = { q_savia_herbolaria: { status: 'done', progress: 3 } };
    });
    const r = learn(done, 'p_regeneracion');
    expect(r.ok).toBe(true);
    expect(r.state.world?.quests?.q_savia_herbolaria.status).toBe('done');
  });

  it('con una zona despejada', () => {
    expect(learn(botica(), 's_genjutsu').ok).toBe(false);
    const g = botica((s) => ((s.world as WorldState).cleared = ['raices']));
    const r = learn(g, 's_genjutsu');
    expect(r.ok).toBe(true);
    expect(r.state.player.coins).toBe(1000 - (getAlchemyRecipe('s_genjutsu')?.learn.coins ?? 0));
  });

  it('no se aprende dos veces, ni una receta que no existe, ni lejos de Ginjirō', () => {
    const g = botica();
    const once = learn(g, 'p_veneno');
    expect(learn(once.state, 'p_veneno').ok).toBe(false);
    expect(learn(g, 'p_nada').ok).toBe(false);
    const far = botica((s) => (s.player.pos = { x: 6, y: 2 }));
    expect(learn(far, 'p_veneno').ok).toBe(false);
  });

  it('las líneas de petición cuentan el progreso', () => {
    const r = getAlchemyRecipe('p_piel_roca');
    const lines = learnLines(r as NonNullable<typeof r>, { inventory: { 'ing:mota_de_roca': 1 }, coins: 100 }, emptyWorld());
    expect(lines.find((l) => l.label.includes('Mota de roca'))?.label).toContain('(1/3)');
    expect(lines.find((l) => l.label.includes('monedas'))?.met).toBe(true);
    expect(canLearn(r as NonNullable<typeof r>, { inventory: { 'ing:mota_de_roca': 1 }, coins: 100 }, emptyWorld())).toBe(false);
    expect(canLearn(r as NonNullable<typeof r>, { inventory: { 'ing:mota_de_roca': 3 }, coins: 100 }, emptyWorld())).toBe(true);
  });
});

describe('Hito 9.3: preparar', () => {
  const learned = (tweak?: (g: GameState) => void): GameState =>
    botica((g) => {
      (g.world as WorldState).recipes = ['p_sanacion', 's_cartografia', 'p_ignea'];
      tweak?.(g);
    });

  it('sin saber la receta no se prepara', () => {
    const g = botica((s) => (s.player.inventory = { 'ing:hierba_vital': 4, 'ing:frasco': 2 }));
    expect(brew(g, 'p_sanacion').ok).toBe(false);
  });

  it('gasta ingredientes y monedas y da la poción, ya reconocida', () => {
    const g = learned((s) => {
      s.player.inventory = { 'ing:hierba_vital': 4, 'ing:frasco': 3 };
      s.player.known = [];
    });
    const r = brew(g, 'p_sanacion');
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory).toEqual({ 'ing:hierba_vital': 2, 'ing:frasco': 2, 'pocion:sanacion': 1 });
    expect(r.state.player.coins).toBe(1000 - 3);
    expect(r.state.player.known).toContain('pocion:sanacion');
    expect(r.events.find((e) => e.type === 'Brewed')).toMatchObject({ itemId: 'pocion:sanacion', count: 1 });
  });

  it('prepara varias de una vez (hasta el máximo) y comprueba que haya para todas', () => {
    const g = learned((s) => (s.player.inventory = { 'ing:hierba_vital': 20, 'ing:frasco': 20 }));
    const r = brew(g, 'p_sanacion', 3);
    expect(r.state.player.inventory['pocion:sanacion']).toBe(3);
    expect(r.state.player.inventory['ing:hierba_vital']).toBe(14);
    expect(brew(learned((s) => (s.player.inventory = { 'ing:hierba_vital': 5, 'ing:frasco': 5 })), 'p_sanacion', 3).ok).toBe(false);
    // Más del máximo se recorta al máximo.
    const many = brew(g, 'p_sanacion', 99);
    expect(many.state.player.inventory['pocion:sanacion']).toBe(BATCH_MAX);
  });

  it('un pergamino pide papiro, tinta y una mota', () => {
    const g = learned((s) => (s.player.inventory = { 'ing:papiro': 1, 'ing:tinta': 1, 'ing:mota_de_brisa': 1 }));
    const r = brew(g, 's_cartografia');
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory).toEqual({ 'pergamino:cartografia': 1 });
    expect(brew(learned((s) => (s.player.inventory = { 'ing:papiro': 1, 'ing:mota_de_brisa': 1 })), 's_cartografia').ok).toBe(false);
  });

  it('sin monedas no se prepara', () => {
    const g = learned((s) => {
      s.player.inventory = { 'ing:hierba_vital': 4, 'ing:frasco': 3 };
      s.player.coins = 2;
    });
    expect(brew(g, 'p_sanacion').ok).toBe(false);
  });

  it('con la mochila llena no cabe: se avisa y no se gasta nada', () => {
    const g = learned((s) => {
      // 12 huecos comunes: 11 de pociones/pergaminos distintos, uno de hierbas y uno de frascos no caben todos; llenamos los de pociones.
      s.player.inventory = { 'ing:hierba_vital': 2, 'ing:frasco': 1 };
      for (let i = 0; i < 12; i++) s.player.inventory[`pocion:relleno${i}`] = 4;
    });
    expect(roomFor(g.player, 'pocion:sanacion', 1)).toBe(0);
    const r = brew(g, 'p_sanacion');
    expect(r.ok).toBe(false);
    expect(r.state.player.inventory['ing:hierba_vital']).toBe(2);
  });

  it('maxBatch cuenta ingredientes y monedas', () => {
    const r = getAlchemyRecipe('p_sanacion') as NonNullable<ReturnType<typeof getAlchemyRecipe>>;
    expect(maxBatch(r, { inventory: { 'ing:hierba_vital': 5, 'ing:frasco': 9 }, coins: 99 })).toBe(2);
    expect(maxBatch(r, { inventory: { 'ing:hierba_vital': 50, 'ing:frasco': 50 }, coins: 99 })).toBe(BATCH_MAX);
    expect(maxBatch(r, { inventory: { 'ing:hierba_vital': 50, 'ing:frasco': 50 }, coins: 6 })).toBe(2);
    expect(maxBatch(r, { inventory: {}, coins: 99 })).toBe(0);
  });

  it('una poción preparada se bebe y funciona como cualquier otra', () => {
    const g = learned((s) => {
      s.player.inventory = { 'ing:hierba_vital': 2, 'ing:frasco': 1 };
      s.player.hp = 3;
    });
    const made = brew(g, 'p_sanacion').state;
    const r = run(made, { type: 'UseItem', itemId: 'pocion:sanacion' });
    expect(r.ok).toBe(true);
    expect(r.state.player.hp).toBeGreaterThan(3);
  });
});

describe('Hito 9.3: provisiones', () => {
  it('se compran frascos, papiro y tinta; el resto no se vende', () => {
    const g = botica();
    const r = run(g, { type: 'BuyIngredient', npcId: 'npc-z', itemId: 'ing:frasco', count: 5 });
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory['ing:frasco']).toBe(5);
    expect(r.state.player.coins).toBe(1000 - 10);
    expect(run(g, { type: 'BuyIngredient', npcId: 'npc-z', itemId: 'ing:hierba_vital' }).ok).toBe(false);
    expect(run(botica((s) => (s.player.coins = 1)), { type: 'BuyIngredient', npcId: 'npc-z', itemId: 'ing:tinta' }).ok).toBe(false);
  });

  it('los ingredientes se pueden vender al mercader por unas monedas', () => {
    expect(itemValue('ing:mota_de_brasa')).toBeGreaterThan(itemValue('ing:frasco'));
  });
});

describe('Hito 9.3: dónde caen los ingredientes', () => {
  const kills = (affinity: 'rayo' | 'ascua' | null, withWorld: boolean): string[] => {
    const found: string[] = [];
    for (let seed = 1; seed <= 120; seed++) {
      const g = makeGame(['#########', '#@......#', '#########'], (s) => {
        if (withWorld) s.world = emptyWorld();
        s.enemies = [{ ...createEnemy(ENEMIES.acechador_hollin, 'e-0', { x: 2, y: 1 }, 1), hp: 1, maxHp: 1, defense: 0, affinity, alert: 12 }];
        s.player.power = 50;
      }, { seed });
      const r = applyCommand(g, attack({ x: 2, y: 1 }));
      for (const d of r.state.drops) if (d.itemId.startsWith(ING_PREFIX)) found.push(d.itemId);
    }
    return found;
  };

  it('los enemigos de una afinidad dejan sobre todo su mota (con mundo)', () => {
    const found = kills('rayo', true);
    expect(found.length).toBeGreaterThan(5);
    expect(found.filter((i) => i === 'ing:mota_de_chispa').length).toBeGreaterThan(found.length * 0.5);
  });

  it('sin mundo (modo lineal) no caen ingredientes', () => {
    expect(kills('rayo', false)).toEqual([]);
  });

  it('las tablas de botín del suelo y de los cofres incluyen ingredientes al azar', async () => {
    const { GROUND_LOOT, CHEST_LOOT } = await import('../content/items');
    const { RANDOM_INGREDIENT } = await import('../content/ingredients');
    expect(GROUND_LOOT.some((e) => e.id === RANDOM_INGREDIENT)).toBe(true);
    expect(CHEST_LOOT.some((e) => e.id === RANDOM_INGREDIENT)).toBe(true);
  });
});
