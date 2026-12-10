import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../content/enemies';
import { applyCommand } from '../core/engine';
import { effectivenessNotice, interactTarget } from '../core/interactTarget';
import { canWear } from '../core/combat';
import type { Enemy, GameEvent, Npc } from '../core/types';
import { createEnemy } from '../dungeon/spawn';
import { makeGame } from './helpers';

const merchant = (x: number, y: number): Npc => ({ id: 'npc-m', kind: 'mercader', pos: { x, y }, used: false, stock: [] });

describe('escalera con un vendedor al lado', () => {
  const room = ['#######', '#@.>..#', '#######'];

  it('de pie sobre la escalera, la tecla de acción baja aunque haya un vendedor pegado', () => {
    const g = makeGame(room, (s) => {
      s.player.pos = { x: 3, y: 1 };
      s.npcs.push(merchant(4, 1));
    });
    expect(interactTarget(g)).toEqual({ x: 3, y: 1 });
    const r = applyCommand(g, { type: 'Interact', target: interactTarget(g)! });
    expect(r.ok).toBe(true);
    expect(r.events.some((e) => e.type === 'NpcTalked')).toBe(false);
  });

  it('lejos de la escalera, la tecla de acción sigue hablando con el vendedor', () => {
    const g = makeGame(room, (s) => {
      s.npcs.push(merchant(2, 1));
    });
    expect(interactTarget(g)).toEqual({ x: 2, y: 1 });
  });

  it('con un jefe vivo la escalera sigue sellada y no tapa a nadie', () => {
    const g = makeGame(room, (s) => {
      s.player.pos = { x: 3, y: 1 };
      s.enemies.push({ ...createEnemy(ENEMIES.sokan_predicador, 'b', { x: 5, y: 1 }, 1) } as Enemy);
      s.npcs.push(merchant(4, 1));
    });
    expect(interactTarget(g)).toEqual({ x: 4, y: 1 });
  });
});

describe('aviso de efectividad', () => {
  const dmg = (mult?: number, targetId = 'e1'): GameEvent => ({ type: 'DamageApplied', targetId, amount: 3, source: 'ataque_basico', ...(mult === undefined ? {} : { mult }) });

  it('avisa cuando el golpe es muy eficaz o poco eficaz', () => {
    expect(effectivenessNotice([dmg(1.5)])).toMatch(/Muy eficaz/);
    expect(effectivenessNotice([dmg(0.75)])).toMatch(/Poco eficaz/);
  });

  it('no avisa con daño normal ni cuando es el jugador quien lo recibe', () => {
    expect(effectivenessNotice([dmg()])).toBeNull();
    expect(effectivenessNotice([dmg(1.5, 'player')])).toBeNull();
  });
});

describe('armaduras por clase y Fuerza', () => {
  it('cada clase exige más Fuerza y la pesada aguanta más', () => {
    const g = makeGame(['#####', '#@..#', '#####'], (s) => {
      s.player.armors.push('chaleco_acolchado', 'cota_de_laminas', 'coraza_de_pizarra');
    });
    expect(canWear(g.player, 'chaleco_acolchado')).toBe(true);
    expect(canWear(g.player, 'cota_de_laminas')).toBe(false);
    expect(canWear(g.player, 'coraza_de_pizarra')).toBe(false);
    expect(applyCommand(g, { type: 'EquipArmor', armorId: 'cota_de_laminas' }).reason).toBe('too_weak');
    g.player.strength = 4;
    expect(applyCommand(g, { type: 'EquipArmor', armorId: 'cota_de_laminas' }).ok).toBe(true);
    expect(applyCommand(g, { type: 'EquipArmor', armorId: 'coraza_de_pizarra' }).reason).toBe('too_weak');
    g.player.strength = 5;
    expect(applyCommand(g, { type: 'EquipArmor', armorId: 'coraza_de_pizarra' }).ok).toBe(true);
  });
});
