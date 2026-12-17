import { describe, expect, it } from 'vitest';
import { companionKind } from '../content/allies';
import { BALANCE } from '../content/balance';
import { companionStatsOf, mateSlotOf, newCompanion } from '../content/companions';
import { VILLAGE_NPCS, companionOptionId, COMPANION_NONE } from '../content/story';
import { AFFINITIES } from '../content/affinities';
import { applyCommand, initVillage } from '../core/engine';
import { createGame, SCHEMA_VERSION } from '../core/newGame';
import type { Affinity, Command, CompanionOrders, GameState, Vec } from '../core/types';
import { makeGame } from './helpers';

// ---------- Utilidades ----------

/** Una aldea con todos los shinobi ya conocidos (el reclutamiento se prueba en hito74.test.ts). */
const village = (seed = 5, affinity: Affinity = 'ascua'): GameState => {
  const s = createGame({ seed, affinity, world: true });
  if (s.world) s.world.heroes = [...AFFINITIES];
  initVillage(s);
  return s;
};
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
const stand = (s: GameState, pos: Vec): void => {
  s.player.pos = { ...pos };
};
const beside = (s: GameState, kind: string): string => {
  const n = npcOf(s, kind);
  stand(s, { x: n.pos.x - 1, y: n.pos.y });
  return n.id;
};
/** Elige compañero en la posada. */
const pickMate = (s: GameState, hero: Affinity | null): GameState => {
  const id = beside(s, VILLAGE_NPCS.posada);
  return run(s, { type: 'Choose', npcId: id, optionId: hero ? companionOptionId(hero) : COMPANION_NONE });
};
/** Da por conocido (identificado) un objeto y lo mete en el equipaje del jugador. */
const own = (s: GameState, id: string): void => {
  if (mateSlotOf(id) === 'weapon') s.player.weapons.push(id);
  else if (mateSlotOf(id) === 'armor') s.player.armors.push(id);
  else if (mateSlotOf(id) === 'ring' || mateSlotOf(id) === 'pendant') s.player.trinkets.push(id);
  else s.player.inventory[id] = (s.player.inventory[id] ?? 0) + 1;
  if (!s.player.identified.includes(id)) s.player.identified.push(id);
};

/** Una sala con tu compañero ya a tu lado (modo lineal) y, por defecto, un enemigo duro que no pega. */
const ROOM = ['###########', '#@.......E#', '#........E#', '###########'];
function mateRoom(orders: Partial<CompanionOrders> = {}, tweak?: (g: GameState) => void, affinity: Affinity = 'ascua', mate: Affinity = 'piedra', rows: string[] = ROOM): GameState {
  return makeGame(
    rows,
    (g) => {
      g.player.level = 1;
      g.companion = newCompanion(mate, 1, { engage: 'auto', style: 'mixto', ...orders });
      const st = companionStatsOf(1, g.companion, g.player);
      g.allies = [{ id: 'ally-companion', kind: companionKind(mate), pos: { x: 1, y: 2 }, hp: st.maxHp, maxHp: st.maxHp, power: st.power, defense: st.defense, turns: 999999, companion: true }];
      for (const e of g.enemies) {
        e.maxHp = e.hp = 80;
        e.power = 0;
        e.alert = 0;
      }
      tweak?.(g);
    },
    { affinity },
  );
}
const hpOf = (g: GameState, i = 0): number => g.enemies[i].hp;

// ---------- Posada y selección ----------

describe('Hito 7.3: elegir compañero en la posada', () => {
  it('la posada ofrece a los personajes desbloqueados menos el tuyo, y la opción de ir solo', () => {
    const s = village();
    const inn = npcOf(s, VILLAGE_NPCS.posada);
    expect(inn.offer).toContain(companionOptionId('piedra'));
    expect(inn.offer).not.toContain(companionOptionId('ascua'));
    expect(inn.offer).toContain(COMPANION_NONE);
    // Cuatro compañeros conocidos + ir solo; los once nuevos aún no se han conocido: solo salen como rumores.
    expect(inn.offer?.filter((o) => o.startsWith('companero_'))).toHaveLength(5);
    expect(inn.offer?.filter((o) => o.startsWith('rumor_'))).toHaveLength(11);
  });

  it('elegir a alguien lo coloca a tu lado, con vida y kiro llenos y sin equipo', () => {
    const s = pickMate(village(), 'marea');
    expect(s.companion).toMatchObject({ hero: 'marea', downed: false, orders: { engage: 'auto', style: 'mixto' } });
    expect(s.companion?.equipment).toEqual({ weapon: null, armor: null, ring: null, pendant: null });
    const ally = s.allies.find((a) => a.companion);
    expect(ally).toBeDefined();
    expect(ally?.kind).toBe(companionKind('marea'));
    expect(Math.max(Math.abs((ally?.pos.x ?? 0) - s.player.pos.x), Math.abs((ally?.pos.y ?? 0) - s.player.pos.y))).toBeLessThanOrEqual(2);
  });

  it('no puedes llamar a quien ya te acompaña, ni a ti mismo; despedirlo exige tener uno', () => {
    const s = pickMate(village(), 'marea');
    const id = beside(s, VILLAGE_NPCS.posada);
    expect(applyCommand(s, { type: 'Choose', npcId: id, optionId: companionOptionId('marea') }).ok).toBe(false);
    expect(applyCommand(s, { type: 'Choose', npcId: id, optionId: companionOptionId('ascua') }).ok).toBe(false);
    const alone = village();
    expect(applyCommand(alone, { type: 'Choose', npcId: beside(alone, VILLAGE_NPCS.posada), optionId: COMPANION_NONE }).ok).toBe(false);
  });

  it('despedirlo quita al aliado de la partida', () => {
    const s = pickMate(pickMate(village(), 'marea'), null);
    expect(s.companion).toBeNull();
    expect(s.allies.some((a) => a.companion)).toBe(false);
  });

  it('cambiar de compañero deja todo su equipo, pociones y arrojadizas en el baúl y conserva las órdenes', () => {
    let s = pickMate(village(), 'marea');
    s.player.known.push('pocion:sanacion');
    for (const id of ['kunai_de_hierro', 'cota_de_laminas', 'anillo_vigor', 'colgante_toro', 'pocion:sanacion', 'shuriken']) own(s, id);
    s.player.inventory.shuriken = 5;
    for (const id of ['kunai_de_hierro', 'cota_de_laminas', 'anillo_vigor', 'colgante_toro', 'pocion:sanacion']) s = run(s, { type: 'CompanionGive', itemId: id });
    s = run(s, { type: 'CompanionGive', itemId: 'shuriken', count: 3 });
    s = run(s, { type: 'CompanionOrder', engage: 'assist', style: 'tecnicas' });
    expect(s.companion?.equipment.weapon).toBe('kunai_de_hierro');
    expect(s.companion?.quiver.shuriken).toBe(3);
    s = pickMate(s, 'rayo');
    expect(s.companion).toMatchObject({ hero: 'rayo', orders: { engage: 'assist', style: 'tecnicas' } });
    expect(s.companion?.equipment).toEqual({ weapon: null, armor: null, ring: null, pendant: null });
    expect(s.companion?.bag).toEqual({});
    expect(s.companion?.quiver).toEqual({});
    const chest = s.world?.chest;
    expect(chest?.weapons).toEqual(['kunai_de_hierro']);
    expect(chest?.armors).toEqual(['cota_de_laminas']);
    expect(chest?.trinkets.sort()).toEqual(['anillo_vigor', 'colgante_toro']);
    expect(chest?.items).toEqual({ 'pocion:sanacion': 1, shuriken: 3 });
    // «¿Qué equipo le das?»: desde el baúl se le puede dar directamente al nuevo.
    s = run(s, { type: 'CompanionGive', itemId: 'cota_de_laminas' });
    expect(s.companion?.equipment.armor).toBe('cota_de_laminas');
    expect(s.world?.chest.armors).toEqual([]);
  });
});

// ---------- Órdenes, equipo y pociones ----------

describe('Hito 7.3: órdenes, equipo, mochila y carcaj', () => {
  it('las órdenes no gastan turno y sin compañero no valen', () => {
    const g = mateRoom();
    const r = applyCommand(g, { type: 'CompanionOrder', engage: 'passive', style: 'fisico' });
    expect(r.ok).toBe(true);
    expect(r.state.turn).toBe(g.turn);
    expect(r.state.companion?.orders).toEqual({ engage: 'passive', style: 'fisico' });
    expect(applyCommand(makeGame(ROOM), { type: 'CompanionOrder', engage: 'passive' })).toMatchObject({ ok: false, reason: 'no_companion' });
  });

  it('el equipo cambia sus estadísticas: la vestimenta suma defensa y la joya vida máxima', () => {
    let s = pickMate(village(), 'piedra');
    const before = s.allies.find((a) => a.companion);
    own(s, 'coraza_de_pizarra');
    own(s, 'anillo_vigor');
    s = run(s, { type: 'CompanionGive', itemId: 'coraza_de_pizarra' });
    s = run(s, { type: 'CompanionGive', itemId: 'anillo_vigor' });
    const after = s.allies.find((a) => a.companion);
    expect(after?.defense).toBe((before?.defense ?? 0) + 4);
    expect(after?.maxHp).toBe((before?.maxHp ?? 0) + 5);
    expect(after?.hp).toBe((before?.hp ?? 0) + 5); // la vida extra llega llena
    expect(s.player.armors).not.toContain('coraza_de_pizarra');
    // Quitárselo lo devuelve a tu equipaje.
    s = run(s, { type: 'CompanionTake', itemId: 'coraza_de_pizarra' });
    expect(s.player.armors).toContain('coraza_de_pizarra');
    expect(s.companion?.equipment.armor).toBeNull();
    expect(s.allies.find((a) => a.companion)?.defense).toBe(before?.defense);
  });

  it('dar algo que tú llevabas puesto te lo quita; dar otra pieza al mismo hueco te devuelve la anterior', () => {
    let s = pickMate(village(), 'piedra');
    own(s, 'hoja_afilada');
    own(s, 'kunai_de_hierro');
    s.player.equipment.weapon = 'hoja_afilada';
    s = run(s, { type: 'CompanionGive', itemId: 'hoja_afilada' });
    expect(s.player.equipment.weapon).toBeNull();
    expect(s.companion?.equipment.weapon).toBe('hoja_afilada');
    s = run(s, { type: 'CompanionGive', itemId: 'kunai_de_hierro' });
    expect(s.companion?.equipment.weapon).toBe('kunai_de_hierro');
    expect(s.player.weapons).toContain('hoja_afilada');
    expect(s.player.weapons).not.toContain('kunai_de_hierro');
  });

  it('solo lleva equipo que ya conoces y sin maldición; las pociones, solo sanación y kiro ya identificadas', () => {
    const s = pickMate(village(), 'piedra');
    s.player.weapons.push('hoja_afilada'); // sin identificar
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'hoja_afilada' })).toMatchObject({ ok: false, reason: 'not_identified' });
    s.player.identified.push('anillo_hambre');
    s.player.trinkets.push('anillo_hambre');
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'anillo_hambre' })).toMatchObject({ ok: false, reason: 'cursed' });
    s.player.inventory['pocion:sanacion'] = 2;
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'pocion:sanacion' })).toMatchObject({ ok: false, reason: 'not_identified' });
    s.player.known.push('pocion:sanacion', 'pocion:veneno');
    s.player.inventory['pocion:veneno'] = 1;
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'pocion:veneno' })).toMatchObject({ ok: false, reason: 'cannot_give' });
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'pocion:sanacion', count: 2 }).state.companion?.bag).toEqual({ 'pocion:sanacion': 2 });
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'inexistente' })).toMatchObject({ ok: false, reason: 'cannot_give' });
    delete s.player.inventory.shuriken;
    expect(applyCommand(s, { type: 'CompanionGive', itemId: 'shuriken' })).toMatchObject({ ok: false, reason: 'no_item' });
  });

  it('en la aldea dar y quitar es gratis; fuera cuesta una ronda', () => {
    const s = pickMate(village(), 'piedra');
    own(s, 'cota_de_laminas');
    const free = applyCommand(s, { type: 'CompanionGive', itemId: 'cota_de_laminas' });
    expect(free.state.turn).toBe(s.turn);
    const g = mateRoom();
    own(g, 'cota_de_laminas');
    const paid = applyCommand(g, { type: 'CompanionGive', itemId: 'cota_de_laminas' });
    expect(paid.ok).toBe(true);
    expect(paid.state.turn).toBe(g.turn + 1);
  });
});

// ---------- Baúl ----------

describe('Hito 7.3: el baúl de la aldea', () => {
  it('guarda y devuelve equipo y objetos junto a él; lejos no responde', () => {
    let s = village();
    own(s, 'hoja_afilada');
    own(s, 'anillo_vigor');
    s.player.inventory.shuriken = 5;
    const far = npcOf(s, VILLAGE_NPCS.baul);
    stand(s, { x: far.pos.x + 6, y: far.pos.y + 6 });
    expect(applyCommand(s, { type: 'ChestPut', npcId: far.id, itemId: 'shuriken', count: 2 })).toMatchObject({ ok: false, reason: 'not_at_chest' });
    const id = beside(s, VILLAGE_NPCS.baul);
    s.player.equipment.weapon = 'hoja_afilada';
    const t = s.turn;
    s = run(s, { type: 'ChestPut', npcId: id, itemId: 'hoja_afilada' });
    s = run(s, { type: 'ChestPut', npcId: id, itemId: 'anillo_vigor' });
    s = run(s, { type: 'ChestPut', npcId: id, itemId: 'shuriken', count: 2 });
    expect(s.turn).toBe(t);
    expect(s.player.equipment.weapon).toBeNull();
    expect(s.player.weapons).toEqual([]);
    expect(s.player.inventory.shuriken).toBe(3);
    expect(s.world?.chest).toEqual({ weapons: ['hoja_afilada'], armors: [], trinkets: ['anillo_vigor'], items: { shuriken: 2 } });
    s = run(s, { type: 'ChestTake', npcId: id, itemId: 'shuriken', count: 5 }); // más de lo que hay: saca lo que hay
    s = run(s, { type: 'ChestTake', npcId: id, itemId: 'hoja_afilada' });
    expect(s.player.inventory.shuriken).toBe(5);
    expect(s.player.weapons).toEqual(['hoja_afilada']);
    expect(s.world?.chest.items).toEqual({});
    expect(applyCommand(s, { type: 'ChestTake', npcId: id, itemId: 'hoja_afilada' })).toMatchObject({ ok: false, reason: 'no_item' });
  });

  it('el baúl y la partida sobreviven a un guardado en JSON', () => {
    let s = pickMate(village(), 'marea');
    own(s, 'hoja_afilada');
    s = run(s, { type: 'CompanionGive', itemId: 'hoja_afilada' });
    const back = JSON.parse(JSON.stringify(s)) as GameState;
    expect(back.schemaVersion).toBe(SCHEMA_VERSION);
    expect(back.companion?.equipment.weapon).toBe('hoja_afilada');
    expect(back.world?.heroes).toHaveLength(5);
  });
});

// ---------- Combate ----------

describe('Hito 7.3: el compañero en combate', () => {
  const pairRoom = ['##########', '#@E......#', '#.#......#', '##########'];

  it('normal: ataca al enemigo que tiene al lado', () => {
    const g = mateRoom({ style: 'fisico' }, (s) => {
      s.allies[0].pos = { x: 1, y: 2 };
    }, 'ascua', 'piedra', pairRoom);
    const r = applyCommand(g, { type: 'Wait' }).state;
    expect(hpOf(r)).toBeLessThan(80);
  });

  it('no atacar: no toca a nadie aunque lo tenga al lado', () => {
    const g = mateRoom({ engage: 'passive', style: 'fisico' }, undefined, 'ascua', 'piedra', pairRoom);
    expect(hpOf(applyCommand(g, { type: 'Wait' }).state)).toBe(80);
  });

  it('solo si atacas: espera a que tú ataques y entonces golpea', () => {
    const g = mateRoom({ engage: 'assist', style: 'fisico' }, undefined, 'ascua', 'piedra', pairRoom);
    const quiet = applyCommand(g, { type: 'Wait' }).state;
    expect(hpOf(quiet)).toBe(80);
    const hit = applyCommand(g, { type: 'BasicAttack', target: { x: 2, y: 1 } }).state;
    const mine = 80 - hpOf(applyCommand(mateRoom({ engage: 'passive' }, undefined, 'ascua', 'piedra', pairRoom), { type: 'BasicAttack', target: { x: 2, y: 1 } }).state);
    expect(80 - hpOf(hit)).toBeGreaterThan(mine); // tu golpe y el suyo
  });

  it('físico: el arma que lleva pega más que los puños', () => {
    const bare = mateRoom({ style: 'fisico' }, undefined, 'ascua', 'piedra', pairRoom);
    const armed = mateRoom({ style: 'fisico' }, (s) => {
      (s.companion as NonNullable<GameState['companion']>).equipment.weapon = 'hoja_de_ceniza';
    }, 'ascua', 'piedra', pairRoom);
    const dBare = 80 - hpOf(applyCommand(bare, { type: 'Wait' }).state);
    const dArmed = 80 - hpOf(applyCommand(armed, { type: 'Wait' }).state);
    expect(dArmed - dBare).toBe(3); // Hoja de ceniza: +3 de poder
  });

  it('técnicas: gasta kiro en lanzar la suya (un Rayo usa Aguja Resonante) y no se mueve de tu lado', () => {
    const g = mateRoom({ style: 'tecnicas' }, undefined, 'ascua', 'rayo', ['##########', '#@..E....#', '#.......E#', '##########']);
    const before = g.companion?.kiro ?? 0;
    const r = applyCommand(g, { type: 'Wait' });
    expect(r.state.companion?.kiro).toBeLessThan(before);
    expect(hpOf(r.state)).toBeLessThan(80);
    expect(r.events.some((e) => e.type === 'MateCast' && e.techniqueId === 'aguja_resonante')).toBe(true);
  });

  it('físico: nunca gasta kiro en atacar', () => {
    const g = mateRoom({ style: 'fisico' }, undefined, 'ascua', 'rayo', ['##########', '#@..E....#', '#.......E#', '##########']);
    expect(applyCommand(g, { type: 'Wait' }).state.companion?.kiro).toBe(g.companion?.kiro);
  });

  it('sin kiro, el estilo técnicas recurre al arma', () => {
    const g = mateRoom({ style: 'tecnicas' }, (s) => {
      (s.companion as NonNullable<GameState['companion']>).kiro = 0;
    }, 'ascua', 'piedra', pairRoom);
    expect(hpOf(applyCommand(g, { type: 'Wait' }).state)).toBeLessThan(80);
  });

  it('va siempre pegado a ti: si te alejas, vuelve a estar a una casilla', () => {
    let g = mateRoom({ engage: 'passive' }, undefined, 'ascua', 'piedra', ['##############', '#@...........#', '#............#', '##############']);
    for (let i = 0; i < 8; i++) {
      g = run(g, { type: 'Move', dx: 1, dy: 0 });
      const a = g.allies.find((x) => x.companion);
      expect(Math.max(Math.abs((a?.pos.x ?? 0) - g.player.pos.x), Math.abs((a?.pos.y ?? 0) - g.player.pos.y))).toBeLessThanOrEqual(1);
    }
  });

  it('con armadura recibe menos daño', () => {
    const hurt = (armor: string | null): number => {
      const g = mateRoom({ engage: 'passive' }, (s) => {
        const rec = s.companion as NonNullable<GameState['companion']>;
        rec.equipment.armor = armor;
        s.allies[0].pos = { x: 3, y: 1 };
        s.player.pos = { x: 9, y: 2 };
        s.enemies[0].power = 6;
        s.enemies[0].pos = { x: 4, y: 1 };
        s.enemies[0].alert = 5;
        s.enemies[0].lastSeen = { x: 9, y: 2 };
        s.allies[0].defense = armor ? 4 : 0;
      }, 'ascua', 'piedra', ['##########', '#@.......#', '#E.......#', '##########']);
      const before = g.allies[0].hp;
      return before - applyCommand(g, { type: 'Wait' }).state.allies[0].hp;
    };
    expect(hurt(null)).toBeGreaterThan(0);
    expect(hurt('coraza_de_pizarra')).toBeLessThan(hurt(null));
  });
});

describe('Hito 7.3: pociones y arrojadizas del compañero', () => {
  it('se bebe una poción de sanación cuando le queda la mitad de vida o menos', () => {
    const g = mateRoom({ engage: 'passive' }, (s) => {
      const rec = s.companion as NonNullable<GameState['companion']>;
      rec.bag['pocion:sanacion'] = 2;
      s.allies[0].hp = Math.floor(s.allies[0].maxHp * BALANCE.companion.drinkBelow) - 2;
    });
    const hp0 = g.allies[0].hp;
    const r = applyCommand(g, { type: 'Wait' }).state;
    expect(r.allies[0].hp).toBeGreaterThan(hp0);
    expect(r.companion?.bag['pocion:sanacion']).toBe(1);
    // Con la vida alta no la gasta.
    const healthy = applyCommand(mateRoom({ engage: 'passive' }, (s) => ((s.companion as NonNullable<GameState['companion']>).bag['pocion:sanacion'] = 2)), { type: 'Wait' }).state;
    expect(healthy.companion?.bag['pocion:sanacion']).toBe(2);
  });

  it('si tú estás muy mal y él bien, te da su poción', () => {
    const g = mateRoom({ engage: 'passive' }, (s) => {
      (s.companion as NonNullable<GameState['companion']>).bag['pocion:sanacion'] = 1;
      s.player.hp = 3;
    });
    const r = applyCommand(g, { type: 'Wait' }).state;
    expect(r.player.hp).toBeGreaterThan(3);
    expect(r.companion?.bag['pocion:sanacion']).toBeUndefined();
  });

  it('lanza arrojadizas a distancia y, si las recoges tú, vuelven a su carcaj', () => {
    const rows = ['############', '#@.........#', '#..........#', '#.........E#', '############'];
    const g = mateRoom({ style: 'fisico' }, (s) => {
      const rec = s.companion as NonNullable<GameState['companion']>;
      rec.quiver.shuriken = 5;
      s.allies[0].pos = { x: 2, y: 2 };
      s.enemies[0].pos = { x: 8, y: 3 };
    }, 'ascua', 'piedra', rows);
    const r = applyCommand(g, { type: 'Wait' });
    expect(r.events.some((e) => e.type === 'MateThrew')).toBe(true);
    expect(hpOf(r.state)).toBeLessThan(80);
    // Fuerza que lo lanzado caiga al suelo (sin romperse ni clavarse): se marca como suya y tú la recoges.
    const drop = structuredClone(r.state);
    drop.drops = [{ pos: { x: 2, y: 1 }, itemId: 'shuriken', count: 2, owner: 'companion' }];
    (drop.companion as NonNullable<GameState['companion']>).orders.engage = 'passive';
    const quiver0 = drop.companion?.quiver.shuriken ?? 0;
    const inv0 = drop.player.inventory.shuriken ?? 0;
    const got = run(drop, { type: 'Move', dx: 1, dy: 0 });
    expect(got.companion?.quiver.shuriken).toBe(quiver0 + 2);
    expect(got.player.inventory.shuriken ?? 0).toBe(inv0);
    expect(got.drops).toHaveLength(0);
  });
});

describe('Hito 7.3: apoyo, caída y descanso', () => {
  it('una Marea cura a quien lo necesita con su técnica', () => {
    const g = mateRoom({ engage: 'passive' }, (s) => {
      s.player.level = 4;
      s.companion = newCompanion('marea', 4, { engage: 'passive', style: 'mixto' });
      const st = companionStatsOf(4, s.companion, s.player);
      s.allies[0] = { ...s.allies[0], kind: companionKind('marea'), maxHp: st.maxHp, hp: st.maxHp, power: st.power, defense: st.defense };
      s.player.hp = 5;
    });
    const r = applyCommand(g, { type: 'Wait' });
    expect(r.events.some((e) => e.type === 'MateCast' && e.techniqueId === 'rocio_restaurador')).toBe(true);
    expect(r.state.player.hp).toBeGreaterThan(5);
  });

  it('al caer no pierde su equipo y la aldea lo deja como nuevo', () => {
    let s = pickMate(village(), 'piedra');
    own(s, 'cota_de_laminas');
    s = run(s, { type: 'CompanionGive', itemId: 'cota_de_laminas' });
    s.companion = { ...(s.companion as NonNullable<GameState['companion']>), hp: 0, kiro: 0, downed: true };
    s.allies = [];
    const id = beside(s, VILLAGE_NPCS.santuario);
    s = run(s, { type: 'Choose', npcId: id, optionId: 'rezar' });
    expect(s.companion?.downed).toBe(false);
    expect(s.companion?.equipment.armor).toBe('cota_de_laminas');
    expect(s.companion?.kiro).toBeGreaterThan(0);
  });

  it('el nivel del jugador lo hace más fuerte', () => {
    const rec = newCompanion('piedra', 1);
    expect(companionStatsOf(5, rec, null).maxHp).toBe(companionStatsOf(1, rec, null).maxHp + 4 * BALANCE.companion.hpPerLevel);
  });
});
