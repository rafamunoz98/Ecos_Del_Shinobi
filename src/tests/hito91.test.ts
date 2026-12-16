import { describe, expect, it } from 'vitest';
import { BAGS, BASE_SLOTS, STACK_MAX, bagSlots, slotKindOf } from '../content/bags';
import { POTIONS, SCROLLS } from '../content/arcana';
import { applyCommand } from '../core/engine';
import { bagLevel, canHold, capacityOf, gearSellPrice, loadOf, nextBagLevel, roomFor, slotsFor, unitSellPrice } from '../core/inventory';
import type { GameState, Npc } from '../core/types';
import { makeGame, move, wait } from './helpers';

const potionIds = Object.keys(POTIONS).map((k) => `pocion:${k}`);
const scrollIds = Object.keys(SCROLLS).map((k) => `pergamino:${k}`);

const merchantNpc = (x: number, y: number): Npc => ({ id: 'npc-m', kind: 'mercader', pos: { x, y }, used: false, stock: [] });
const shop = (tweak?: (s: GameState) => void): GameState =>
  makeGame(['#########', '#@m.....#', '#.......#', '#########'], (s) => {
    s.player.inventory = {};
    s.player.coins = 500;
    s.npcs.push(merchantNpc(2, 1));
    tweak?.(s);
  });

describe('Hito 9.1: huecos de la mochila', () => {
  it('cada tipo de objeto va a su tipo de hueco y las pilas tienen su tamaño', () => {
    expect(slotKindOf('pocion:sanacion')).toBe('pocion');
    expect(slotKindOf('pergamino:mapa')).toBe('pergamino');
    expect(slotKindOf('shuriken')).toBe('arrojadiza');
    expect(slotKindOf('mat:carbon_vivo')).toBe('material');
    expect(slotKindOf('manual:brasa_circular')).toBe('otro');
    expect(slotsFor('pocion:sanacion', 4)).toBe(1);
    expect(slotsFor('pocion:sanacion', 5)).toBe(2);
    expect(slotsFor('shuriken', 12)).toBe(1);
    expect(slotsFor('shuriken', 13)).toBe(2);
    expect(slotsFor('shuriken', 0)).toBe(0);
  });

  it('sin bolsas hay BASE_SLOTS huecos comunes; llenarlos impide recoger objetos distintos pero no rellenar una pila', () => {
    const g = makeGame(['#####', '#@..#', '#####']);
    g.player.inventory = {};
    expect(capacityOf(g.player).general).toBe(BASE_SLOTS);
    for (const id of potionIds.slice(0, BASE_SLOTS)) g.player.inventory[id] = 1;
    expect(potionIds.length).toBeGreaterThanOrEqual(BASE_SLOTS);
    expect(loadOf(g.player).total).toBe(BASE_SLOTS);
    expect(roomFor(g.player, scrollIds[0], 1)).toBe(0);
    expect(canHold(g.player, scrollIds[0])).toBe(false);
    // Una poción que ya llevas sigue admitiendo unidades hasta llenar su pila.
    expect(roomFor(g.player, potionIds[0], 10)).toBe(STACK_MAX.pocion - 1);
  });

  it('las bolsas especiales añaden huecos solo de su tipo y lo que sobra desborda a los comunes', () => {
    const g = makeGame(['#####', '#@..#', '#####']);
    g.player.inventory = {};
    g.player.bags = { bandolera: 1 };
    const cap = capacityOf(g.player);
    expect(cap.byKind.pocion).toBe(bagSlots('bandolera', 1));
    expect(cap.byKind.pergamino).toBe(0);
    // Las pociones llenan primero la bandolera: los huecos comunes quedan intactos.
    for (const id of potionIds.slice(0, cap.byKind.pocion)) g.player.inventory[id] = 1;
    expect(loadOf(g.player).generalUsed).toBe(0);
    // Los pergaminos solo usan los comunes.
    for (const id of scrollIds.slice(0, BASE_SLOTS)) g.player.inventory[id] = 1;
    expect(loadOf(g.player).generalUsed).toBe(BASE_SLOTS);
    expect(canHold(g.player, potionIds[cap.byKind.pocion])).toBe(false); // bandolera llena y comunes llenos
    // Con comunes libres, la poción de más desborda hacia ellos.
    delete g.player.inventory[scrollIds[0]];
    expect(canHold(g.player, potionIds[cap.byKind.pocion])).toBe(true);
  });

  it('las monedas, esquirlas, llaves y el equipo no ocupan hueco', () => {
    const g = makeGame(['#####', '#@..#', '#####']);
    g.player.inventory = {};
    g.player.coins = 999;
    g.player.shards = 99;
    expect(loadOf(g.player).total).toBe(0);
  });

  it('los niveles de bolsa suman huecos y se acaban en el último', () => {
    for (const bag of Object.values(BAGS)) {
      expect(bagSlots(bag.id, 0)).toBe(0);
      expect(bagSlots(bag.id, bag.levels.length)).toBe(bag.levels.reduce((a, l) => a + l.slots, 0));
      expect(bag.levels.every((l, i) => i === 0 || l.price > bag.levels[i - 1].price)).toBe(true); // cada mejora cuesta más que la anterior
    }
    const g = makeGame(['#####', '#@..#', '#####']);
    g.player.bags = { mochila: 3 };
    expect(nextBagLevel(g.player, 'mochila')).toBeNull();
    expect(bagLevel(g.player, 'mochila')).toBe(3);
    expect(capacityOf(g.player).general).toBe(BASE_SLOTS + bagSlots('mochila', 3));
  });
});

describe('Hito 9.1: recoger con la mochila llena', () => {
  const fill = (g: GameState): void => {
    g.player.inventory = {};
    for (const id of potionIds.slice(0, BASE_SLOTS)) g.player.inventory[id] = STACK_MAX.pocion;
  };

  it('lo que no cabe se queda en el suelo, avisa y no se vuelve a intentar esperando', () => {
    const g = makeGame(['########', '#@.....#', '########'], (s) => {
      fill(s);
      s.drops = [{ pos: { x: 2, y: 1 }, itemId: 'shuriken', count: 3 }];
    });
    const r = applyCommand(g, move(1, 0));
    expect(r.state.player.inventory.shuriken).toBeUndefined();
    expect(r.state.drops).toHaveLength(1);
    expect(r.state.drops[0]).toMatchObject({ itemId: 'shuriken', count: 3, left: true });
    expect(r.state.log.some((l) => l.includes('mochila está llena'))).toBe(true);
    // Esperar con sitio libre no lo recoge (hay que volver a pisar la casilla)...
    delete r.state.player.inventory[potionIds[0]];
    const w = applyCommand(r.state, wait());
    expect(w.state.drops).toHaveLength(1);
    // ...pero al salir y volver, sí.
    const out = applyCommand(w.state, move(1, 0)).state;
    const back = applyCommand(out, move(-1, 0)).state;
    expect(back.player.inventory.shuriken).toBe(3);
    expect(back.drops).toHaveLength(0);
  });

  it('una pila que ya llevas se rellena aunque no haya huecos y el resto se queda', () => {
    const g = makeGame(['########', '#@.....#', '########'], (s) => {
      fill(s);
      s.player.inventory[potionIds[0]] = 2; // le caben 2 más en su pila
      s.drops = [{ pos: { x: 2, y: 1 }, itemId: potionIds[0], count: 5 }];
    });
    const r = applyCommand(g, move(1, 0));
    expect(r.state.player.inventory[potionIds[0]]).toBe(STACK_MAX.pocion);
    expect(r.state.drops[0]).toMatchObject({ itemId: potionIds[0], count: 3, left: true });
  });
});

describe('Hito 9.1: vender y comprar bolsas', () => {
  it('vender entrega monedas (un porcentaje del valor) y quita las unidades', () => {
    const g = shop((s) => {
      s.player.inventory = { shuriken: 5 };
      s.player.coins = 0;
    });
    const unit = unitSellPrice('shuriken');
    expect(unit).toBeGreaterThan(0);
    const r = applyCommand(g, { type: 'Sell', npcId: 'npc-m', itemId: 'shuriken', count: 3 });
    expect(r.ok).toBe(true);
    expect(r.state.player.coins).toBe(unit * 3);
    expect(r.state.player.inventory.shuriken).toBe(2);
    const all = applyCommand(r.state, { type: 'Sell', npcId: 'npc-m', itemId: 'shuriken', count: 99 });
    expect(all.state.player.inventory.shuriken).toBeUndefined();
    expect(all.state.player.coins).toBe(unit * 5);
  });

  it('vender siempre paga menos de lo que cuesta comprar', () => {
    for (const id of potionIds) expect(unitSellPrice(id)).toBeLessThan(POTIONS[id.slice(7)].price);
    for (const id of scrollIds) expect(unitSellPrice(id)).toBeLessThan(SCROLLS[id.slice(10)].price);
  });

  it('el equipo suelto se vende; el puesto no; lo que no tiene valor tampoco', () => {
    const g = shop((s) => {
      s.player.weapons = ['kunai_de_hierro', 'hoja_afilada'];
      s.player.equipment.weapon = 'kunai_de_hierro';
      s.player.coins = 0;
    });
    expect(applyCommand(g, { type: 'Sell', npcId: 'npc-m', itemId: 'kunai_de_hierro' }).reason).toBe('already_equipped');
    const r = applyCommand(g, { type: 'Sell', npcId: 'npc-m', itemId: 'hoja_afilada' });
    expect(r.ok).toBe(true);
    expect(r.state.player.weapons).toEqual(['kunai_de_hierro']);
    expect(r.state.player.coins).toBe(gearSellPrice('hoja_afilada'));
    expect(applyCommand(g, { type: 'Sell', npcId: 'npc-m', itemId: 'espada_inexistente' }).reason).toBe('no_item');
    const junk = shop((s) => {
      s.player.inventory = { cosa_rara: 1 };
    });
    expect(applyCommand(junk, { type: 'Sell', npcId: 'npc-m', itemId: 'cosa_rara' }).reason).toBe('not_sellable');
  });

  it('hay que estar junto al mercader para vender', () => {
    const g = shop((s) => {
      s.player.inventory = { shuriken: 1 };
      s.player.pos = { x: 6, y: 2 };
    });
    expect(applyCommand(g, { type: 'Sell', npcId: 'npc-m', itemId: 'shuriken' }).reason).toBe('not_adjacent');
  });

  it('comprar con la mochila llena se rechaza sin cobrar', () => {
    const g = shop((s) => {
      for (const id of potionIds.slice(0, BASE_SLOTS)) s.player.inventory[id] = 1;
      (s.npcs[s.npcs.length - 1] as Npc).stock = [{ id: 'of-0', itemId: scrollIds[0], count: 1, price: 10, sold: false }];
    });
    const r = applyCommand(g, { type: 'Buy', npcId: 'npc-m', offerId: 'of-0' });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('inventory_full');
    expect(g.player.coins).toBe(500);
  });

  it('comprar una bolsa sube su nivel, cobra el precio y amplía la capacidad', () => {
    const g = shop();
    const next = nextBagLevel(g.player, 'bandolera');
    expect(next).not.toBeNull();
    const r = applyCommand(g, { type: 'BuyBag', npcId: 'npc-m', bagId: 'bandolera' });
    expect(r.ok).toBe(true);
    expect(r.state.player.coins).toBe(500 - (next?.price ?? 0));
    expect(bagLevel(r.state.player, 'bandolera')).toBe(1);
    expect(capacityOf(r.state.player).byKind.pocion).toBe(next?.slots);
    expect(r.events.some((e) => e.type === 'BagBought')).toBe(true);
  });

  it('una bolsa se compra por niveles hasta el máximo, y sin monedas no se compra', () => {
    let g = shop((s) => {
      s.player.coins = 10000;
    });
    for (let i = 0; i < BAGS.cinto.levels.length; i++) {
      const r = applyCommand(g, { type: 'BuyBag', npcId: 'npc-m', bagId: 'cinto' });
      expect(r.ok).toBe(true);
      g = r.state;
    }
    expect(applyCommand(g, { type: 'BuyBag', npcId: 'npc-m', bagId: 'cinto' }).reason).toBe('bag_maxed');
    const poor = shop((s) => {
      s.player.coins = 1;
    });
    expect(applyCommand(poor, { type: 'BuyBag', npcId: 'npc-m', bagId: 'mochila' }).reason).toBe('cannot_afford');
    expect(applyCommand(poor, { type: 'BuyBag', npcId: 'npc-m', bagId: 'maleta' }).reason).toBe('unknown_item');
  });
});
