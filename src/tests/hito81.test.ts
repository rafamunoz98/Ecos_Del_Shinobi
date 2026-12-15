import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { ENEMIES, getEnemy } from '../content/enemies';
import { CAMPAIGN_NOTES } from '../content/campaign_story';
import { DIALOGUES, NPCS, NPC_BY_FLOOR, getRelic } from '../content/story';
import { MAIN_ZONES as ZONES, ZONE_BOSS_FLOORS } from '../content/world';
import { xpToNext } from '../core/combat';
import { applyCommand, applyDebug } from '../core/engine';
import { createGame } from '../core/newGame';
import { Rng } from '../core/rng';
import type { DebugAction, GameState } from '../core/types';
import { createBoss, createEnemy, pickEnemyDef } from '../dungeon/spawn';
import { CREATURES } from '../presentation/art/creatures';
import { SHINOBI_STYLES } from '../presentation/art/shinobi';
import { ZONE_THEMES } from '../presentation/art/themes';
import { makeGame, wait } from './helpers';

const dbg = (s: GameState, a: DebugAction): GameState => applyDebug(s, a).state;
const fresh = (seed = 5): GameState => createGame({ seed, affinity: 'ascua', world: true, debug: true });

describe('Hito 8.1: la campaña larga', () => {
  it('hay nueve zonas encadenadas: cada una se abre al completar la anterior y la última es la final', () => {
    expect(ZONES).toHaveLength(9);
    expect(ZONES[0].requires).toBeNull();
    for (let i = 1; i < ZONES.length; i++) {
      expect(ZONES[i].requires).toBe(ZONES[i - 1].id);
      expect(ZONES[i].first).toBe(ZONES[i - 1].last + 1);
      expect(ZONES[i].recommended).toBeGreaterThan(ZONES[i - 1].recommended);
    }
    expect(ZONES.filter((z) => z.final).map((z) => z.id)).toEqual(['campanario']);
    expect(ZONES[8].bossId).toBe('okane_badajo_mayor');
  });

  it('cada zona tiene su estética distinta y todas las estéticas existen', () => {
    const names = new Set<string>();
    for (const z of ZONES) {
      expect(ZONE_THEMES[z.theme], z.id).toBeDefined();
      names.add(ZONE_THEMES[z.theme].name);
    }
    expect(names.size).toBe(ZONES.length);
  });

  it('cada jefe de zona existe como jefe shinobi con diálogos, reliquia y sprite', () => {
    for (const z of ZONES) {
      const def = getEnemy(z.bossId);
      expect(def, z.id).toBeDefined();
      expect(def?.behavior).toBe('boss');
      expect(def?.family).toBe('shinobi');
      expect(SHINOBI_STYLES[z.bossId], `estilo de ${z.bossId}`).toBeDefined();
      const b = def?.boss;
      expect(b).toBeDefined();
      for (const id of Object.values(b?.dialogues ?? {})) expect(DIALOGUES[id], id).toBeDefined();
      expect(getRelic(b?.relic ?? ''), `reliquia de ${z.bossId}`).toBeDefined();
      // Lo que invoca o alza existe y los objetos de escudo son pasivos.
      if (b?.shield) {
        expect(getEnemy(b.shield.enemy)?.passive, b.shield.enemy).toBe(true);
      }
      if (b?.substitute) expect(getEnemy(b.substitute.enemy)).toBeDefined();
      if (b?.phaseSummon) expect(getEnemy(b.phaseSummon.enemy)?.summoned).toBe(true);
      for (const sk of def?.skills ?? []) if (sk.shape.kind === 'summon') expect(getEnemy(sk.shape.enemy)?.summoned, sk.id).toBe(true);
    }
  });

  it('los jefes son cada vez más duros', () => {
    for (let i = 1; i < ZONES.length; i++) {
      const a = ENEMIES[ZONES[i - 1].bossId];
      const b = ENEMIES[ZONES[i].bossId];
      expect(b.maxHp).toBeGreaterThan(a.maxHp);
      expect(b.power).toBeGreaterThan(a.power);
    }
  });

  it('cada enemigo normal de la campaña tiene sprite propio (estilo de shinobi o criatura) y habilidades válidas', () => {
    for (const e of Object.values(ENEMIES)) {
      for (const sk of e.skills ?? []) {
        if (sk.shape.kind === 'summon') expect(ENEMIES[sk.shape.enemy], `${e.id}→${sk.shape.enemy}`).toBeDefined();
      }
    }
    const campaign = Object.values(ENEMIES).filter((e) => e.minFloor >= 14 && e.minFloor < 99);
    expect(campaign.length).toBeGreaterThanOrEqual(24);
    for (const e of campaign) {
      const drawn = e.family === 'shinobi' ? SHINOBI_STYLES[e.id] : CREATURES[e.id];
      expect(drawn, `arte de ${e.id}`).toBeDefined();
      expect(e.scaleFrom).toBe(e.minFloor);
    }
  });

  it('cada zona tiene enemigos propios y los más débiles de las primeras ya no salen en las profundas', () => {
    for (const z of ZONES.slice(2)) {
      const own = Object.values(ENEMIES).filter((e) => e.minFloor === z.first && e.weight > 0);
      expect(own.length, z.id).toBeGreaterThanOrEqual(3);
    }
    const rng = new Rng(7);
    for (let i = 0; i < 200; i++) {
      const kind = pickEnemyDef(40, rng).id;
      expect(['acechador_hollin', 'aprendiz_renegado', 'cuervo_de_sal', 'larva_de_piedra']).not.toContain(kind);
    }
    // En el Umbral siguen siendo los de siempre.
    for (let i = 0; i < 100; i++) expect(pickEnemyDef(2, rng).minFloor).toBeLessThanOrEqual(2);
  });

  it('los enemigos de zonas hondas escalan desde donde nacen, no desde el sector 1', () => {
    const def = ENEMIES.danzante_de_ceniza;
    expect(createEnemy(def, 'e', { x: 0, y: 0 }, def.minFloor).maxHp).toBe(def.maxHp);
    expect(createEnemy(def, 'e', { x: 0, y: 0 }, def.minFloor + 6).maxHp).toBe(def.maxHp + 6 * BALANCE.enemyScale.hpPerFloor);
    // Los antiguos siguen escalando como siempre.
    expect(createEnemy(ENEMIES.acechador_hollin, 'e', { x: 0, y: 0 }, 5).maxHp).toBe(ENEMIES.acechador_hollin.maxHp + 4 * BALANCE.enemyScale.hpPerFloor);
  });

  it('se puede llegar a cualquier zona: sectores normales con sus enemigos y arena con su jefe', () => {
    for (const z of ZONES) {
      let s = dbg(fresh(), { kind: 'unlockZones' });
      s = dbg(s, { kind: 'goto', zone: z.id, floor: z.first + 1 });
      expect(s.world?.zone).toBe(z.id);
      expect(s.enemies.length).toBeGreaterThan(0);
      for (const e of s.enemies) expect(ENEMIES[e.kind].minFloor, `${z.id}: ${e.kind}`).toBeLessThanOrEqual(z.first + 1);
      s = dbg(s, { kind: 'goto', zone: z.id, floor: z.last });
      expect(s.floor).toBe(z.last);
      expect(s.enemies.some((e) => e.kind === z.bossId)).toBe(true);
    }
  });

  it('cada sector de cada zona genera un mapa con enemigos propios del tramo', () => {
    for (const z of ZONES) {
      for (const f of [z.first, Math.floor((z.first + z.last) / 2)]) {
        const s = dbg(dbg(fresh(11), { kind: 'unlockZones' }), { kind: 'goto', zone: z.id, floor: f });
        expect(s.enemies.length, `${z.id} ${f}`).toBeGreaterThanOrEqual(BALANCE.level.minEnemies);
      }
    }
  });

  it('los maestros y altares de las zonas nuevas existen y no caen en el sector del jefe', () => {
    for (const [floor, kind] of Object.entries(NPC_BY_FLOOR)) {
      expect(NPCS[kind], kind).toBeDefined();
      expect(ZONE_BOSS_FLOORS).not.toContain(Number(floor));
    }
    for (const z of ZONES.slice(2)) {
      const kinds = Object.entries(NPC_BY_FLOOR).filter(([f]) => Number(f) >= z.first && Number(f) < z.last).map(([, k]) => k);
      expect(kinds.some((k) => k !== 'altar_eco_roto'), `maestro en ${z.id}`).toBe(true);
    }
  });

  it('las notas nuevas caen en sectores reales y no sobre la arena del jefe', () => {
    const last = ZONES[ZONES.length - 1].last;
    for (const n of Object.values(CAMPAIGN_NOTES)) {
      expect(n.floor).toBeLessThan(last);
      expect(ZONE_BOSS_FLOORS).not.toContain(n.floor);
    }
  });

  it('la curva de experiencia lleva a un nivel cercano al recomendado de cada zona (y no al tope antes de la última)', () => {
    const arrivals: number[] = [];
    let cum = 0;
    const levelOf = (): number => {
      let l = 1;
      let r = cum;
      while (l < BALANCE.xp.maxLevel && r >= xpToNext(l)) {
        r -= xpToNext(l);
        l++;
      }
      return l;
    };
    for (const z of ZONES) {
      arrivals.push(levelOf());
      for (let f = z.first; f <= z.last; f++) {
        const boss = f === z.last;
        const cap = Math.min(BALANCE.level.maxEnemies, BALANCE.level.maxEnemiesByFloor[f - 1] ?? BALANCE.level.maxEnemies);
        const pool = Object.values(ENEMIES).filter((e) => e.minFloor <= f && (e.maxFloor ?? Infinity) >= f && e.weight > 0);
        const tw = pool.reduce((a, e) => a + e.weight, 0);
        const avg = pool.reduce((a, e) => a + e.xp * e.weight, 0) / tw;
        cum += (boss ? ENEMIES[z.bossId].xp * BALANCE.xp.bossMult : cap * 0.9 * avg) * (1 + BALANCE.xp.depthBonus * (f - 1)) + BALANCE.xp.clearBase + BALANCE.xp.clearPerFloor * f;
      }
    }
    arrivals.forEach((lvl, i) => expect(Math.abs(lvl - ZONES[i].recommended), `${ZONES[i].id}: nivel ${lvl}`).toBeLessThanOrEqual(5));
    expect(levelOf()).toBeLessThan(BALANCE.xp.maxLevel + 1);
    expect(arrivals[arrivals.length - 1]).toBeLessThan(BALANCE.xp.maxLevel);
  });

  it('robo de vida: el Colmillo de Gyōkō cura a su dueño con lo que te quita', () => {
    const s = makeGame(['#######', '#@....#', '#######'], (g) => {
      const boss = { ...createBoss(ENEMIES.gyoko_marea_negra, 'enemy-b', { x: 2, y: 1 }), alert: 12 };
      boss.hp = 200;
      g.enemies = [boss];
      g.player.maxHp = g.player.hp = 200;
    });
    let cur = s;
    for (let i = 0; i < 4 && cur.player.hp === 200; i++) cur = applyCommand(cur, wait()).state;
    expect(cur.player.hp).toBeLessThan(200);
    expect(cur.enemies[0].hp).toBeGreaterThan(200);
  });

  it('fuego: las brasas de Kagaribi dejan el suelo ardiendo al liberarse', () => {
    const s = makeGame(['#########', '#@......#', '#########'], (g) => {
      g.enemies = [{ ...createBoss(ENEMIES.kagaribi_pira_muda, 'enemy-b', { x: 2, y: 1 }), alert: 12 }];
      g.player.maxHp = g.player.hp = 300;
    });
    let cur = s;
    let burned = false;
    for (let i = 0; i < 6 && !burned; i++) {
      cur = applyCommand(cur, wait()).state;
      burned = cur.hazards.some((h) => h.kind === 'fire');
    }
    expect(burned).toBe(true);
  });
});
