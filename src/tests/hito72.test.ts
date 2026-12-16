import { describe, expect, it } from 'vitest';
import { CHEST_LOOT, LACQUER_LOOT, lootTableFor } from '../content/items';
import { THROWABLES } from '../content/weapons';

const share = (table: readonly { kind: string; weight: number }[], kind: string): number => {
  const total = table.reduce((n, e) => n + e.weight, 0);
  return table.filter((e) => e.kind === kind).reduce((n, e) => n + e.weight, 0) / total;
};

describe('Hito 7.2: arrojadizas y armas', () => {
  it('las arrojadizas llegan lejos pero se rompen con frecuencia', () => {
    expect(THROWABLES.shuriken.range).toBe(8);
    expect(THROWABLES.kunai_arrojadizo.range).toBe(7);
    expect(THROWABLES.senbon.range).toBe(9);
    for (const t of Object.values(THROWABLES)) {
      expect(t.range).toBeGreaterThanOrEqual(7);
      if (!t.warp) expect(t.breakChance).toBeGreaterThanOrEqual(0.3); // la kunai de marca no se rompe: es el ancla del salto
    }
  });

  it('las armas cuerpo a cuerpo salen poco: menos de una de cada ocho en el cofre y menos de una de cuatro en el lacado', () => {
    for (const floor of [1, 2, 3, 6, 12, 20, 30, 45, 60, 69]) {
      expect(share(lootTableFor(floor, CHEST_LOOT), 'weapon')).toBeLessThan(0.125);
      expect(share(lootTableFor(floor, LACQUER_LOOT), 'weapon')).toBeLessThan(0.25);
    }
  });
});
