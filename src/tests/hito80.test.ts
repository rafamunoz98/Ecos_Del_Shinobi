import { describe, expect, it } from 'vitest';
import { CHEST_LOOT, GROUND_LOOT, LACQUER_LOOT, VAULT_EXTRAS } from '../content/items';
import { NPC_BY_FLOOR } from '../content/story';
import { ZONES } from '../content/world';
import { applyDebug } from '../core/engine';
import { createGame } from '../core/newGame';
import { SeedTap } from '../ui/seedTap';

describe('Hito 8.0: activar el modo debug con diez toques seguidos en la semilla', () => {
  it('a la décima toque seguida se completa; a la undécima empieza otra tanda', () => {
    let now = 0;
    const tap = new SeedTap(10, 2000, () => now);
    for (let i = 1; i <= 9; i++) {
      now += 300;
      expect(tap.tap(), `toque ${i}`).toBe(false);
    }
    now += 300;
    expect(tap.tap()).toBe(true);
    now += 300;
    expect(tap.tap()).toBe(false);
  });

  it('si pasas demasiado tiempo entre toques, la cuenta vuelve a empezar', () => {
    let now = 0;
    const tap = new SeedTap(10, 2000, () => now);
    for (let i = 0; i < 9; i++) {
      now += 200;
      tap.tap();
    }
    now += 5000; // una pausa larga
    expect(tap.tap()).toBe(false);
    for (let i = 0; i < 8; i++) {
      now += 200;
      expect(tap.tap()).toBe(false);
    }
    now += 200;
    expect(tap.tap()).toBe(true); // diez desde la pausa
  });

  it('la acción «enable» marca la partida como debug (ya no se guarda) sin cambiar nada más', () => {
    const s = createGame({ seed: 3, affinity: 'ascua', world: true });
    expect(s.debug).toBeNull();
    const r = applyDebug(s, { kind: 'enable' });
    expect(r.state.debug).toEqual({ god: false });
    expect(r.state.player).toEqual(s.player);
    expect(r.state.floor).toBe(s.floor);
  });
});

describe('Hito 8.0: menos pociones y pergaminos, de uno en uno', () => {
  const share = (table: readonly { id: string; weight: number }[], ids: string[]): number => {
    const total = table.reduce((a, e) => a + e.weight, 0);
    return table.filter((e) => ids.includes(e.id)).reduce((a, e) => a + e.weight, 0) / total;
  };
  const ARCANA = ['pocion_azar', 'pergamino_azar'];

  it('en el suelo y en los cofres, pociones y pergaminos son una minoría y vienen de uno en uno', () => {
    expect(share(GROUND_LOOT, ARCANA)).toBeLessThan(0.32);
    expect(share(CHEST_LOOT, ARCANA)).toBeLessThan(0.2);
    expect(share(VAULT_EXTRAS, ARCANA)).toBeLessThan(0.3);
    for (const table of [GROUND_LOOT, CHEST_LOOT, LACQUER_LOOT, VAULT_EXTRAS]) {
      for (const e of table) if (ARCANA.includes(e.id)) expect(e.amount ?? 1, e.id).toBe(1);
    }
  });
});

describe('Hito 8.0: la primera misión no trae mejoras permanentes tempranas', () => {
  it('ni la maestra Sayoko ni el maestro Tobari aparecen en el Bosque del Umbral, y su único altar está en el sector 4', () => {
    const umbral = ZONES[0];
    const inUmbral = Object.entries(NPC_BY_FLOOR).filter(([f]) => Number(f) >= umbral.first && Number(f) <= umbral.last);
    expect(inUmbral.map(([, kind]) => kind)).toEqual(['altar_eco_roto']);
    expect(Number(inUmbral[0][0])).toBe(4);
  });
});
