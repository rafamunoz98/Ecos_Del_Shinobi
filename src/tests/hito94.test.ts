import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AFFINITIES } from '../content/affinities';
import { CHARACTERS, CHARACTER_ORDER, STARTING_ROSTER, kitAt, startingStats, teachableFor } from '../content/characters';
import { ENEMIES, getEnemy } from '../content/enemies';
import { epilogueLines, endingFacts, ENDING_ORDER } from '../content/endings';
import { echoKind, parseEcho } from '../content/echo';
import { BASE_HERO_IDS, HEROES, HERO_IDS, NEW_HERO_IDS, STARTING_HEROES, heroFor } from '../content/heroes';
import { HERO_TECHNIQUES } from '../content/hero_techniques';
import { RECRUITS, isRecruitKind, isRivalKind, recruitFloor, recruitKind, recruitsInVillage, recruitsOnFloor, rivalKind } from '../content/recruits';
import { TECHNIQUES, learnableFor, techniquesFor } from '../content/techniques';
import { ZONES, ZONE_BOSS_FLOORS } from '../content/world';
import { companionKind, getAllyDef } from '../content/allies';
import { companionTechniques, supportedByCompanion } from '../content/companions';
import { applyCommand, applyDebug } from '../core/engine';
import { createGame, SCHEMA_VERSION } from '../core/newGame';
import type { Enemy, GameState, HeroId, Npc, StatusId } from '../core/types';
import { createEnemy } from '../dungeon/spawn';
import { loadUnlocked, unlockHeroForever } from '../presentation/heroStore';
import { loadSave, saveGame } from '../presentation/saveStore';
import { neutralizeHero, wait } from './helpers';

/** Partida de sala con un personaje REAL; `passive` = false deja el resto igual pero sin su pasiva (el control). */
function withHero(rows: string[], hero: HeroId, tweak?: (s: GameState) => void, passive = true): GameState {
  const s = createGame({ seed: 1, room: rows, hero });
  s.floorEnemies = 99;
  neutralizeHero(s);
  s.player.passive = passive ? CHARACTERS[hero].passive.id : null;
  s.player.hp = s.player.maxHp;
  tweak?.(s);
  return s;
}
const foe = (id: string, x: number, y: number, extra: Partial<Enemy> = {}): Enemy => ({ ...createEnemy(ENEMIES.larva_de_piedra, id, { x, y }, 1), alert: 12, lastSeen: null, ...extra });
const hpOf = (s: GameState, id: string): number => s.enemies.find((e) => e.id === id)?.hp ?? 0;
const useTech = (s: GameState, techniqueId: string, target: { x: number; y: number }) => applyCommand(s, { type: 'UseTechnique', techniqueId, target });
const STILL = { power: 0, aggroRange: 0 } as const;

// ---------- El reparto ----------

describe('Hito 9.4: los dieciséis personajes', () => {
  it('son los cinco de siempre y once nuevos, con identidad propia y una afinidad válida', () => {
    expect(BASE_HERO_IDS).toHaveLength(5);
    expect(NEW_HERO_IDS).toHaveLength(11);
    expect(HERO_IDS).toHaveLength(16);
    expect(new Set(HERO_IDS).size).toBe(16);
    for (const id of HERO_IDS) {
      const h = heroFor(id);
      expect(h.id).toBe(id);
      expect(AFFINITIES).toContain(h.affinity);
      expect(h.name.length).toBeGreaterThan(3);
      expect(h.blurb.length).toBeGreaterThan(30);
    }
    for (const a of AFFINITIES) expect(HEROES[a].affinity).toBe(a);
  });

  it('todos los nuevos tienen nombre, epíteto, rol y pasiva propios', () => {
    expect(new Set(HERO_IDS.map((h) => heroFor(h).name)).size).toBe(16);
    expect(new Set(HERO_IDS.map((h) => heroFor(h).epithet)).size).toBe(16);
    expect(new Set(HERO_IDS.map((h) => CHARACTERS[h].role)).size).toBe(16);
    expect(new Set(HERO_IDS.map((h) => CHARACTERS[h].passive.id)).size).toBe(16);
  });

  it('solo se empieza con dos (Tōma y Momoka); el resto hay que reclutarlo', () => {
    expect([...STARTING_HEROES].sort()).toEqual(['piedra', 'rayo']);
    expect([...STARTING_ROSTER].sort()).toEqual(['piedra', 'rayo']);
    expect(CHARACTER_ORDER).toEqual(HERO_IDS);
  });

  it('cada kit son tres técnicas que existen, con niveles 1, 4 y 8', () => {
    for (const id of HERO_IDS) {
      const kit = CHARACTERS[id].kit;
      expect(kit.map((k) => k.level), id).toEqual([1, 4, 8]);
      for (const k of kit) expect(TECHNIQUES[k.techniqueId], `${id}:${k.techniqueId}`).toBeDefined();
    }
  });

  it('las estadísticas de partida son razonables (nada por debajo de 1 de vida ni de poder)', () => {
    for (const id of HERO_IDS) {
      const st = startingStats(id);
      expect(st.maxHp, id).toBeGreaterThanOrEqual(10);
      expect(st.power, id).toBeGreaterThanOrEqual(1);
      expect(st.maxKiro, id).toBeGreaterThanOrEqual(4);
    }
  });

  it('las técnicas propias solo salen del kit: ni manuales, ni maestros, ni por nivel', () => {
    expect(HERO_TECHNIQUES.length).toBeGreaterThanOrEqual(20);
    for (const t of HERO_TECHNIQUES) {
      expect(t.heroOnly, t.id).toBe(true);
      expect(TECHNIQUES[t.id]).toBe(t);
    }
    const own = new Set(HERO_TECHNIQUES.map((t) => t.id));
    for (const a of AFFINITIES) {
      for (let lv = 1; lv <= 8; lv++) for (const id of techniquesFor(a, lv)) expect(own.has(id), id).toBe(false);
      for (const id of learnableFor(a)) expect(own.has(id), id).toBe(false);
    }
    for (const id of HERO_IDS) {
      const h = heroFor(id);
      for (const t of teachableFor({ hero: id, affinity: h.affinity, affinity2: null })) expect(own.has(t), `${id}:${t}`).toBe(false);
    }
  });

  it('los kits mezclan afinidades a propósito, y siguen siendo técnicas de verdad', () => {
    const elements = (id: HeroId): Set<string | null> => new Set(CHARACTERS[id].kit.map((k) => TECHNIQUES[k.techniqueId].affinity));
    expect(elements('sojiro').has('marea')).toBe(true); // piedra con curación de agua
    expect(elements('sota').has('ascua')).toBe(true); // viento con fuego
    expect(elements('kagetora').size).toBe(1);
    for (const id of HERO_IDS) {
      for (const k of CHARACTERS[id].kit) {
        const d = TECHNIQUES[k.techniqueId];
        expect(Boolean(d.damage || d.heal || d.selfStatus || d.summon || d.inflict || d.target.kind === 'blink' || d.target.kind === 'barrier'), `${id}:${k.techniqueId}`).toBe(true);
      }
    }
  });

  it('cada personaje tiene su compañero, su eco y su rival de duelo', () => {
    for (const id of HERO_IDS) {
      expect(getAllyDef(companionKind(id))?.companion).toBe(id);
      expect(getEnemy(echoKind(id))?.affinity).toBe(heroFor(id).affinity);
      expect(getEnemy(rivalKind(id))?.name).toBe(heroFor(id).name);
      expect(isRivalKind(rivalKind(id))).toBe(true);
    }
  });

  it('los compañeros nuevos saben usar al menos una técnica de su kit', () => {
    for (const id of NEW_HERO_IDS) {
      expect(companionTechniques(id, 8).length, id).toBeGreaterThanOrEqual(2);
      for (const t of companionTechniques(id, 8)) expect(supportedByCompanion(t)).toBe(true);
    }
  });
});

// ---------- Arranque ----------

describe('Hito 9.4: empezar con un personaje nuevo', () => {
  it('con cada uno: estadísticas, pasiva, afinidad y solo la primera técnica del kit', () => {
    for (const id of HERO_IDS) {
      const s = createGame({ seed: 3, hero: id });
      const st = startingStats(id);
      expect(s.player.hero, id).toBe(id);
      expect(s.player.affinity, id).toBe(heroFor(id).affinity);
      expect(s.player.passive, id).toBe(CHARACTERS[id].passive.id);
      expect(s.player.maxHp, id).toBe(st.maxHp);
      expect(s.player.techniques, id).toEqual(kitAt(id, 1));
      expect(s.player.techniques).toHaveLength(1);
    }
  });

  it('`affinity` sigue valiendo como atajo para los cinco originales', () => {
    expect(createGame({ seed: 3, affinity: 'rayo' }).player.hero).toBe('rayo');
    expect(createGame({ seed: 3, hero: 'senri', affinity: 'rayo' }).player.hero).toBe('senri');
  });

  it('sin elegir, se sortea uno de los cinco originales con la semilla (como siempre)', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) seen.add(createGame({ seed, room: ['###', '#@#', '###'] }).player.hero);
    for (const h of seen) expect((BASE_HERO_IDS as readonly string[]).includes(h)).toBe(true);
    expect(seen.size).toBeGreaterThan(2);
  });

  it('el kit se desbloquea con el nivel: la 2.ª técnica al 4 y la 3.ª al 8', () => {
    const s = createGame({ seed: 4, room: ['#####', '#@..#', '#####'], hero: 'kozan' });
    s.floorEnemies = 99;
    const kit = CHARACTERS.kozan.kit.map((k) => k.techniqueId);
    const knows = (g: GameState, id: string): boolean => g.player.techniques.includes(id) || g.player.grimoire.includes(id);
    const lvl4 = applyDebug(s, { kind: 'levels', amount: 3 }).state; // nivel 4
    expect(lvl4.player.level).toBe(4);
    expect(knows(lvl4, kit[0])).toBe(true);
    expect(knows(lvl4, kit[1])).toBe(true);
    expect(knows(lvl4, kit[2])).toBe(false);
    const lvl8 = applyDebug(lvl4, { kind: 'levels', amount: 4 }).state;
    expect(lvl8.player.level).toBe(8);
    expect(knows(lvl8, kit[2])).toBe(true);
  });
});

// ---------- Pasivas ----------

describe('Hito 9.4: las pasivas de los once nuevos', () => {
  it('Corazón Desbocado (Gōdai): con menos de la mitad de vida, ×1,5 al golpear y ×1,3 con técnicas', () => {
    const basic = (hp: number): number => {
      const s = withHero(['#####', '#@..#', '#####'], 'gondai', (g) => {
        g.player.hp = hp;
        g.enemies.push(foe('m1', 2, 1, { hp: 99, maxHp: 99, ...STILL }));
      });
      return 99 - hpOf(applyCommand(s, { type: 'BasicAttack', target: { x: 2, y: 1 } }).state, 'm1');
    };
    const full = basic(999);
    const low = basic(3);
    expect(low).toBeGreaterThan(full);
    expect(low / full).toBeGreaterThan(1.3);
    const tech = (hp: number): number => {
      const s = withHero(['######', '#@.E.#', '######'], 'gondai', (g) => {
        g.player.hp = hp;
        g.player.kiro = 10;
        g.player.techniques = ['puno_ardiente'];
        g.enemies.push(foe('m1', 2, 1, { hp: 99, maxHp: 99, defense: 0, ...STILL }));
      });
      return 99 - hpOf(useTech(s, 'puno_ardiente', { x: 1, y: 1 }).state, 'm1');
    };
    expect(tech(3)).toBeGreaterThan(tech(999));
  });

  it('Armadura de Trueno (Raizō): quien le golpea cuerpo a cuerpo recibe una descarga', () => {
    const run = (passive: boolean): number => {
      const s = withHero(['#####', '#@..#', '#####'], 'raizo', (g) => {
        g.enemies.push(foe('m1', 2, 1, { hp: 40, maxHp: 40, power: 2 }));
      }, passive);
      let cur = s;
      cur = applyCommand(cur, wait()).state;
      return 40 - hpOf(cur, 'm1');
    };
    const level = 1;
    expect(run(true) - run(false)).toBe(2 + Math.floor(level / 3));
  });

  it('Sello de Vida (Hanae): cura un 50 % más y, una vez por sector, un rescate al bajar del 30 %', () => {
    const heal = (passive: boolean): number => {
      const s = withHero(['######', '#@...#', '######'], 'hanae', (g) => {
        g.player.hp = 3;
        g.player.kiro = 10;
        g.player.techniques = ['rocio_restaurador'];
      }, passive);
      return useTech(s, 'rocio_restaurador', s.player.pos).state.player.hp - 3;
    };
    expect(heal(true)).toBeGreaterThan(heal(false));

    const s = withHero(['#####', '#@..#', '#####'], 'hanae', (g) => {
      g.player.maxHp = g.player.hp = 30;
      g.player.hp = 12; // un golpe lo dejará por debajo del 30 %
      g.player.defense = 0;
      g.enemies.push(foe('m1', 2, 1, { power: 5, hp: 99, maxHp: 99 }));
    });
    const r1 = applyCommand(s, wait()).state;
    expect(r1.player.lifeSealFloor).toBe(r1.floor);
    expect(r1.log.some((l) => l.includes('Sello de Vida'))).toBe(true);
    expect(r1.player.hp).toBeGreaterThan(12 - 5 + 8); // 12 - golpe + 40 % de 30 = 12
    // En el mismo sector no se repite: aunque vuelva a quedar por debajo del 30 %, esta vez solo hay golpes.
    const again = structuredClone(s);
    again.player.lifeSealFloor = again.floor;
    let cur = again;
    for (let i = 0; i < 4; i++) cur = applyCommand(cur, wait()).state;
    expect(cur.player.hp).toBeLessThan(12);
    expect(cur.log.some((l) => l.includes('Sello de Vida'))).toBe(false);
  });

  it('Modo Ermitaño (Kōzan): +1 de kiro cada 3 rondas y las invocaciones duran un 50 % más', () => {
    const s = withHero(['#######', '#@....#', '#######'], 'kozan', (g) => {
      g.player.kiro = 2;
      g.player.techniques = ['invocar_sapo'];
    });
    let cur = s;
    for (let i = 0; i < 3; i++) cur = applyCommand(cur, wait()).state;
    // wait recupera kiro por sí mismo; con la pasiva hay al menos 1 más por cada 3 rondas
    const plain = withHero(['#######', '#@....#', '#######'], 'kozan', (g) => { g.player.kiro = 2; }, false);
    let cp = plain;
    for (let i = 0; i < 3; i++) cp = applyCommand(cp, wait()).state;
    expect(cur.player.kiro).toBe(cp.player.kiro + 1);

    const sum = (passive: boolean) => {
      const g = withHero(['#######', '#@....#', '#######'], 'kozan', (x) => {
        x.player.kiro = 10;
        x.player.techniques = ['invocar_sapo'];
      }, passive);
      return useTech(g, 'invocar_sapo', { x: 3, y: 1 }).state.allies[0];
    };
    expect(sum(false).kind).toBe('sapo_de_piedra');
    expect(sum(true).turns).toBeGreaterThan(sum(false).turns);
  });

  it('Marca del Instante (Haruki): esquiva más o menos una de cada cuatro', () => {
    let dodged = 0;
    const total = 200;
    for (let seed = 1; seed <= total; seed++) {
      const s = withHero(['#####', '#@..#', '#####'], 'haruki', (g) => {
        g.seed = seed;
        g.rngState = seed * 7919;
        g.player.maxHp = g.player.hp = 99;
        g.enemies.push(foe('m1', 2, 1, { power: 4, hp: 99, maxHp: 99 }));
      });
      const r = applyCommand(s, wait());
      if (r.state.player.hp === 99) dodged += 1;
    }
    expect(dodged / total).toBeGreaterThan(0.15);
    expect(dodged / total).toBeLessThan(0.36);
  });

  it('sin esa pasiva nadie esquiva (el azar de las partidas de siempre no cambia)', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = withHero(['#####', '#@..#', '#####'], 'ascua', (g) => {
        g.rngState = seed * 7919;
        g.player.maxHp = g.player.hp = 99;
        g.enemies.push(foe('m1', 2, 1, { power: 4, hp: 99, maxHp: 99 }));
      }, false);
      expect(applyCommand(s, wait()).state.player.hp).toBeLessThan(99);
    }
  });

  it('Voluntad de Hierro (Kagetora): técnicas ×1,2 y vida y kiro al derrotar a alguien', () => {
    const tech = (passive: boolean): number => {
      const s = withHero(['#######', '#@.E..#', '#######'], 'kagetora', (g) => {
        g.player.kiro = 10;
        g.player.techniques = ['lengua_de_fuego'];
        g.enemies.push(foe('m1', 3, 1, { hp: 99, maxHp: 99, defense: 0, ...STILL }));
      }, passive);
      return 99 - hpOf(useTech(s, 'lengua_de_fuego', { x: 3, y: 1 }).state, 'm1');
    };
    expect(tech(true)).toBeGreaterThan(tech(false));

    const run = (passive: boolean) => {
      const s = withHero(['#####', '#@..#', '#####'], 'kagetora', (g) => {
        g.player.hp = 5;
        g.player.kiro = 2;
        g.player.power = 30;
        g.enemies.push(foe('m1', 2, 1, { hp: 1, maxHp: 1, ...STILL }));
      }, passive);
      return applyCommand(s, { type: 'BasicAttack', target: { x: 2, y: 1 } }).state.player;
    };
    const with_ = run(true);
    const without = run(false);
    expect(with_.hp).toBe(without.hp + 2);
    expect(with_.kiro).toBe(without.kiro + 1);
  });

  it('Bosque Vivo (Sōjirō): +1 de vida cada 3 rondas y las curas rinden un 25 % más', () => {
    const turns = (passive: boolean): number => {
      let s = withHero(['#######', '#@....#', '#######'], 'sojiro', (g) => { g.player.hp = 5; }, passive);
      for (let i = 0; i < 3; i++) s = applyCommand(s, wait()).state;
      return s.player.hp;
    };
    expect(turns(true)).toBe(turns(false) + 1);
    const heal = (passive: boolean): number => {
      const s = withHero(['######', '#@...#', '######'], 'sojiro', (g) => {
        g.player.hp = 3;
        g.player.kiro = 10;
        g.player.techniques = ['rocio_restaurador'];
      }, passive);
      return useTech(s, 'rocio_restaurador', s.player.pos).state.player.hp - 3;
    };
    expect(heal(true)).toBeGreaterThan(heal(false));
  });

  it('Ojo del Cuervo (Sōta): la ceguera que provoca dura 2 rondas más', () => {
    const blind = (passive: boolean): number => {
      const s = withHero(['#######', '#@.E..#', '#######'], 'sota', (g) => {
        g.player.kiro = 10;
        g.player.techniques = ['plumas_de_cuervo'];
        g.enemies.push(foe('m1', 3, 1, { hp: 99, maxHp: 99, ...STILL }));
      }, passive);
      const r = useTech(s, 'plumas_de_cuervo', { x: 3, y: 1 }).state;
      return r.enemies.find((e) => e.id === 'm1')?.statuses.find((st) => st.id === ('ceguera' as StatusId))?.turns ?? 0;
    };
    expect(blind(true)).toBe(blind(false) + 2);
  });

  it('Mente Fría (Hisoka): ata 2 rondas más y los inmovilizados reciben un 30 % más de daño', () => {
    const bind = (passive: boolean): number => {
      const s = withHero(['#######', '#@.E..#', '#######'], 'hisoka', (g) => {
        g.player.kiro = 10;
        g.player.techniques = ['sombra_atadora'];
        g.enemies.push(foe('m1', 3, 1, { hp: 99, maxHp: 99, ...STILL }));
      }, passive);
      const r = useTech(s, 'sombra_atadora', { x: 3, y: 1 }).state;
      return r.enemies.find((e) => e.id === 'm1')?.statuses.find((st) => st.id === 'atado')?.turns ?? 0;
    };
    expect(bind(true)).toBe(bind(false) + 2);

    const hit = (passive: boolean): number => {
      const s = withHero(['#####', '#@..#', '#####'], 'hisoka', (g) => {
        g.enemies.push(foe('m1', 2, 1, { hp: 99, maxHp: 99, statuses: [{ id: 'atado', turns: 3 }], ...STILL }));
      }, passive);
      return 99 - hpOf(applyCommand(s, { type: 'BasicAttack', target: { x: 2, y: 1 } }).state, 'm1');
    };
    expect(hit(true)).toBeGreaterThan(hit(false));
  });

  it('Sed de Marea (Kaien): cada golpe cuerpo a cuerpo te cura 1 y te devuelve 1 de kiro', () => {
    const run = (passive: boolean) => {
      const s = withHero(['#####', '#@..#', '#####'], 'kaien', (g) => {
        g.player.hp = 5;
        g.player.kiro = 2;
        g.enemies.push(foe('m1', 2, 1, { hp: 99, maxHp: 99, ...STILL }));
      }, passive);
      return applyCommand(s, { type: 'BasicAttack', target: { x: 2, y: 1 } }).state.player;
    };
    const a = run(true);
    const b = run(false);
    expect(a.hp).toBe(b.hp + 1);
    expect(a.kiro).toBe(b.kiro + 1);
  });

  it('Mira Fulgurante (Senri): las técnicas contra enemigos a 3 casillas o más hacen un 30 % más', () => {
    const shot = (dist: number, passive: boolean): number => {
      const s = withHero(['##########', '#@.......#', '##########'], 'senri', (g) => {
        g.player.kiro = 10;
        g.player.techniques = ['disparo_fulgurante'];
        g.enemies.push(foe('m1', 1 + dist, 1, { hp: 99, maxHp: 99, defense: 0, ...STILL }));
      }, passive);
      return 99 - hpOf(useTech(s, 'disparo_fulgurante', { x: 1 + dist, y: 1 }).state, 'm1');
    };
    expect(shot(5, true)).toBeGreaterThan(shot(5, false));
    expect(shot(2, true)).toBe(shot(2, false));
  });

  it('las técnicas propias hacen lo que dicen (el sapo, los cuervos, el salto y el sacrificio)', () => {
    // Bandada de ceniza: tres cuervos.
    const flock = withHero(['##########', '#@.......#', '##########'], 'sota', (g) => {
      g.player.kiro = 10;
      g.player.techniques = ['bandada_de_ceniza'];
    });
    const r = useTech(flock, 'bandada_de_ceniza', { x: 4, y: 1 }).state;
    expect(r.allies.filter((a) => a.kind === 'cuervo_aliado').length).toBeGreaterThanOrEqual(2);
    // Último aliento: daña mucho y cuesta vida.
    const last = withHero(['#######', '#@.E..#', '#######'], 'gondai', (g) => {
      g.player.hp = 20;
      g.player.maxHp = 30;
      g.player.kiro = 10;
      g.player.techniques = ['ultimo_aliento'];
      g.enemies.push(foe('m1', 2, 1, { hp: 99, maxHp: 99, defense: 0, ...STILL }));
    });
    const l = useTech(last, 'ultimo_aliento', { x: 1, y: 1 }).state;
    expect(l.player.hp).toBeLessThanOrEqual(16);
    expect(99 - hpOf(l, 'm1')).toBeGreaterThanOrEqual(12);
    // Mil curaciones: cura y regenera.
    const m = withHero(['#####', '#@..#', '#####'], 'hanae', (g) => {
      g.player.maxHp = 40;
      g.player.hp = 5;
      g.player.kiro = 10;
      g.player.techniques = ['mil_curaciones'];
    });
    const rm = useTech(m, 'mil_curaciones', m.player.pos).state;
    expect(rm.player.hp).toBeGreaterThanOrEqual(5 + 16);
    expect(rm.player.statuses.some((st) => st.id === 'regeneracion')).toBe(true);
    // Destello fugaz: se teletransporta y queda potenciado.
    const f = withHero(['##########', '#@.......#', '##########'], 'haruki', (g) => {
      g.player.kiro = 10;
      g.player.techniques = ['destello_fugaz'];
    });
    const rf = useTech(f, 'destello_fugaz', { x: 6, y: 1 }).state;
    expect(rf.player.pos).toEqual({ x: 6, y: 1 });
    expect(rf.player.statuses.some((st) => st.id === 'potenciado')).toBe(true);
  });
});

// ---------- Reclutamiento ----------

describe('Hito 9.4: dónde y cómo se recluta a cada uno', () => {
  it('hay 16 encuentros, con cinco maneras de ganarse a alguien y ninguna zona con más de dos', () => {
    expect(Object.keys(RECRUITS).sort()).toEqual([...HERO_IDS].sort());
    for (const own of HERO_IDS) {
      for (const z of ZONES) {
        const inZone = HERO_IDS.filter((a) => a !== own && RECRUITS[a].place.kind === 'floor' && (RECRUITS[a].place as { zone: string }).zone === z.id);
        expect(inZone.length, `${own}:${z.id}`).toBeLessThanOrEqual(2);
      }
    }
    const methods = new Set(HERO_IDS.map((h) => RECRUITS[h].method));
    expect(methods).toEqual(new Set(['talk', 'duel', 'rescue', 'gift', 'pay']));
  });

  it('los pisos están dentro de su zona y nunca en la arena del jefe', () => {
    for (const id of NEW_HERO_IDS) {
      const def = RECRUITS[id];
      if (def.place.kind === 'village') {
        expect(ZONES.some((z) => z.id === (def.place as { after: string }).after)).toBe(true);
        continue;
      }
      const floor = recruitFloor(def) as number;
      expect(floor).toBeGreaterThanOrEqual(3);
      expect(ZONE_BOSS_FLOORS).not.toContain(floor);
      expect(recruitsOnFloor(floor, [], 'rayo')).toContain(id);
    }
  });

  it('Kagetora es el último en aparecer (el Campanario) y Hanae espera en la aldea', () => {
    const lastZone = (ZONES.find((z) => z.final) as { id: string }).id;
    expect((RECRUITS.kagetora.place as { zone: string }).zone).toBe(lastZone);
    expect(RECRUITS.hanae.place.kind).toBe('village');
    expect(recruitsInVillage([], [], 'rayo')).toEqual([]);
    expect(recruitsInVillage(['umbral', 'canteras'], [], 'rayo')).toContain('hanae');
  });

  it('cada recluta tiene su PNJ y su despedida, y las charlas una sola respuesta correcta', () => {
    for (const id of NEW_HERO_IDS) {
      expect(isRecruitKind(recruitKind(id))).toBe(true);
      const r = RECRUITS[id];
      expect(r.intro.length).toBeGreaterThanOrEqual(2);
      expect(r.ok.length).toBeGreaterThanOrEqual(1);
      expect(r.rumor.length).toBeGreaterThan(30);
      if (r.method === 'talk') expect((r.answers ?? []).filter((a) => a.correct)).toHaveLength(1);
      if (r.method === 'gift' || r.method === 'pay') expect((r.offers ?? []).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('se puede entregar un objeto (hierbas vitales) y el recluta se une', () => {
    const s = createGame({ seed: 9, world: true, hero: 'rayo' });
    s.world!.heroes = [];
    // Se coloca al recluta en el mapa de la aldea (basta con el PNJ y una casilla vecina).
    const npc: Npc = { id: 'npc-sojiro', kind: recruitKind('sojiro'), pos: { x: s.player.pos.x + 1, y: s.player.pos.y }, used: false } as Npc;
    s.npcs.push(npc);
    s.player.inventory['ing:hierba_vital'] = 3;
    const r = applyCommand(s, { type: 'Choose', npcId: npc.id, optionId: 'entrega_1' });
    expect(r.ok, r.message).toBe(true);
    expect(r.state.world?.heroes).toContain('sojiro');
    expect(r.state.player.inventory['ing:hierba_vital']).toBeUndefined();
    // Sin las hierbas, la entrega no se puede pagar.
    const poor = structuredClone(s);
    poor.player.inventory['ing:hierba_vital'] = 2;
    expect(applyCommand(poor, { type: 'Choose', npcId: npc.id, optionId: 'entrega_1' }).ok).toBe(false);
  });
});

// ---------- Desbloqueo persistente, guardado y datos antiguos ----------

describe('Hito 9.4: desbloqueos, guardados y ecos de antes', () => {
  const store = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    });
  });
  afterEach(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('al principio solo hay dos desbloqueados y cada reclutado se queda para siempre', () => {
    expect(loadUnlocked()).toEqual(['piedra', 'rayo']);
    expect(unlockHeroForever('marea')).toBe(true);
    expect(unlockHeroForever('marea')).toBe(false);
    expect(unlockHeroForever('gondai')).toBe(true);
    expect(loadUnlocked()).toEqual(['piedra', 'marea', 'rayo', 'gondai']);
  });

  it('los datos corruptos del almacenamiento no desbloquean nada', () => {
    store.set('ecos_del_shinobi.unlocked.v1', '{"no":"es una lista"}');
    expect(loadUnlocked()).toEqual(['piedra', 'rayo']);
    store.set('ecos_del_shinobi.unlocked.v1', JSON.stringify(['inventado', 7, 'kagetora']));
    expect(loadUnlocked()).toEqual(['piedra', 'rayo', 'kagetora']);
  });

  it('una partida guardada de antes del 9.4 (esquema 16, sin `hero`) se recupera', () => {
    expect(SCHEMA_VERSION).toBe(17);
    const g = createGame({ seed: 5, world: true, hero: 'ascua' });
    saveGame(g);
    const raw = JSON.parse(store.get('ecos_del_shinobi.save.v1') as string) as Record<string, unknown> & { player: Record<string, unknown>; companion: Record<string, unknown> | null };
    raw.schemaVersion = 16;
    delete raw.player.hero;
    raw.companion = { affinity: 'marea', hp: 9, kiro: 3, downed: false, orders: { engage: 'auto', style: 'mixto' }, equipment: { weapon: null, armor: null, ring: null, pendant: null }, bag: {}, quiver: {} };
    store.set('ecos_del_shinobi.save.v1', JSON.stringify(raw));
    const loaded = loadSave();
    expect(loaded?.player.hero).toBe('ascua');
    expect(loaded?.companion?.hero).toBe('marea');
    expect(loaded?.schemaVersion).toBe(17);
  });

  it('una partida de otra versión distinta se descarta', () => {
    const g = createGame({ seed: 5, world: true, hero: 'ascua' });
    saveGame(g);
    const raw = JSON.parse(store.get('ecos_del_shinobi.save.v1') as string) as Record<string, unknown>;
    raw.schemaVersion = 3;
    store.set('ecos_del_shinobi.save.v1', JSON.stringify(raw));
    expect(loadSave()).toBeNull();
  });

  it('el eco guardado antes del 9.4 (sin `hero`) sigue siendo válido y el nuevo recuerda al personaje', () => {
    const old = parseEcho({ affinity: 'rayo', affinity2: null, level: 3, floor: 2, weapon: null, armor: null });
    expect(old?.hero).toBe('rayo');
    const fresh = parseEcho({ hero: 'senri', affinity: 'rayo', affinity2: null, level: 3, floor: 2, weapon: null, armor: null });
    expect(fresh?.hero).toBe('senri');
    // Un personaje que no corresponde a esa afinidad, o que no existe, no vale.
    expect(parseEcho({ hero: 'senri', affinity: 'ascua', affinity2: null, level: 3, floor: 2, weapon: null, armor: null })).toBeNull();
    expect(parseEcho({ hero: 'nadie', affinity: 'ascua', affinity2: null, level: 3, floor: 2, weapon: null, armor: null })).toBeNull();
  });
});

// ---------- Finales ----------

describe('Hito 9.4: los epílogos incluyen a los nuevos', () => {
  it('cada compañero nuevo tiene un epílogo por cada tono de desenlace', () => {
    const s = createGame({ seed: 2, world: true, hero: 'rayo' });
    s.world!.heroes = [...NEW_HERO_IDS];
    const f = endingFacts(s);
    for (const id of ENDING_ORDER) {
      const lines = epilogueLines(id, f);
      expect(lines.length).toBeGreaterThan(NEW_HERO_IDS.length);
      for (const h of NEW_HERO_IDS) expect(lines.some((l) => l.includes(heroFor(h).name.split(' ')[0])), `${id}:${h}`).toBe(true);
    }
  });
});
