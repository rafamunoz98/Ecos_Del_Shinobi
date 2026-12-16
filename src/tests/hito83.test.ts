import { describe, expect, it } from 'vitest';
import { MATERIALS, RECIPES, commonMaterialOf, coreMaterialOf, getRecipe, recipeBase, tierOfFloor } from '../content/crafting';
import { ECOS } from '../content/ecos';
import { ENEMIES } from '../content/enemies';
import { TIER_FIRST_FLOOR, CAMPAIGN_ARMORS, CAMPAIGN_TRINKETS, CAMPAIGN_WEAPONS } from '../content/gear_campaign';
import { CHEST_LOOT, LACQUER_LOOT, lootTableFor } from '../content/items';
import { getEquipment } from '../content/items';
import { gearTrueName } from '../content/names';
import { ALL_TRINKET_IDS, rollTrinket } from '../content/trinkets';
import { getWeapon } from '../content/weapons';
import { MAIN_ZONES } from '../content/world';
import { applyCommand, applyDebug, previewAttack, validateCommand } from '../core/engine';
import { createGame } from '../core/newGame';
import { FORGE_KIND, isForgeFloor } from '../dungeon/generator';
import { createEnemy } from '../dungeon/spawn';
import { hasIcon } from '../presentation/art/icons';
import type { GameState } from '../core/types';
import { attack, makeGame } from './helpers';

const foe = (g: GameState, x: number, y: number, hp = 400, def = 0): void => {
  const e = { ...createEnemy(ENEMIES.acechador_hollin, `e-${g.enemies.length}`, { x, y }, 1), alert: 12, hp, maxHp: hp, defense: def };
  g.enemies.push(e);
};

const armed = (id: string, rows: string[], tweak?: (g: GameState) => void): GameState =>
  makeGame(rows, (g) => {
    g.player.weapons.push(id);
    g.player.equipment.weapon = id;
    g.player.strength = 20;
    g.player.power = 5;
    g.enemies = [];
    tweak?.(g);
  });

describe('Hito 8.3: catálogo de equipo', () => {
  it('los tramos empiezan donde empiezan las zonas', () => {
    expect([...TIER_FIRST_FLOOR]).toEqual(MAIN_ZONES.map((z) => z.first));
    expect(tierOfFloor(1)).toBe(1);
    expect(tierOfFloor(13)).toBe(2);
    expect(tierOfFloor(69)).toBe(9);
    expect(tierOfFloor(80)).toBe(9);
  });

  it('cada arma y vestimenta de la campaña tiene nombre, descripción, tramo, colores y un icono que se dibuja', () => {
    for (const w of Object.values(CAMPAIGN_WEAPONS)) {
      expect(w.name.length, w.id).toBeGreaterThan(3);
      expect(w.description.length).toBeGreaterThan(15);
      expect(w.tier, w.id).toBeGreaterThanOrEqual(2);
      expect(w.look, w.id).toBeDefined();
      expect(getWeapon(w.id)?.id).toBe(w.id);
      expect(hasIcon(w.id), w.id).toBe(true);
    }
    for (const a of Object.values(CAMPAIGN_ARMORS)) {
      expect(a.armorClass, a.id).toBeDefined();
      expect(a.look, a.id).toBeDefined();
      expect(getEquipment(a.id)?.id).toBe(a.id);
      expect(hasIcon(a.id), a.id).toBe(true);
    }
  });

  it('la curva de poder sube con el tramo: el mejor arma y vestimenta de cada tramo supera al del anterior', () => {
    const topW = (t: number): number => Math.max(...Object.values(CAMPAIGN_WEAPONS).filter((w) => w.tier === t).map((w) => w.bonus));
    const topA = (t: number): number => Math.max(...Object.values(CAMPAIGN_ARMORS).filter((a) => a.tier === t).map((a) => a.bonus));
    for (let t = 3; t <= 9; t++) {
      expect(topW(t), `arma ${t}`).toBeGreaterThan(topW(t - 1));
      expect(topA(t), `armadura ${t}`).toBeGreaterThan(topA(t - 1));
    }
    expect(topW(9)).toBeGreaterThanOrEqual(30);
    expect(topA(9)).toBeGreaterThanOrEqual(24);
  });

  it('hay más de 30 armas y 18 vestimentas nuevas y 7 tipos de arma distintos', () => {
    expect(Object.keys(CAMPAIGN_WEAPONS).length).toBeGreaterThanOrEqual(30);
    expect(Object.keys(CAMPAIGN_ARMORS).length).toBeGreaterThanOrEqual(18);
    const kinds = new Set([...Object.values(CAMPAIGN_WEAPONS).map((w) => w.kind), 'blade', 'whip', 'spear']);
    expect(kinds.size).toBe(7);
  });

  it('las joyas de la campaña: tramos válidos, descripciones y malditas con parte mala', () => {
    expect(CAMPAIGN_TRINKETS.length).toBeGreaterThanOrEqual(20);
    for (const t of CAMPAIGN_TRINKETS) {
      expect(t.tier).toBeGreaterThanOrEqual(2);
      expect(t.description.length).toBeGreaterThan(10);
      expect(ALL_TRINKET_IDS).toContain(t.id);
    }
    expect(CAMPAIGN_TRINKETS.filter((t) => t.curse).length).toBeGreaterThanOrEqual(5);
  });

  it('el botín depende del tramo: lo de tramos bajos deja de salir y lo alto no sale pronto', () => {
    const ids = (floor: number): string[] => lootTableFor(floor, CHEST_LOOT).map((e) => e.id);
    expect(ids(2)).not.toContain('katana_de_raiz');
    expect(ids(9)).toContain('katana_de_raiz');
    expect(ids(30)).toContain('hoja_de_marea');
    expect(ids(30)).not.toContain('hoja_afilada');
    expect(ids(30)).not.toContain('katana_de_raiz');
    expect(ids(69)).toContain('manto_del_custodio');
    expect(ids(5)).not.toContain('armadura_del_badajo');
    // Lo que solo se fabrica no cae en cofres.
    for (const id of ['maza_del_musgo', 'badajo_hendido', 'piel_de_sordal']) {
      for (const f of [1, 20, 50, 69]) expect(lootTableFor(f, LACQUER_LOOT).map((e) => e.id)).not.toContain(id);
    }
  });

  it('las joyas salen según el sector', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const id = rollTrinket(i / 400, [], 0.3, 3);
      if (id) seen.add(id);
    }
    expect([...seen].some((id) => CAMPAIGN_TRINKETS.some((t) => t.id === id))).toBe(false);
    const deep = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const id = rollTrinket(i / 400, [], 0.3, 62);
      if (id) deep.add(id);
    }
    expect(deep.has('anillo_del_badajo') || deep.has('colgante_del_custodio')).toBe(true);
    expect(deep.has('anillo_de_corteza')).toBe(false);
  });

  it('hay mesa de forja cada cuatro sectores desde el 14, y nunca en una arena de jefe', () => {
    expect(isForgeFloor(14)).toBe(true);
    expect(isForgeFloor(18)).toBe(true);
    expect(isForgeFloor(15)).toBe(false);
    for (const z of MAIN_ZONES) expect(isForgeFloor(z.last)).toBe(false);
  });
});

describe('Hito 8.3: armas con mecánica propia', () => {
  it('el hacha golpea al objetivo y a los enemigos pegados a ti y a él, no a los demás', () => {
    const s = armed('hacha_de_musgo', ['#######', '#.....#', '#.@...#', '#.....#', '#######'], (g) => {
      foe(g, 3, 2); // objetivo
      foe(g, 3, 1); // pegado a ti y al objetivo
      foe(g, 3, 3); // ídem
      foe(g, 4, 2); // junto al objetivo, no a ti
      foe(g, 1, 2); // junto a ti, no al objetivo
    });
    const plan = previewAttack(s, { x: 3, y: 2 });
    expect(plan.valid).toBe(true);
    expect(plan.cells).toHaveLength(3);
    const r = applyCommand(s, attack({ x: 3, y: 2 }));
    const hurt = r.state.enemies.filter((e) => e.hp < 400).map((e) => `${e.pos.x},${e.pos.y}`).sort();
    expect(hurt).toEqual(['3,1', '3,2', '3,3']);
  });

  it('el martillo empuja una casilla al enemigo y, contra la pared, lo estrella', () => {
    const s = armed('martillo_de_forja', ['#######', '#.@...#', '#######']);
    foe(s, 3, 1);
    const r = applyCommand(s, attack({ x: 3, y: 1 }));
    expect(r.events.some((e) => e.type === 'EnemyMoved' && e.from.x === 3 && e.to.x === 4)).toBe(true);
    const wall = armed('martillo_de_forja', ['#####', '#.@.#', '#####']);
    foe(wall, 3, 1);
    const r2 = applyCommand(wall, attack({ x: 3, y: 1 }));
    expect(r2.events.some((e) => e.type === 'DamageApplied' && e.source === 'impacto')).toBe(true);
  });

  it('las hojas gemelas golpean dos veces (el doble que una hoja de su mismo poder)', () => {
    const rows = ['#######', '#.@...#', '#######'];
    const twin = armed('gemelas_de_corteza', rows);
    foe(twin, 3, 1);
    const blade = armed('katana_de_raiz', rows, (g) => (g.player.power = 5 - 2)); // katana +5 vs gemelas +3: mismo poder efectivo por golpe
    foe(blade, 3, 1);
    const a = applyCommand(twin, attack({ x: 3, y: 1 })).state.enemies[0];
    const b = applyCommand(blade, attack({ x: 3, y: 1 })).state.enemies[0];
    const dealtTwin = 400 - a.hp;
    const dealtBlade = 400 - b.hp;
    expect(dealtBlade).toBeGreaterThan(0);
    expect(dealtTwin).toBe(dealtBlade * 2);
  });

  it('el arco dispara hasta su alcance en línea y alcanza solo al primer enemigo', () => {
    const s = armed('arco_de_junco', ['###########', '#@........#', '###########'], (g) => {
      foe(g, 3, 1);
      foe(g, 4, 1);
    });
    const ok = previewAttack(s, { x: 3, y: 1 });
    expect(ok.valid).toBe(true);
    const r = applyCommand(s, attack({ x: 3, y: 1 }));
    expect(r.state.enemies.filter((e) => e.hp < 400)).toHaveLength(1);
    const far = armed('arco_de_junco', ['###########', '#@........#', '###########'], (g) => foe(g, 8, 1));
    expect(previewAttack(far, { x: 8, y: 1 }).valid).toBe(false);
  });
});

describe('Hito 8.3: materiales y fabricación', () => {
  it('hay un material común y un núcleo por tramo, y cada receta apunta a objetos que existen', () => {
    for (let t = 1; t <= 9; t++) {
      expect(MATERIALS[commonMaterialOf(t)]).toBeDefined();
      expect(MATERIALS[coreMaterialOf(t)]?.core).toBe(true);
    }
    for (const r of RECIPES) {
      expect(getWeapon(recipeBase(r)) ?? getEquipment(recipeBase(r)), r.id).toBeDefined();
      for (const id of Object.keys(r.needs)) expect(MATERIALS[id], `${r.id}: ${id}`).toBeDefined();
      expect(r.coins).toBeGreaterThan(0);
      expect(gearTrueName(r.result).length).toBeGreaterThan(3);
    }
    // Todo equipo corriente de la campaña se puede fabricar.
    for (const w of Object.values(CAMPAIGN_WEAPONS)) if (w.tier && !RECIPES.some((r) => recipeBase(r) === w.id)) throw new Error(`sin receta: ${w.id}`);
    for (const a of Object.values(CAMPAIGN_ARMORS)) expect(RECIPES.some((r) => recipeBase(r) === a.id), a.id).toBe(true);
  });

  it('las piezas de los Ecos exigen su esencia', () => {
    for (const e of ECOS) {
      const r = RECIPES.find((q) => q.relic === e.relic);
      expect(r, e.id).toBeDefined();
    }
    expect(getRecipe('fab_badajo_hendido')?.relic).toBe('badajo_mayor');
  });

  const forgeRoom = ['#####', '#@F.#', '#####'];
  const crafting = (tweak: (g: GameState) => void): GameState => makeGame(forgeRoom, tweak);
  const forgeId = (g: GameState): string => g.npcs.find((n) => n.kind === FORGE_KIND)?.id as string;

  it('fabricar gasta materiales y monedas y da la pieza ya identificada', () => {
    const r = getRecipe('fab_katana_de_raiz') as NonNullable<ReturnType<typeof getRecipe>>;
    const s = crafting((g) => {
      for (const [id, n] of Object.entries(r.needs)) g.player.inventory[id] = n + 1;
      g.player.coins = r.coins + 5;
    });
    const out = applyCommand(s, { type: 'Craft', npcId: forgeId(s), recipeId: r.id });
    expect(out.ok, out.reason).toBe(true);
    expect(out.state.player.weapons).toContain('katana_de_raiz');
    expect(out.state.player.identified).toContain('katana_de_raiz');
    expect(out.state.player.coins).toBe(5);
    for (const id of Object.keys(r.needs)) expect(out.state.player.inventory[id] ?? 0).toBe(1);
  });

  it('no se puede fabricar sin materiales, sin monedas, sin esencia, lejos de la forja ni algo que ya se tiene', () => {
    const r = getRecipe('fab_katana_de_raiz') as NonNullable<ReturnType<typeof getRecipe>>;
    const rich = (g: GameState): void => {
      for (const [id, n] of Object.entries(r.needs)) g.player.inventory[id] = n;
      g.player.coins = 999;
    };
    const poor = crafting(() => undefined);
    expect(validateCommand(poor, { type: 'Craft', npcId: forgeId(poor), recipeId: r.id })).toBe('missing_materials');
    const broke = crafting((g) => {
      rich(g);
      g.player.coins = 0;
    });
    expect(validateCommand(broke, { type: 'Craft', npcId: forgeId(broke), recipeId: r.id })).toBe('cannot_afford');
    const ok = crafting(rich);
    expect(validateCommand(ok, { type: 'Craft', npcId: forgeId(ok), recipeId: r.id })).toBeNull();
    const far = makeGame(['########', '#@...F.#', '########'], rich);
    expect(validateCommand(far, { type: 'Craft', npcId: forgeId(far), recipeId: r.id })).toBe('not_at_forge');
    const owned = crafting((g) => {
      rich(g);
      g.player.weapons.push('katana_de_raiz');
    });
    expect(validateCommand(owned, { type: 'Craft', npcId: forgeId(owned), recipeId: r.id })).toBe('already_owned');
    expect(validateCommand(ok, { type: 'Craft', npcId: forgeId(ok), recipeId: 'nada' })).toBe('unknown_recipe');
    // Una pieza de Eco pide su esencia.
    const eco = getRecipe('fab_maza_del_musgo') as NonNullable<ReturnType<typeof getRecipe>>;
    const noRelic = crafting((g) => {
      for (const [id, n] of Object.entries(eco.needs)) g.player.inventory[id] = n;
      g.player.coins = 999;
    });
    expect(validateCommand(noRelic, { type: 'Craft', npcId: forgeId(noRelic), recipeId: eco.id })).toBe('missing_relic');
    noRelic.player.relics.push(eco.relic as string);
    expect(validateCommand(noRelic, { type: 'Craft', npcId: forgeId(noRelic), recipeId: eco.id })).toBeNull();
    const done = applyCommand(noRelic, { type: 'Craft', npcId: forgeId(noRelic), recipeId: eco.id }).state;
    expect(done.player.weapons).toContain('maza_del_musgo~colmillo');
  });

  it('los enemigos de una zona sueltan materiales de su tramo y el jefe su núcleo', () => {
    let drops = 0;
    for (let seed = 1; seed <= 60 && drops === 0; seed++) {
      let s = createGame({ seed, affinity: 'ascua', world: true, debug: true });
      s = applyDebug(s, { kind: 'unlockZones' }).state;
      s = applyDebug(s, { kind: 'goto', zone: 'canteras', floor: 22 }).state;
      s.enemies = [];
      for (let i = 0; i < 60; i++) {
        const e = { ...createEnemy(ENEMIES.chispero, `k-${i}`, { x: s.player.pos.x + 1, y: s.player.pos.y }, 22), alert: 12, hp: 1 };
        s.enemies = [e];
        const r = applyCommand(s, attack(e.pos));
        s = r.state;
        if (s.drops.some((d) => d.itemId === commonMaterialOf(4))) drops += 1;
        s.drops = [];
        s.player.pos = { x: s.player.pos.x, y: s.player.pos.y };
      }
    }
    expect(drops).toBeGreaterThan(0);

    let b = createGame({ seed: 4, affinity: 'ascua', world: true, debug: true });
    b = applyDebug(b, { kind: 'unlockZones' }).state;
    b = applyDebug(b, { kind: 'goto', zone: 'canteras', floor: 27 }).state;
    const boss = b.enemies.find((e) => e.kind === 'raiko_el_sordo');
    expect(boss).toBeDefined();
    (boss as NonNullable<typeof boss>).hp = 1;
    b.player.pos = { x: (boss as NonNullable<typeof boss>).pos.x - 1, y: (boss as NonNullable<typeof boss>).pos.y };
    const k = applyCommand(b, attack((boss as NonNullable<typeof boss>).pos)).state;
    expect(k.drops.some((d) => d.itemId === coreMaterialOf(4))).toBe(true);
  });
});
