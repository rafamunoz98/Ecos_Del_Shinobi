import { floorHints, terrainHints } from './hints';
import { AFFINITIES } from '../content/affinities';
import { BALANCE } from '../content/balance';
import { isBossFloor } from '../content/enemies';
import { heroFor } from '../content/heroes';
import { CHARACTERS, kitAt, startingStats } from '../content/characters';
import { generateLevel } from '../dungeon/generator';
import { levelFromRoom } from '../dungeon/ascii';
import { villageLevel } from '../dungeon/village';
import { initVillage, initialWorld } from './engine';
import { computeVisible } from './grid';
import { visionRadiusOf } from './sight';
import { ALWAYS_KNOWN, shuffleAppearances, STARTING_KNOWN } from '../content/arcana';
import { trinketAppearances } from '../content/trinkets';
import { nextRandom } from './rng';
import type { GameState, HeroId, NewGameOptions, RunStats } from './types';

export const SCHEMA_VERSION = 17;

export const emptyStats = (): RunStats => ({
  kills: 0,
  chestsOpened: 0,
  damageDealt: 0,
  damageTaken: 0,
  techniquesUsed: 0,
  itemsUsed: 0,
  sneakAttacks: 0,
  decisions: 0,
  bossDefeated: false,
  coinsFound: 0,
  upgrades: 0,
  defeatedBy: null,
});

export function createGame(opts: NewGameOptions): GameState {
  let rngState = opts.seed >>> 0;

  // El personaje inicial se sortea (entre los cinco originales) con la semilla, salvo que se fije (pruebas y selección).
  let hero: HeroId | undefined = opts.hero ?? opts.affinity;
  if (!hero) {
    const r = nextRandom(rngState);
    rngState = r.state;
    hero = AFFINITIES[Math.floor(r.value * AFFINITIES.length)];
  }
  const affinity = heroFor(hero).affinity;

  const world = opts.world && !opts.room ? initialWorld() : null;
  const maxFloor = world ? 0 : (opts.floors ?? (opts.room ? 1 : BALANCE.maxFloors));
  const level = world ? villageLevel() : opts.room ? levelFromRoom(opts.room) : generateLevel({ seed: opts.seed, floor: 1, boss: maxFloor <= 1 || isBossFloor(1) });

  const start = startingStats(hero);
  const state: GameState = {
    schemaVersion: SCHEMA_VERSION,
    seed: opts.seed >>> 0,
    rngState,
    turn: 0,
    floor: world ? 0 : 1,
    maxFloor,
    map: level.map,
    player: {
      pos: level.playerStart,
      hp: start.maxHp,
      maxHp: start.maxHp,
      kiro: start.maxKiro,
      maxKiro: start.maxKiro,
      power: start.power,
      defense: start.defense,
      strength: start.strength,
      level: 1,
      xp: 0,
      affinity,
      hero,
      passive: CHARACTERS[hero].passive.id,
      affinity2: null,
      tier2: 0,
      techniques: kitAt(hero, 1),
      grimoire: [],
      weapons: [],
      armors: [],
      trinkets: [],
      identified: [],
      wear: {},
      known: [...ALWAYS_KNOWN, ...STARTING_KNOWN[affinity]],
      notes: [],
      relics: [],
      inventory: { shuriken: 5 },
      coins: 0,
      shards: 0,
      keys: [],
      weaponLevels: {},
      equipment: { weapon: null, armor: null, ring: null, pendant: null },
      statuses: [],
    },
    enemies: level.enemies,
    allies: [],
    companion: null,
    echo: opts.echo ?? null,
    chests: level.chests,
    barriers: [],
    hazards: level.hazards,
    challenge: level.challenge,
    hintedSecrets: [],
    drops: level.drops,
    telegraphs: [],
    npcs: level.npcs,
    scrolls: level.scrolls,
    stats: emptyStats(),
    floorEnemies: level.enemies.length,
    floorKilled: 0,
    floorCleared: false,
    bossesDefeated: 0,
    world,
    affinityOffer: null,
    pick: null,
    debug: opts.debug ? { god: false } : null,
    appearance: {},
    seenDialogues: [],
    explored: new Array<boolean>(level.map.width * level.map.height).fill(false),
    status: 'playing',
    log: [world ? `${heroFor(hero).name}, ${heroFor(hero).epithet}, llega a la Aldea de Hotaru.` : `${heroFor(hero).name}, ${heroFor(hero).epithet}, entra en la cripta. El aire huele a ceniza.`],
  };

  state.appearance = shuffleAppearances(() => {
    const r = nextRandom(state.rngState);
    state.rngState = r.state;
    return r.value;
  });
  Object.assign(state.appearance, trinketAppearances(state.seed));
  if (world) {
    initVillage(state);
    state.explored.fill(true);
    return state;
  }
  for (const i of computeVisible(state.map, state.player.pos, visionRadiusOf(state))) {
    state.explored[i] = true;
  }
  state.log.push(...floorHints(state), ...terrainHints(state));
  return state;
}
