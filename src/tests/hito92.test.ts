import { describe, expect, it } from 'vitest';
import { CRYSTAL_PREFIX, MATERIALS, RECIPES, commonMaterialOf, coreMaterialOf, getRecipe } from '../content/crafting';
import { CRYSTAL_RECIPES, ENCHANTER_KIND, IMBUES, IMBUE_BATCH, crystalModsExist, enchantBlocker, enchantCost, getCrystalRecipe } from '../content/enchanting';
import { MODS, NATIVE_FX, getMod, modsFor, weaponFx } from '../content/enchants';
import { ENEMIES } from '../content/enemies';
import { CAMPAIGN_WEAPONS, TIER_WEAPON_BONUS } from '../content/gear_campaign';
import { LEGEND_IDS, LEGEND_WEAPONS } from '../content/gear_legends';
import { THROWABLES, forgeBonus, forgeStep, getWeapon } from '../content/weapons';
import { applyCommand } from '../core/engine';
import { roomFor } from '../core/inventory';
import { createEnemy } from '../dungeon/spawn';
import { villageLevel } from '../dungeon/village';
import { hasIcon } from '../presentation/art/icons';
import type { Affinity, GameState, Npc } from '../core/types';
import { attack, makeGame } from './helpers';

const foe = (g: GameState, x: number, y: number, hp = 4000): void => {
  g.enemies.push({ ...createEnemy(ENEMIES.acechador_hollin, `e-${g.enemies.length}`, { x, y }, 1), alert: 12, hp, maxHp: hp, defense: 0, affinity: null });
};
const armed = (id: string, rows: string[], tweak?: (g: GameState) => void, affinity: Affinity = 'ascua', seed = 1): GameState =>
  makeGame(
    rows,
    (g) => {
      g.player.weapons.push(id);
      g.player.equipment.weapon = id;
      g.player.strength = 30;
      g.player.power = 5;
      g.enemies = [];
      tweak?.(g);
    },
    { affinity, seed },
  );
const ROW = ['#########', '#.@....##', '#########'];

describe('Hito 9.2: daño base parejo y forja porcentual', () => {
  it('dentro de un tramo las armas corrientes de golpe pesado traen la misma bonificación', () => {
    for (let tier = 2; tier <= 9; tier++) {
      const ref = TIER_WEAPON_BONUS[tier - 1];
      for (const w of Object.values(CAMPAIGN_WEAPONS).filter((x) => x.tier === tier)) {
        if (NATIVE_ECO.has(w.id)) continue; // las de los Ecos valen un 12 % más
        if (['blade', 'axe', 'hammer', 'spear'].includes(w.kind)) expect(w.bonus, w.id).toBe(ref);
        if (w.kind === 'twin') expect(w.bonus, w.id).toBeLessThan(ref * 0.7);
        if (w.kind === 'bow' || w.kind === 'whip') expect(w.bonus, w.id).toBeLessThan(ref);
        expect(w.description, w.id).toContain(`+${w.bonus} de poder`);
      }
    }
  });
  const NATIVE_ECO = new Set(['maza_del_musgo', 'ala_de_alua', 'cuerno_de_cenicorno', 'colmillo_de_tronante', 'espina_de_marejal', 'rayo_de_lumbrel', 'badajo_de_sordal', 'badajo_hendido']);

  it('cada nivel de forja suma un porcentaje de la bonificación del arma (y nunca menos de 1)', () => {
    expect(forgeStep('kunai_de_hierro')).toBe(1);
    expect(forgeStep('hoja_de_la_campana')).toBe(Math.round(30 * 0.08));
    expect(forgeBonus('hoja_de_la_campana', 6)).toBe(6 * forgeStep('hoja_de_la_campana'));
    expect(forgeBonus('hoja_de_la_campana', 6)).toBeGreaterThan(forgeBonus('kunai_de_hierro', 6));
  });

  it('la forja sube el daño real del arma', () => {
    const low = armed('espada_de_escarcha', ROW, (g) => foe(g, 3, 1));
    const high = armed('espada_de_escarcha', ROW, (g) => {
      foe(g, 3, 1);
      g.player.weaponLevels.espada_de_escarcha = 6;
    });
    const dmg = (s: GameState): number => 4000 - applyCommand(s, attack({ x: 3, y: 1 })).state.enemies[0].hp;
    expect(dmg(high) - dmg(low)).toBeGreaterThanOrEqual(forgeBonus('espada_de_escarcha', 6) - 1);
  });
});

describe('Hito 9.2: efectos propios y legendarias', () => {
  it('todo efecto propio apunta a un arma y a un efecto que existen', () => {
    for (const [wid, modId] of Object.entries(NATIVE_FX)) {
      expect(getWeapon(wid), wid).toBeDefined();
      expect(Object.hasOwn(MODS, modId), `${wid} → ${modId}`).toBe(true);
    }
    expect(crystalModsExist()).toBe(true);
  });

  it('las armas elementales de la campaña traen su efecto sin encantar', () => {
    expect(weaponFx('espada_de_brasa')?.mod.onHitStatus?.status).toBe('quemadura');
    expect(weaponFx('hoja_de_veta')?.mod.chain).toBeGreaterThan(0);
    expect(weaponFx('espada_de_escarcha')?.mod.onHitStatus2?.status).toBe('aturdido');
    expect(weaponFx('espada_astral')?.mod.echo).toBeGreaterThan(0);
    expect(weaponFx('kunai_de_hierro')).toBeUndefined();
    // Un encantamiento sustituye al propio.
    expect(weaponFx('espada_de_brasa~marea')?.mod.id).toBe('marea');
    expect(weaponFx('espada_de_brasa~marea')?.native).toBe(false);
  });

  it('hay siete hojas legendarias, cada una más fuerte que lo corriente de su tramo y con un efecto legendario', () => {
    expect(LEGEND_IDS).toHaveLength(7);
    for (const w of Object.values(LEGEND_WEAPONS)) {
      const tier = w.tier as number;
      expect(w.bonus, w.id).toBeGreaterThan(TIER_WEAPON_BONUS[tier - 1] * (w.kind === 'twin' ? 0.6 : 1));
      expect(weaponFx(w.id)?.mod.source, w.id).toBe('legend');
      expect(hasIcon(w.id), w.id).toBe(true);
      expect(enchantBlocker(w.id), w.id).toBe('not_enchantable');
      // Se fabrican en la forja con dos núcleos del jefe de su zona.
      const r = getRecipe(`fab_${w.id}`);
      expect(r, w.id).toBeDefined();
      expect(r?.needs[coreMaterialOf(tier)]).toBe(2);
      expect(r?.needs[commonMaterialOf(tier)]).toBeGreaterThanOrEqual(8);
    }
    expect(RECIPES.filter((r) => LEGEND_IDS.includes(r.result))).toHaveLength(7);
  });

  it('los encantamientos del taller no salen en cofres ni tiendas', () => {
    const loot = modsFor('weapon', 'enchant').map((m) => m.id);
    for (const id of ['escarcha', 'vendaval', 'quebranto', 'pliegue', 'leg_vacio']) expect(loot).not.toContain(id);
  });
});

describe('Hito 9.2: efectos en combate', () => {
  it('el rayo electriza: la descarga salta a otro enemigo cercano', () => {
    const s = armed('hoja_de_veta', ['#########', '#.@....##', '#########'], (g) => {
      foe(g, 3, 1);
      foe(g, 5, 1);
    });
    const r = applyCommand(s, attack({ x: 3, y: 1 }));
    expect(r.state.enemies[1].hp).toBeLessThan(4000);
    expect(r.events.some((e) => e.type === 'DamageApplied' && e.source === 'descarga')).toBe(true);
  });

  it('el fuego quema, el hielo ralentiza o congela, el piedra resquebraja y el viento empuja (según la suerte)', () => {
    const seen = (weapon: string, status: string): boolean => {
      for (let seed = 1; seed <= 60; seed++) {
        const s = armed(weapon, ROW, (g) => foe(g, 3, 1), 'ascua', seed);
        if (applyCommand(s, attack({ x: 3, y: 1 })).state.enemies[0].statuses.some((st) => st.id === status)) return true;
      }
      return false;
    };
    expect(seen('espada_de_brasa', 'quemadura')).toBe(true);
    expect(seen('espada_de_escarcha', 'ralentizado')).toBe(true);
    expect(seen('espada_de_escarcha', 'aturdido')).toBe(true); // congelado
    expect(seen('hacha_de_musgo', 'vulnerable')).toBe(true);
    let pushed = false;
    for (let seed = 1; seed <= 60 && !pushed; seed++) {
      const s = armed('lanza_de_ventisca', ROW, (g) => foe(g, 3, 1), 'ascua', seed);
      pushed = applyCommand(s, attack({ x: 3, y: 1 })).events.some((e) => e.type === 'EnemyMoved');
    }
    expect(pushed).toBe(true);
  });

  it('el espacio pliega el golpe: a veces cae dos veces', () => {
    let twice = false;
    for (let seed = 1; seed <= 80 && !twice; seed++) {
      const s = armed('estoque_del_vacio_plegado', ROW, (g) => foe(g, 3, 1), 'ascua', seed);
      twice = applyCommand(s, attack({ x: 3, y: 1 })).events.filter((e) => e.type === 'DamageApplied' && e.targetId.startsWith('e-')).length >= 2;
    }
    expect(twice).toBe(true);
  });

  it('la resonancia: con tu afinidad el efecto salta más a menudo', () => {
    const rate = (affinity: Affinity): number => {
      let n = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const s = armed('espada_de_brasa', ROW, (g) => foe(g, 3, 1), affinity, seed);
        if (applyCommand(s, attack({ x: 3, y: 1 })).state.enemies[0].statuses.some((st) => st.id === 'quemadura')) n++;
      }
      return n / 300;
    };
    expect(rate('ascua')).toBeGreaterThan(rate('marea') + 0.1);
  });

  it('la forja también potencia la probabilidad del efecto', () => {
    const rate = (level: number): number => {
      let n = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const s = armed('espada_de_brasa', ROW, (g) => {
          foe(g, 3, 1);
          g.player.weaponLevels.espada_de_brasa = level;
        }, 'marea', seed);
        if (applyCommand(s, attack({ x: 3, y: 1 })).state.enemies[0].statuses.some((st) => st.id === 'quemadura')) n++;
      }
      return n / 300;
    };
    expect(rate(6)).toBeGreaterThan(rate(0));
  });
});

describe('Hito 9.2: arrojadizas con efecto', () => {
  const thrower = (id: string, tweak?: (g: GameState) => void): GameState =>
    makeGame(['##########', '#@.......#', '##########'], (g) => {
      g.player.inventory = { [id]: 3 };
      g.enemies = [];
      tweak?.(g);
    });
  const throwAt = (s: GameState, id: string, x: number) => applyCommand(s, { type: 'Throw', itemId: id, target: { x, y: 1 } });

  it('cada imbuida tiene icono, receta de imbuido y cristal que existe', () => {
    expect(IMBUES.length).toBe(Object.values(THROWABLES).filter((t) => t.from).length);
    for (const r of IMBUES) {
      expect(hasIcon(r.result), r.result).toBe(true);
      expect(THROWABLES[r.from], r.from).toBeDefined();
      expect(MATERIALS[r.crystal], r.crystal).toBeDefined();
    }
  });

  it('el shuriken de brasa prende al enemigo', () => {
    let burned = false;
    for (let seed = 1; seed <= 20 && !burned; seed++) {
      const s = makeGame(['##########', '#@.......#', '##########'], (g) => {
        g.player.inventory = { shuriken_de_brasa: 3 };
        foe(g, 4, 1);
      }, { seed, affinity: 'ascua' });
      burned = throwAt(s, 'shuriken_de_brasa', 4).state.enemies[0].statuses.some((st) => st.id === 'quemadura');
    }
    expect(burned).toBe(true);
  });

  it('la kunai de marca te lleva a su casilla (o junto al enemigo al que acierta) y la recoges', () => {
    const empty = throwAt(thrower('kunai_de_marca'), 'kunai_de_marca', 5);
    expect(empty.ok).toBe(true);
    expect(empty.state.player.pos).toEqual({ x: 5, y: 1 });
    expect(empty.state.player.inventory.kunai_de_marca).toBe(3); // la recoges al aparecer sobre ella
    const withFoe = throwAt(thrower('kunai_de_marca', (g) => foe(g, 6, 1)), 'kunai_de_marca', 6);
    expect(withFoe.state.player.pos).toEqual({ x: 5, y: 1 });
  });
});

describe('Hito 9.2: el taller de Kohaku', () => {
  const taller = (tweak?: (g: GameState) => void): GameState =>
    makeGame(['#########', '#@Y.....#', '#.......#', '#########'], (g) => {
      g.player.inventory = {};
      g.player.coins = 1000;
      g.npcs.push({ id: 'npc-e', kind: ENCHANTER_KIND, pos: { x: 2, y: 1 }, used: false } as Npc);
      tweak?.(g);
    });

  it('Kohaku vive en la aldea, junto a la herrería, y se llega hasta ella', () => {
    const lv = villageLevel();
    const k = lv.npcs.find((n) => n.kind === ENCHANTER_KIND);
    expect(k).toBeDefined();
    expect(k?.pos).toEqual({ x: 30, y: 10 });
  });

  it('tallar un cristal gasta los materiales y las monedas', () => {
    const g = taller((s) => {
      s.player.inventory = { 'mat:carbon_vivo': 5 };
    });
    const r = applyCommand(g, { type: 'CraftCrystal', npcId: 'npc-e', crystalId: `${CRYSTAL_PREFIX}llama` });
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory['mat:carbon_vivo']).toBe(2);
    expect(r.state.player.inventory['cri:llama']).toBe(1);
    expect(r.state.player.coins).toBe(1000 - (getCrystalRecipe('cri:llama')?.coins ?? 0));
    expect(applyCommand(taller(), { type: 'CraftCrystal', npcId: 'npc-e', crystalId: 'cri:llama' }).reason).toBe('missing_materials');
    expect(applyCommand(g, { type: 'CraftCrystal', npcId: 'npc-e', crystalId: 'cri:nada' }).reason).toBe('unknown_recipe');
  });

  it('encantar cambia el id del arma, conserva su nivel de forja y mantiene que esté equipada', () => {
    const g = taller((s) => {
      s.player.weapons = ['hoja_afilada'];
      s.player.equipment.weapon = 'hoja_afilada';
      s.player.weaponLevels.hoja_afilada = 3;
      s.player.inventory = { 'cri:escarcha': 1 };
    });
    const r = applyCommand(g, { type: 'Enchant', npcId: 'npc-e', weaponId: 'hoja_afilada', crystalId: 'cri:escarcha' });
    expect(r.ok).toBe(true);
    expect(r.state.player.weapons).toEqual(['hoja_afilada~escarcha']);
    expect(r.state.player.equipment.weapon).toBe('hoja_afilada~escarcha');
    expect(r.state.player.weaponLevels['hoja_afilada~escarcha']).toBe(3);
    expect(r.state.player.weaponLevels.hoja_afilada).toBeUndefined();
    expect(r.state.player.identified).toContain('hoja_afilada~escarcha');
    expect(r.state.player.inventory['cri:escarcha']).toBeUndefined();
    expect(r.state.player.coins).toBe(1000 - enchantCost('hoja_afilada'));
    expect(getMod('hoja_afilada~escarcha')?.id).toBe('escarcha');
    // Ya lo lleva.
    const again = applyCommand({ ...r.state, player: { ...r.state.player, inventory: { 'cri:escarcha': 1 } } }, { type: 'Enchant', npcId: 'npc-e', weaponId: 'hoja_afilada~escarcha', crystalId: 'cri:escarcha' });
    expect(again.reason).toBe('already_enchanted');
  });

  it('no se encanta una legendaria ni una maldita, ni sin cristal, ni lejos de Kohaku', () => {
    const g = taller((s) => {
      s.player.weapons = ['colmillo_de_la_pira', 'hoja_afilada~oxido', 'hoja_afilada'];
      s.player.inventory = { 'cri:llama': 1 };
    });
    expect(applyCommand(g, { type: 'Enchant', npcId: 'npc-e', weaponId: 'colmillo_de_la_pira', crystalId: 'cri:llama' }).reason).toBe('not_enchantable');
    expect(applyCommand(g, { type: 'Enchant', npcId: 'npc-e', weaponId: 'hoja_afilada~oxido', crystalId: 'cri:llama' }).reason).toBe('cursed');
    g.player.inventory = {};
    expect(applyCommand(g, { type: 'Enchant', npcId: 'npc-e', weaponId: 'hoja_afilada', crystalId: 'cri:llama' }).reason).toBe('no_item');
    g.player.inventory = { 'cri:llama': 1 };
    g.player.pos = { x: 7, y: 2 };
    expect(applyCommand(g, { type: 'Enchant', npcId: 'npc-e', weaponId: 'hoja_afilada', crystalId: 'cri:llama' }).reason).toBe('not_at_enchanter');
  });

  it('imbuir convierte un lote de arrojadizas corrientes con un cristal', () => {
    const g = taller((s) => {
      s.player.inventory = { shuriken: 8, 'cri:llama': 1 };
    });
    const r = applyCommand(g, { type: 'Imbue', npcId: 'npc-e', resultId: 'shuriken_de_brasa' });
    expect(r.ok).toBe(true);
    expect(r.state.player.inventory.shuriken).toBe(8 - IMBUE_BATCH);
    expect(r.state.player.inventory.shuriken_de_brasa).toBe(IMBUE_BATCH);
    expect(r.state.player.inventory['cri:llama']).toBeUndefined();
    expect(applyCommand(taller(), { type: 'Imbue', npcId: 'npc-e', resultId: 'shuriken_de_brasa' }).reason).toBe('missing_materials');
  });

  it('cada cristal necesita materiales que se encuentran en alguna zona', () => {
    for (const r of CRYSTAL_RECIPES) {
      for (const id of Object.keys(r.needs)) expect(MATERIALS[id], `${r.crystal} ← ${id}`).toBeDefined();
      expect(MATERIALS[r.crystal]).toBeDefined();
      expect(hasIcon(r.crystal)).toBe(true);
    }
  });

  it('con la mochila llena de otros materiales no se talla (sin sitio para el cristal)', () => {
    const g = taller((s) => {
      s.player.inventory = { 'mat:carbon_vivo': 3 };
      for (let i = 0; i < 11; i++) s.player.inventory[`mat:relleno${i}`] = 10; // 11 huecos llenos + el de los carbones = los 12 comunes
    });
    expect(roomFor(g.player, 'cri:llama', 1)).toBe(0);
    // Gastar los 3 carbones libera su hueco, que es el que ocupa el cristal: sí cabe.
    const r = applyCommand(g, { type: 'CraftCrystal', npcId: 'npc-e', crystalId: 'cri:llama' });
    expect(r.ok).toBe(true);
  });
});
