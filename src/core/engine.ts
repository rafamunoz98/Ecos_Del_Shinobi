import { floorHints, terrainHints } from './hints';
import { zoneName } from '../content/zones';
import { BALANCE } from '../content/balance';
import { ENEMIES, getEnemy, isBossFloor, type EnemyDef, type SkillDef } from '../content/enemies';
import { CHEST_LOOT, CURRENCY, EQUIPMENT, KEYS, LACQUER_LOOT, MANUAL_FUSION, MANUAL_ITEM, coinAmount, getEquipment, isKey, lootTableFor, type LootEntry } from '../content/items';
import { itemName } from '../content/names';
import { AFFINITIES, AFFINITY_NAMES, affinityFactor, companionAffinityFor, scaleDamage } from '../content/affinities';
import { CHARACTERS, hasPassive, kitAt, teachableFor } from '../content/characters';
import { TECHNIQUES, affinitiesOf, fusionFor, getTechnique, techniquesFor, type TechniqueDef } from '../content/techniques';
import { companionKind, getAllyDef } from '../content/allies';
import { companionCandidates, companionStatsOf, companionTechniques, emptyChest, isGear, mateLoad, mateSlotOf, newCompanion, ordersSummary, type CompanionStats } from '../content/companions';
import { HERO_IDS, heroFor } from '../content/heroes';
import { MERCHANT_KIND, SHOP_PRICES } from '../content/shop';
import { BAGS, SLOT_KIND_NAMES, getBag, type BagId } from '../content/bags';
import { ALCHEMIST_KIND, BATCH_MAX, canLearn, getAlchemyRecipe, getShopItem, knowsRecipe } from '../content/alchemy';
import { RANDOM_INGREDIENT, rollIngredient } from '../content/ingredients';
import { ENCHANTER_KIND, IMBUE_BATCH, IMBUE_COINS, enchantBlocker, enchantCost, getCrystalRecipe, getImbue, modOfCrystal } from '../content/enchanting';
import { nextBagLevel, roomFor, sellValueOf, unitSellPrice } from './inventory';
import { POTIONS, SCROLLS, getArcana, getPotion, getScroll, isArcana, isPotion, RANDOM_POTION, RANDOM_SCROLL, rollArcana, STARTING_KNOWN, type PotionEffect, type ScrollEffect } from '../content/arcana';
import { baseGearId, getMod, isCursedGear, makeGearId, modsFor, purified, weaponFx, type GearSlot, type ModDef } from '../content/enchants';
import { endingAvailable, endingFacts, type EndingId } from '../content/endings';
import { BELL_KIND, FINAL_BOSS_ID, GRAN_ECO_HP_PER_ECO, GRAN_ECO_ID } from '../content/finale';
import { MAX_ACTIVE_QUESTS, QUESTS, availableQuests, getPerk, getQuest, hasPerk, huntFloor, killCounts, objectiveText, questBook, questOptionIds, questReady, questTarget, type QuestDef } from '../content/quests';
import { COMPANION_NONE, VILLAGE_NPCS, companionOptionId, getNpc, getNote, npcOptions, rumorOptionId, type NpcOption } from '../content/story';
import { isRecruitKind, isRivalKind, recruitHeroOf, recruitKind, recruitsInVillage, recruitsOnFloor, rivalHeroOf, rivalKind, rivalStats } from '../content/recruits';
import { ZONES, ZONE_BOSS_FLOORS, VILLAGE_NAME, getZone, hasWallExit, travelOptionId, zonesUnlockedBy } from '../content/world';
import { ECO_CAPACITY, ecoFateKind, ecoFreeOption, ecoMateOption, ecoOfBoss, ecoOfFateKind, ecosCarriedBy, describePackage, type EcoDef, type EcoPackage } from '../content/ecos';
import { VISITOR_SPOT, villageLevel } from '../dungeon/village';
import { STATUS_NAMES } from '../content/describe';
import { getRecipe, recipeBase, tierOfFloor, commonMaterialOf, coreMaterialOf, type RecipeDef } from '../content/crafting';
import { FIRST_HIT_KINDS, FISTS, FISTS_ID, THROWABLES, WEAPONS, forgeStep, isMeleeKind, getThrowable, getWeapon, weaponLabel, weaponOrFists, type WeaponDef } from '../content/weapons';
import { FORGE_KIND, echoFloorOf, generateLevel, type GeneratedLevel } from '../dungeon/generator';
import { isEchoKind } from '../content/echo';
import { createBoss, createEnemy } from '../dungeon/spawn';
import { calcDamage, canWear, canWield, effectiveDefense, effectivePower, pctBonus, weaponLevel, xpToNext } from './combat';
import { DIRS, DIRS8, adjacent, chebyshev, equals, findPath, hasLineOfSight, idx, inBounds, isStandable, isWalkable, lineCells, manhattan, mutualSight, stepOk, terrainAt } from './grid';
import { ALL_TRINKET_IDS, RANDOM_TRINKET, getTrinket, isCursedTrinket, isTrinket, purifiedTrinket, rollTrinket, trinketDescription, trinketSlotOf, trinketTrueName, wornEffects, type TrinketEffects } from '../content/trinkets';
import { FLAMMABLE, PERMANENT_HAZARD, addHazard, connectedWater, crackedNear, hashRoll, hazardAt, removeHazard } from './terrain';
import { mixSeed, nextRandom, Rng } from './rng';
import { canSeeEntity, enemySees, openDoors, visibleCells } from './sight';
import type {
  Ally,
  Affinity,
  Chest,
  Command,
  CommandResult,
  CompanionRecord,
  DebugAction,
  Drop,
  EquipSlot,
  Enemy,
  GameEvent,
  GameState,
  HeroId,
  InvalidReason,
  Npc,
  Offer,
  Player,
  StatusId,
  Telegraph,
  Vec,
  WorldState,
} from './types';

/*
 * Orden de una ronda (documento de reglas, sección 1):
 * 1 comando · 2 validar · 3 si es inválida: informar y NO consumir turno · 4-5 acción del jugador y efectos ·
 * 6 estados del jugador · 7 enemigos vivos (en orden de lista) · 8 estados de enemigos y barreras ·
 * 9 muerte/victoria/recompensas · 10 presentación (fuera del core).
 * Extras: los enemigos derrotados se retiran antes de actuar; si el jugador gana o cae, no hay fase enemiga.
 */

export const REASON_TEXT: Record<InvalidReason, string> = {
  run_over: 'La expedición ya terminó.',
  bad_direction: 'Solo puedes moverte una casilla (también en diagonal).',
  corner: 'No cabes por esa esquina: hay pared a los dos lados.',
  tied: 'Los hilos te sujetan: no puedes moverte (aún puedes atacar y usar técnicas).',
  affinity_pending: 'Primero elige la afinidad que aprenderás.',
  pick_pending: 'Primero elige a qué objeto aplicas el pergamino.',
  not_offered: 'Esa opción no está entre las que se te ofrecen.',
  out_of_bounds: 'Eso queda fuera del mapa.',
  blocked: 'Hay un obstáculo en el camino.',
  occupied: 'Esa casilla está ocupada.',
  no_target: 'No hay ningún objetivo ahí.',
  not_adjacent: 'Está demasiado lejos.',
  unknown_technique: 'No conoces esa técnica.',
  not_known: 'No tienes equipada esa técnica.',
  wrong_affinity: 'Tu afinidad no permite usar esa técnica.',
  not_enough_kiro: 'No tienes kiro suficiente.',
  out_of_range: 'El objetivo está fuera de alcance.',
  no_line_of_sight: 'No tienes línea de visión.',
  not_aligned: 'Debe estar en línea recta: arriba, abajo, izquierda o derecha.',
  unknown_item: 'Ese objeto no existe.',
  no_item: 'No te quedan de ese objeto.',
  not_throwable: 'Eso no se puede lanzar.',
  already_equipped: 'Ya la llevas equipada.',
  too_weak: 'Es demasiado pesada para ti: necesitas más Fuerza (Poción de Fuerza) o, si es un arma, mejorarla en la forja.',
  already_known: 'Ya conoces esa técnica.',
  not_in_grimoire: 'Esa técnica no está en tu grimorio.',
  cursed: 'Un sello maldito te impide soltarla: purifícala (Sello de Purificación o forja).',
  bad_slot: 'Elige cuál de tus técnicas equipadas sustituir.',
  nothing_to_interact: 'No hay nada con lo que interactuar ahí.',
  already_opened: 'Ya está abierto.',
  exit_sealed: 'La salida está sellada: algo guarda esta cámara.',
  locked_door: 'La puerta tiene un candado de hierro. Busca la llave de hierro en este sector.',
  locked_chest: 'El cofre está lacrado. Busca la llave de laca en este sector.',
  not_at_forge: 'Necesitas estar junto a una mesa de forja.',
  max_upgrade: 'Esa arma ya está al máximo.',
  cannot_afford: 'No tienes suficientes monedas o esquirlas.',
  unknown_recipe: 'Esa receta no existe.',
  missing_materials: 'Te faltan materiales para fabricarlo.',
  missing_relic: 'Te falta la esencia o reliquia que exige esa pieza.',
  already_owned: 'Ya tienes esa pieza.',
  sold_out: 'Eso ya está vendido.',
  unknown_option: 'Esa opción no existe.',
  option_unavailable: 'No puedes pagar el coste de esa opción.',
  already_used: 'Ya elegiste aquí.',
  no_companion: 'No llevas compañero.',
  cannot_give: 'Tu compañero no puede llevar eso: solo equipo, pociones de sanación o de kiro y armas arrojadizas.',
  not_identified: 'Aún no sabes qué esconde: identifícalo antes de dárselo a nadie.',
  not_at_chest: 'Acércate al baúl de la aldea.',
  inventory_full: 'No te cabe en la mochila: vende o usa algo, o compra una bolsa más grande en la aldea.',
  not_sellable: 'El mercader no compra eso.',
  cannot_drop: 'Aquí no puedes dejar cosas (en la aldea usa el baúl).',
  bag_maxed: 'Esa bolsa ya está al máximo.',
  not_at_enchanter: 'Acércate a Kohaku, la tallista de la aldea.',
  not_enchantable: 'Esa arma ya lleva su propio poder (o no admite encantamientos).',
  already_enchanted: 'Esa arma ya lleva ese encantamiento.',
  not_at_alchemist: 'Acércate a Ginjirō, el boticario de la aldea.',
  recipe_not_learned: 'Aún no sabes preparar eso: Ginjirō te la enseñará si cumples lo que pide.',
  learn_unmet: 'Aún no cumples lo que Ginjirō pide para enseñarte esa receta.',
  extraction_unavailable: 'Aún no puedes extraerte de la expedición.',
};

// ---------- Consultas ----------

const enemyAt = (s: GameState, p: Vec): Enemy | undefined => s.enemies.find((e) => equals(e.pos, p));
const chestAt = (s: GameState, p: Vec): Chest | undefined => s.chests.find((c) => equals(c.pos, p));
const barrierAt = (s: GameState, p: Vec): boolean => s.barriers.some((b) => equals(b.pos, p));
const npcAt = (s: GameState, p: Vec): Npc | undefined => s.npcs.find((n) => equals(n.pos, p));
const isBoss = (e: Enemy): boolean => getEnemy(e.kind)?.behavior === 'boss';
/** ¿Queda un jefe vivo en el sector? (mientras viva, la salida está sellada) */
export const bossAlive = (s: GameState): boolean => s.enemies.some(isBoss);
const enemyName = (e: Enemy): string => getEnemy(e.kind)?.name ?? e.kind;
/** Defensa de un enemigo contando el estado «vulnerable». */
const defenseOf = (e: Enemy): number => Math.max(0, e.defense - (e.statuses.some((st) => st.id === 'vulnerable') ? pctBonus(e.defense, BALANCE.vulnerable) : 0));
/** Estados a los que un jefe es inmune. */
const BOSS_IMMUNE: readonly string[] = ['aturdido', 'atado', 'ralentizado', 'ceguera'];
/** Los manuales de técnica viven en la mochila como «manual:<id de técnica>». */
export const MANUAL_PREFIX = 'manual:';

/** Casilla transitable y vacía: sin pared, enemigo, cofre, barrera ni jugador. */
function cellFree(s: GameState, p: Vec): boolean {
  return (
    inBounds(s.map, p) && isStandable(s.map, p) && !enemyAt(s, p) && !allyAt(s, p) && !chestAt(s, p) && !npcAt(s, p) && !barrierAt(s, p) && !equals(s.player.pos, p)
  );
}

// La visión y el sigilo viven en sight.ts; se reexportan para la presentación.
export { canSeeEntity, enemySees, openDoors, visibleCells };

const sign = (n: number): number => (n > 0 ? 1 : n < 0 ? -1 : 0);

/** Dirección (cardinal o diagonal) si `to` está en la misma fila, columna o diagonal que `from` (y no es la misma casilla). */
function alignedDir(from: Vec, to: Vec): Vec | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return null;
  if (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) return { x: sign(dx), y: sign(dy) };
  return null;
}

/** Dirección cardinal dominante de `from` hacia `to` (empates: horizontal). */
function dominantDir(from: Vec, to: Vec): Vec {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return { x: 1, y: 0 };
  return Math.abs(dx) >= Math.abs(dy) ? { x: sign(dx), y: 0 } : { x: 0, y: sign(dy) };
}

/** Dirección de empuje: la diagonal exacta si están alineados en diagonal; si no, la cardinal dominante. */
function pushDir(from: Vec, to: Vec): Vec {
  const d = alignedDir(from, to);
  return d ?? dominantDir(from, to);
}

/** Casillas transitables a distancia ≤ radius: en rombo (cruz) o en cuadrado (con diagonales), con o sin línea de visión. */
function region(s: GameState, origin: Vec, radius: number, needLos: boolean, shape: 'diamond' | 'square' = 'diamond'): Vec[] {
  const cells: Vec[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (shape === 'diamond' && Math.abs(dx) + Math.abs(dy) > radius) continue;
      const p = { x: origin.x + dx, y: origin.y + dy };
      if (!inBounds(s.map, p) || !isWalkable(s.map, p)) continue;
      if (needLos && !hasLineOfSight(s.map, origin, p, openDoors(s))) continue;
      cells.push(p);
    }
  }
  return cells;
}

const diamond = (s: GameState, origin: Vec, radius: number, needLos: boolean): Vec[] => region(s, origin, radius, needLos, 'diamond');

const allyAt = (s: GameState, p: Vec) => s.allies.find((a) => equals(a.pos, p));
const isDecoy = (kind: string): boolean => getAllyDef(kind)?.decoy === true;
const isDecoyAt = (s: GameState, p: Vec): boolean => s.allies.some((a) => equals(a.pos, p) && isDecoy(a.kind));

/** Carrera de una técnica 'dash': casillas recorridas, destino (null si no te mueves) y enemigo golpeado. */
function dashPlan(s: GameState, length: number, target: Vec): { cells: Vec[]; dest: Vec | null; victim: Enemy | undefined } {
  const from = s.player.pos;
  const dir = alignedDir(from, target);
  const cells: Vec[] = [];
  let dest: Vec | null = null;
  let victim: Enemy | undefined;
  if (!dir) return { cells, dest, victim };
  let prev = from;
  for (let i = 1; i <= length; i++) {
    const c = { x: from.x + dir.x * i, y: from.y + dir.y * i };
    if (!inBounds(s.map, c) || !isWalkable(s.map, c) || !stepOk(s.map, prev, c) || barrierAt(s, c) || chestAt(s, c) || npcAt(s, c) || allyAt(s, c)) break;
    const e = enemyAt(s, c);
    if (e) {
      victim = e;
      cells.push(c);
      break;
    }
    cells.push(c);
    if (isStandable(s.map, c)) dest = c; // volar sobre un precipicio sí; aterrizar en él, no
    prev = c;
  }
  return { cells, dest, victim };
}

/** Casillas que afecta una técnica lanzada sobre `target` (sirve para el aviso previo y para resolverla). */
function techniqueCells(s: GameState, def: TechniqueDef, target: Vec, from: Vec = s.player.pos): Vec[] {
  const t = def.target;
  switch (t.kind) {
    case 'self':
      return [from];
    case 'area':
      return inBounds(s.map, target) ? region(s, target, t.areaRadius, false, t.shape) : [];
    case 'burst':
      return region(s, from, t.radius, true, t.shape).filter((c) => !equals(c, from));
    case 'dash':
      return dashPlan(s, t.length, target).cells;
    case 'blink':
    case 'place':
      return inBounds(s.map, target) ? [target] : [];
    case 'line': {
      const dir = alignedDir(from, target);
      if (!dir) return [];
      const cells: Vec[] = [];
      for (let i = 1; i <= t.length; i++) {
        const c = { x: from.x + dir.x * i, y: from.y + dir.y * i };
        if (!inBounds(s.map, c) || !isWalkable(s.map, c) || barrierAt(s, c)) break;
        cells.push(c);
      }
      return cells;
    }
    case 'barrier': {
      const dir = dominantDir(from, target);
      const perp = dir.x === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 };
      return [target, { x: target.x + perp.x, y: target.y + perp.y }, { x: target.x - perp.x, y: target.y - perp.y }].filter((c) =>
        cellFree(s, c),
      );
    }
  }
}

function validateTechnique(s: GameState, techniqueId: string, target: Vec): InvalidReason | null {
  const def = getTechnique(techniqueId);
  if (!def) return 'unknown_technique';
  const p = s.player;
  if (!p.techniques.includes(techniqueId)) return 'not_known';
  // Las técnicas del kit de tu personaje siempre se pueden usar, aunque mezclen afinidades (Sōjirō lleva una cura de agua).
  const inKit = CHARACTERS[p.hero].kit.some((k) => k.techniqueId === techniqueId);
  if (def.affinity && !inKit && !affinitiesOf(p).includes(def.affinity)) return 'wrong_affinity';
  if (def.fusion && !def.fusion.every((a) => affinitiesOf(p).includes(a))) return 'wrong_affinity'; // una fusión exige dominar sus dos afinidades
  if (p.kiro < def.kiroCost) return 'not_enough_kiro';
  const t = def.target;
  switch (t.kind) {
    case 'self':
    case 'burst':
      return null;
    case 'line':
    case 'dash':
      if (!inBounds(s.map, target)) return 'out_of_bounds';
      if (!alignedDir(p.pos, target)) return 'not_aligned';
      return techniqueCells(s, def, target).length > 0 ? null : 'blocked';
    case 'area':
    case 'blink':
    case 'place':
    case 'barrier': {
      if (!inBounds(s.map, target)) return 'out_of_bounds';
      if (!isWalkable(s.map, target)) return 'blocked';
      if (manhattan(p.pos, target) > t.range) return 'out_of_range';
      const needLos = t.kind === 'area' ? t.lineOfSight : true;
      if (needLos && !hasLineOfSight(s.map, p.pos, target, openDoors(s))) return 'no_line_of_sight';
      if ((t.kind === 'blink' || t.kind === 'place') && !cellFree(s, target)) return 'occupied';
      if (t.kind === 'barrier' && techniqueCells(s, def, target).length === 0) return 'occupied';
      return null;
    }
  }
}

// ---------- Armas ----------

interface AttackPlan {
  reason: InvalidReason | null;
  cells: Vec[];
  hits: Enemy[];
  weapon: WeaponDef;
}

/** Qué casillas y enemigos alcanza el arma equipada al atacar hacia `target`. */
function attackPlan(s: GameState, target: Vec): AttackPlan {
  const weapon = getWeapon(s.player.equipment.weapon) ?? FISTS;
  const p = s.player.pos;
  const fail = (reason: InvalidReason): AttackPlan => ({ reason, cells: [], hits: [], weapon });
  if (isMeleeKind(weapon.kind)) {
    if (!adjacent(s.map, p, target)) return fail('not_adjacent');
    const e = enemyAt(s, target);
    if (!e) return fail('no_target');
    if (weapon.kind === 'axe') {
      // Barrido: también los enemigos pegados a ti Y al objetivo (un arco de tres casillas).
      const arc = s.enemies.filter((o) => o !== e && o.hp > 0 && chebyshev(o.pos, p) === 1 && chebyshev(o.pos, target) === 1 && adjacent(s.map, p, o.pos));
      return { reason: null, cells: [target, ...arc.map((o) => o.pos)], hits: [e, ...arc], weapon };
    }
    return { reason: null, cells: [target], hits: [e], weapon };
  }
  const dir = alignedDir(p, target);
  if (!dir) return fail('not_aligned');
  if (chebyshev(p, target) > weapon.reach) return fail('out_of_range');
  const cells: Vec[] = [];
  const hits: Enemy[] = [];
  for (let i = 1; i <= weapon.reach; i++) {
    const c = { x: p.x + dir.x * i, y: p.y + dir.y * i };
    if (!inBounds(s.map, c) || !isWalkable(s.map, c) || barrierAt(s, c) || chestAt(s, c) || npcAt(s, c)) break;
    cells.push(c);
    const e = enemyAt(s, c);
    if (e) {
      hits.push(e);
      if (FIRST_HIT_KINDS.includes(weapon.kind)) break; // el látigo y el arco golpean al primero
    }
  }
  return { reason: hits.length > 0 ? null : 'no_target', cells, hits, weapon };
}

export interface AttackPreview {
  valid: boolean;
  reason?: InvalidReason;
  message?: string;
  cells: Vec[];
}

/** Aviso previo del ataque con el arma equipada (para armas de alcance), sin gastar turno. */
export function previewAttack(state: GameState, target: Vec): AttackPreview {
  const plan = attackPlan(state, target);
  return plan.reason
    ? { valid: false, reason: plan.reason, message: REASON_TEXT[plan.reason], cells: plan.cells }
    : { valid: true, cells: plan.cells };
}

/** Salto de la kunai de marca: apareces en su casilla, o pegado al enemigo al que acertó (en el hueco libre más cercano a ti). */
function warpNextTo(ctx: Ctx, landing: Vec, victim: Enemy | undefined): void {
  const s = ctx.state;
  const p = s.player;
  const from = { ...p.pos };
  const around = DIRS8.map((d) => ({ x: landing.x + d.x, y: landing.y + d.y }));
  const exact = !(victim && victim.hp > 0) && cellFree(s, landing);
  const options = exact ? [landing] : around.filter((c) => cellFree(s, c)).sort((a, b) => chebyshev(a, from) - chebyshev(b, from));
  if (options.length === 0) {
    say(ctx, 'La marca no encuentra hueco donde aparecer.');
    return;
  }
  p.pos = options[0];
  ctx.events.push({ type: 'PlayerMoved', from, to: p.pos });
  say(ctx, 'Te plegas hasta la marca y apareces junto a ella.');
}

/** Recorrido de un proyectil: se detiene en el primer enemigo, o antes de pared/barrera. */
function throwPath(s: GameState, target: Vec, from: Vec = s.player.pos): { landing: Vec; victim: Enemy | undefined; cells: Vec[] } {
  let landing = from;
  const cells: Vec[] = [];
  for (const c of lineCells(from, target)) {
    if (!inBounds(s.map, c) || !isWalkable(s.map, c) || barrierAt(s, c)) break;
    landing = c;
    cells.push(c);
    const victim = enemyAt(s, c);
    if (victim) return { landing, victim, cells };
  }
  return { landing, victim: undefined, cells };
}

/** Alcance de lo que se puede lanzar: arrojadizas y pociones (null = no se lanza). */
function throwRange(itemId: string): number | null {
  const t = getThrowable(itemId);
  if (t) return t.range;
  return isPotion(itemId) && getPotion(itemId) ? BALANCE.potionThrow.range : null;
}

function validateThrow(s: GameState, itemId: string, target: Vec): InvalidReason | null {
  const range = throwRange(itemId);
  if (range === null) return 'not_throwable';
  if ((s.player.inventory[itemId] ?? 0) <= 0) return 'no_item';
  if (!inBounds(s.map, target)) return 'out_of_bounds';
  if (equals(target, s.player.pos)) return 'blocked';
  if (manhattan(s.player.pos, target) > range) return 'out_of_range';
  if (!hasLineOfSight(s.map, s.player.pos, target, openDoors(s))) return 'no_line_of_sight';
  if (equals(throwPath(s, target).landing, s.player.pos)) return 'blocked';
  return null;
}

export interface ThrowPreview {
  valid: boolean;
  reason?: InvalidReason;
  message?: string;
  /** Casillas del recorrido, y casilla donde caerá. */
  cells: Vec[];
  landing: Vec;
  /** Solo pociones: casillas que alcanzará el frasco al romperse. */
  area: Vec[];
}

export function previewThrow(state: GameState, itemId: string, target: Vec): ThrowPreview {
  const reason = validateThrow(state, itemId, target);
  const path = inBounds(state.map, target) ? throwPath(state, target) : { landing: state.player.pos, cells: [] as Vec[] };
  const area = isPotion(itemId) && !reason ? region(state, path.landing, BALANCE.potionThrow.radius, true) : [];
  return reason
    ? { valid: false, reason, message: REASON_TEXT[reason], cells: path.cells, landing: path.landing, area }
    : { valid: true, cells: path.cells, landing: path.landing, area };
}

export interface TechniquePreview {
  valid: boolean;
  reason?: InvalidReason;
  message?: string;
  kiroCost: number;
  /** Casillas afectadas (para dibujar el aviso antes de confirmar). */
  cells: Vec[];
}

/** Coste y área de una técnica sobre un objetivo, sin ejecutar nada ni consumir turno. */
export function previewTechnique(state: GameState, techniqueId: string, target: Vec): TechniquePreview {
  const def = getTechnique(techniqueId);
  if (!def) return { valid: false, reason: 'unknown_technique', message: REASON_TEXT.unknown_technique, kiroCost: 0, cells: [] };
  const reason = validateTechnique(state, techniqueId, target);
  const cells = techniqueCells(state, def, target);
  return reason
    ? { valid: false, reason, message: REASON_TEXT[reason], kiroCost: def.kiroCost, cells }
    : { valid: true, kiroCost: def.kiroCost, cells };
}

/** Motivo (en español) por el que una opción de un maestro/evento no se puede pagar ahora, o null si se puede. */
export function optionBlocker(state: GameState, opt: NpcOption): string | null {
  const p = state.player;
  const c = opt.cost;
  if (c?.hp !== undefined && p.hp <= c.hp) return `Necesitas más de ${c.hp} de vida.`;
  if (c?.coins !== undefined && p.coins < c.coins) return `Necesitas ${c.coins} monedas.`;
  if (c?.shards !== undefined && p.shards < c.shards) return `Necesitas ${c.shards} esquirlas.`;
  if (c?.kiro === 'all' && p.kiro < (c.minKiro ?? 1)) return `Necesitas al menos ${c.minKiro ?? 1} de kiro.`;
  if (c?.item && (p.inventory[c.item.id] ?? 0) < c.item.count) {
    return `Necesitas ${c.item.count} × ${getThrowable(c.item.id)?.name ?? c.item.id}.`;
  }
  if (opt.gains.some((g) => g.kind === 'advancedTechnique') && !nextLearnable(p)) {
    return 'Ya conoces todas las técnicas que se pueden enseñar.';
  }
  if (opt.gains.some((g) => g.kind === 'companion') && state.companion) return 'Ya llevas un compañero.';
  const pick = opt.gains.find((g): g is Extract<typeof g, { kind: 'companionPick' }> => g.kind === 'companionPick');
  if (pick) {
    if (pick.hero === null) return state.companion ? null : 'No llevas compañero.';
    if (state.companion?.hero === pick.hero) return 'Ya te acompaña.';
    if (pick.hero === p.hero || !state.world?.heroes.includes(pick.hero)) return 'No está disponible.';
  }
  const trip = opt.gains.find((g) => g.kind === 'travel');
  if (trip && !state.world?.unlocked.includes(trip.zone)) return 'Esa zona aún está cerrada.';
  const join = opt.gains.find((g): g is Extract<typeof g, { kind: 'recruit' | 'duel' }> => g.kind === 'recruit' || g.kind === 'duel');
  if (join) {
    if (!state.world) return 'Solo en el mundo por zonas.';
    if (state.world.heroes.includes(join.hero)) return 'Ya se ha unido a ti.';
    if (join.kind === 'duel' && state.enemies.some((e) => isRivalKind(e.kind))) return 'Ya hay un duelo en marcha.';
  }
  const eco = opt.gains.find((g): g is Extract<typeof g, { kind: 'ecoFate' }> => g.kind === 'ecoFate');
  if (eco) {
    if (eco.fate === 'self' && ecosCarriedBy(p.ecos, 'self').length >= ECO_CAPACITY) return `Ya llevas ${ECO_CAPACITY} Ecos sellados en ti.`;
    if (eco.fate !== 'self' && eco.fate !== 'free' && !state.world?.heroes.includes(eco.fate)) return 'No está disponible.';
  }
  if (opt.gains.some((g) => g.kind === 'identify') && !hasUnidentified(p)) return 'No llevas nada sin identificar.';
  const qa = opt.gains.find((g): g is Extract<typeof g, { kind: 'questAccept' }> => g.kind === 'questAccept');
  if (qa) {
    const w = state.world;
    if (!w) return 'Solo en el mundo por zonas.';
    if (questBook(w)[qa.id]) return 'Ya has aceptado este encargo.';
    if (Object.values(questBook(w)).filter((q) => q.status !== 'done').length >= MAX_ACTIVE_QUESTS) return `Ya llevas ${MAX_ACTIVE_QUESTS} encargos: cobra o cumple alguno antes.`;
  }
  const end = opt.gains.find((g): g is Extract<typeof g, { kind: 'ending' }> => g.kind === 'ending');
  if (end) {
    if (!state.world) return 'Solo en el mundo por zonas.';
    const a = endingAvailable(end.id as EndingId, endingFacts(state));
    if (!a.ok) return a.reason ?? 'No disponible.';
    if (end.id === 'tanido' && state.enemies.some((e) => e.kind === GRAN_ECO_ID)) return 'El Gran Eco ya está despierto.';
  }
  const qc = opt.gains.find((g): g is Extract<typeof g, { kind: 'questClaim' }> => g.kind === 'questClaim');
  if (qc) {
    const q = getQuest(qc.id);
    if (!q || !state.world || !questReady(q, questBook(state.world)[qc.id], p)) return 'Aún no has cumplido este encargo.';
  }
  return null;
}

/** Coste de subir un arma de su nivel actual al siguiente (null si ya está al máximo). */
export interface UpgradeQuote {
  level: number;
  maxed: boolean;
  coins: number;
  shards: number;
  canCoins: boolean;
  canShards: boolean;
}

export function upgradeQuote(state: GameState, weaponId: string): UpgradeQuote {
  const level = weaponLevel(state.player, weaponId);
  const maxed = level >= BALANCE.forge.maxLevel;
  const off = hasPerk(state.world, 'herreria_rebajada') ? 0.75 : 1;
  const coins = maxed ? 0 : Math.max(1, Math.round(BALANCE.forge.coins[level] * off));
  const shards = maxed ? 0 : Math.max(1, Math.round(BALANCE.forge.shards[level] * off));
  return { level, maxed, coins, shards, canCoins: !maxed && state.player.coins >= coins, canShards: !maxed && state.player.shards >= shards };
}

/** ¿Hay una mesa de forja con ese id junto al jugador? */
const forgeNear = (s: GameState, npcId: string): Npc | undefined => {
  const n = s.npcs.find((x) => x.id === npcId && x.kind === FORGE_KIND);
  return n && chebyshev(s.player.pos, n.pos) <= 1 ? n : undefined;
};

/** ¿Está el baúl de la aldea con ese id junto al jugador? */
const chestNear = (s: GameState, npcId: string): Npc | undefined => {
  const n = s.npcs.find((x) => x.id === npcId && x.kind === VILLAGE_NPCS.baul);
  return n && chebyshev(s.player.pos, n.pos) <= 1 ? n : undefined;
};

export function validateCommand(state: GameState, cmd: Command): InvalidReason | null {
  if (state.status !== 'playing') return 'run_over';
  const p = state.player;
  if (state.affinityOffer && cmd.type !== 'ChooseAffinity') return 'affinity_pending';
  if (state.pick && cmd.type !== 'Pick') return 'pick_pending';
  switch (cmd.type) {
    case 'Pick':
      return state.pick?.options.includes(cmd.choice) ? null : 'not_offered';
    case 'ChooseAffinity':
      return state.affinityOffer?.includes(cmd.affinity) ? null : 'not_offered';
    case 'Move': {
      if (!Number.isInteger(cmd.dx) || !Number.isInteger(cmd.dy) || Math.abs(cmd.dx) > 1 || Math.abs(cmd.dy) > 1 || (cmd.dx === 0 && cmd.dy === 0)) {
        return 'bad_direction';
      }
      const to = { x: p.pos.x + cmd.dx, y: p.pos.y + cmd.dy };
      if (!inBounds(state.map, to)) return 'out_of_bounds';
      if (!isWalkable(state.map, to) || barrierAt(state, to)) return 'blocked';
      if (!stepOk(state.map, p.pos, to)) return 'corner';
      if (p.statuses.some((st) => st.id === 'atado')) return 'tied';
      if (enemyAt(state, to) || chestAt(state, to) || npcAt(state, to) || isDecoyAt(state, to)) return 'occupied';
      return null;
    }
    case 'Wait':
    case 'Search':
      return null;
    case 'BasicAttack':
      return attackPlan(state, cmd.target).reason;
    case 'UseTechnique':
      return validateTechnique(state, cmd.techniqueId, cmd.target);
    case 'UseItem': {
      if (cmd.itemId.startsWith(MANUAL_PREFIX)) {
        const tech = getTechnique(cmd.itemId.slice(MANUAL_PREFIX.length));
        if (!tech) return 'unknown_item';
        if ((p.inventory[cmd.itemId] ?? 0) <= 0) return 'no_item';
        return p.techniques.includes(tech.id) || p.grimoire.includes(tech.id) ? 'already_known' : null;
      }
      if (!getArcana(cmd.itemId)) return 'unknown_item';
      return (p.inventory[cmd.itemId] ?? 0) > 0 ? null : 'no_item';
    }
    case 'EquipTechnique': {
      if (!p.grimoire.includes(cmd.techniqueId)) return 'not_in_grimoire';
      if (p.techniques.length < BALANCE.techniqueSlots) return null;
      return cmd.replace && p.techniques.includes(cmd.replace) ? null : 'bad_slot';
    }
    case 'Throw':
      return validateThrow(state, cmd.itemId, cmd.target);
    case 'EquipWeapon':
      if (cmd.weaponId === FISTS_ID) {
        if (p.equipment.weapon === null) return 'already_equipped';
        return isCursedGear(p.equipment.weapon) ? 'cursed' : null;
      }
      if (!getWeapon(cmd.weaponId)) return 'unknown_item';
      if (!p.weapons.includes(cmd.weaponId)) return 'no_item';
      if (p.equipment.weapon === cmd.weaponId) return 'already_equipped';
      if (!canWield(p, cmd.weaponId)) return 'too_weak';
      return isCursedGear(p.equipment.weapon) ? 'cursed' : null;
    case 'EquipTrinket': {
      const slot = trinketSlotOf(cmd.trinketId);
      if (!slot) return 'unknown_item';
      if (!p.trinkets.includes(cmd.trinketId)) return 'no_item';
      if (p.equipment[slot] === cmd.trinketId) return 'already_equipped';
      return isCursedTrinket(p.equipment[slot]) ? 'cursed' : null;
    }
    case 'UnequipTrinket': {
      const cur = p.equipment[cmd.slot];
      if (!cur) return 'no_item';
      return isCursedTrinket(cur) ? 'cursed' : null;
    }
    case 'EquipArmor':
      if (!getEquipment(cmd.armorId)) return 'unknown_item';
      if (!p.armors.includes(cmd.armorId)) return 'no_item';
      if (p.equipment.armor === cmd.armorId) return 'already_equipped';
      if (!canWear(p, cmd.armorId)) return 'too_weak';
      return isCursedGear(p.equipment.armor) ? 'cursed' : null;
    case 'Buy': {
      const npc = state.npcs.find((n) => n.id === cmd.npcId && n.kind === MERCHANT_KIND);
      if (!npc || chebyshev(p.pos, npc.pos) > 1) return 'not_adjacent';
      const offer = npc.stock?.find((o) => o.id === cmd.offerId);
      if (!offer) return 'unknown_item';
      if (offer.sold) return 'sold_out';
      if (p.coins < offer.price) return 'cannot_afford';
      return goesToPack(offer.itemId) && roomFor(p, offer.itemId, offer.count) < offer.count ? 'inventory_full' : null;
    }
    case 'Sell': {
      const npc = state.npcs.find((n) => n.id === cmd.npcId && n.kind === MERCHANT_KIND);
      if (!npc || chebyshev(p.pos, npc.pos) > 1) return 'not_adjacent';
      return sellBlocker(state, cmd.itemId);
    }
    case 'Drop': {
      // En la aldea lo que se tira se perdería al volver a cargar el mapa: para eso está el baúl. Tampoco sobre el vacío.
      if (atBase(state) || terrainAt(state.map, p.pos) === 'chasm') return 'cannot_drop';
      return dropBlocker(state, cmd.itemId);
    }
    case 'CraftCrystal': {
      if (!enchanterNear(state, cmd.npcId)) return 'not_at_enchanter';
      const r = getCrystalRecipe(cmd.crystalId);
      if (!r) return 'unknown_recipe';
      const have = workshopInventory(state);
      if (Object.entries(r.needs).some(([id, n]) => (have[id] ?? 0) < n)) return 'missing_materials';
      if (p.coins < r.coins) return 'cannot_afford';
      return roomAfter(p, packShare(state, r.needs), cmd.crystalId, 1) < 1 ? 'inventory_full' : null;
    }
    case 'Enchant': {
      if (!enchanterNear(state, cmd.npcId)) return 'not_at_enchanter';
      if (!p.weapons.includes(cmd.weaponId)) return 'no_item';
      const mod = modOfCrystal(cmd.crystalId);
      if (!mod) return 'unknown_item';
      if ((workshopInventory(state)[cmd.crystalId] ?? 0) < 1) return 'no_item';
      const blocker = enchantBlocker(cmd.weaponId);
      if (blocker) return blocker;
      if (getMod(cmd.weaponId)?.id === mod) return 'already_enchanted';
      return p.coins >= enchantCost(cmd.weaponId) ? null : 'cannot_afford';
    }
    case 'Imbue': {
      if (!enchanterNear(state, cmd.npcId)) return 'not_at_enchanter';
      const r = getImbue(cmd.resultId);
      if (!r) return 'unknown_item';
      const have = workshopInventory(state);
      if ((have[r.from] ?? 0) < 1 || (have[r.crystal] ?? 0) < 1) return 'missing_materials';
      if (p.coins < IMBUE_COINS) return 'cannot_afford';
      const n = Math.min(IMBUE_BATCH, have[r.from] ?? 0);
      return roomAfter(p, packShare(state, { [r.from]: n, [r.crystal]: 1 }), r.result, n) < n ? 'inventory_full' : null;
    }
    case 'LearnRecipe': {
      if (!alchemistNear(state, cmd.npcId)) return 'not_at_alchemist';
      const r = getAlchemyRecipe(cmd.recipeId);
      if (!r) return 'unknown_recipe';
      if (knowsRecipe(state.world, r.id)) return 'already_known';
      return canLearn(r, workshopView(state), state.world) ? null : 'learn_unmet';
    }
    case 'Brew': {
      if (!alchemistNear(state, cmd.npcId)) return 'not_at_alchemist';
      const r = getAlchemyRecipe(cmd.recipeId);
      if (!r) return 'unknown_recipe';
      if (!knowsRecipe(state.world, r.id)) return 'recipe_not_learned';
      const n = Math.max(1, Math.min(BATCH_MAX, Math.floor(cmd.count ?? 1)));
      const have = workshopInventory(state);
      if (Object.entries(r.needs).some(([id, k]) => (have[id] ?? 0) < k * n)) return 'missing_materials';
      if (p.coins < r.coins * n) return 'cannot_afford';
      const spend: Record<string, number> = {};
      for (const [id, k] of Object.entries(r.needs)) spend[id] = k * n;
      return roomAfter(p, packShare(state, spend), r.result, n) < n ? 'inventory_full' : null;
    }
    case 'BuyIngredient': {
      if (!alchemistNear(state, cmd.npcId)) return 'not_at_alchemist';
      const it = getShopItem(cmd.itemId);
      if (!it) return 'unknown_item';
      const n = Math.max(1, Math.min(BATCH_MAX * 2, Math.floor(cmd.count ?? 1)));
      if (p.coins < it.price * n) return 'cannot_afford';
      return roomFor(p, it.itemId, n) < n ? 'inventory_full' : null;
    }
    case 'BuyBag': {
      const npc = state.npcs.find((n) => n.id === cmd.npcId && n.kind === MERCHANT_KIND);
      if (!npc || chebyshev(p.pos, npc.pos) > 1) return 'not_adjacent';
      if (!getBag(cmd.bagId)) return 'unknown_item';
      const next = nextBagLevel(p, cmd.bagId as BagId);
      if (!next) return 'bag_maxed';
      return p.coins >= next.price ? null : 'cannot_afford';
    }
    case 'Craft': {
      if (!forgeNear(state, cmd.npcId)) return 'not_at_forge';
      const r = getRecipe(cmd.recipeId);
      if (!r) return 'unknown_recipe';
      if (r.relic && !p.relics.includes(r.relic)) return 'missing_relic';
      if (ownsGear(p, recipeBase(r))) return 'already_owned';
      const have = workshopInventory(state);
      if (Object.entries(r.needs).some(([id, n]) => (have[id] ?? 0) < n)) return 'missing_materials';
      return p.coins >= r.coins ? null : 'cannot_afford';
    }
    case 'Purify': {
      if (!forgeNear(state, cmd.npcId)) return 'not_at_forge';
      if (!p.weapons.includes(cmd.itemId) && !p.armors.includes(cmd.itemId) && !p.trinkets.includes(cmd.itemId)) return 'no_item';
      if (!(isCursedGear(cmd.itemId) || isCursedTrinket(cmd.itemId)) || !p.identified.includes(cmd.itemId)) return 'nothing_to_interact';
      return p.coins >= BALANCE.purifyCost ? null : 'cannot_afford';
    }
    case 'Interact': {
      if (chebyshev(p.pos, cmd.target) > 1) return 'not_adjacent';
      const chest = chestAt(state, cmd.target);
      if (chest) {
        if (chest.opened) return 'already_opened';
        return chest.locked && !p.keys.includes('llave_laca') ? 'locked_chest' : null;
      }
      if (npcAt(state, cmd.target)) return null;
      const terrain = terrainAt(state.map, cmd.target);
      if (terrain === 'locked') return p.keys.includes('llave_hierro') ? null : 'locked_door';
      if (terrain !== 'exit') return 'nothing_to_interact';
      return bossAlive(state) ? 'exit_sealed' : null;
    }
    case 'Upgrade': {
      if (!forgeNear(state, cmd.npcId)) return 'not_at_forge';
      if (!getWeapon(cmd.weaponId) || !p.weapons.includes(cmd.weaponId)) return 'no_item';
      const q = upgradeQuote(state, cmd.weaponId);
      if (q.maxed) return 'max_upgrade';
      return (cmd.pay === 'coins' ? q.canCoins : q.canShards) ? null : 'cannot_afford';
    }
    case 'Choose': {
      const npc = state.npcs.find((n) => n.id === cmd.npcId);
      const def = npc ? getNpc(npc.kind) : undefined;
      if (!npc || !def) return 'no_target';
      if (chebyshev(p.pos, npc.pos) > 1) return 'not_adjacent';
      if (npc.used) return 'already_used';
      const opt = npcOptions(npc).find((o) => o.id === cmd.optionId);
      if (!opt) return 'unknown_option';
      return optionBlocker(state, opt) ? 'option_unavailable' : null;
    }
    case 'CompanionOrder':
      return state.companion ? null : 'no_companion';
    case 'CompanionGive':
      return giveBlocker(state, cmd.itemId);
    case 'CompanionTake':
      if (!state.companion) return 'no_companion';
      if (heldBy(state, 'mate', cmd.itemId) <= 0) return 'no_item';
      return goesToPack(cmd.itemId) && roomFor(p, cmd.itemId, 1) < 1 ? 'inventory_full' : null;
    case 'ChestPut': {
      if (!chestNear(state, cmd.npcId)) return 'not_at_chest';
      if (heldBy(state, 'player', cmd.itemId) <= 0) return 'no_item';
      const worn = Object.values(p.equipment).includes(cmd.itemId);
      return worn && (isCursedGear(cmd.itemId) || isCursedTrinket(cmd.itemId)) ? 'cursed' : null;
    }
    case 'ChestTake':
      if (!chestNear(state, cmd.npcId)) return 'not_at_chest';
      if (heldBy(state, 'chest', cmd.itemId) <= 0) return 'no_item';
      return goesToPack(cmd.itemId) && roomFor(p, cmd.itemId, 1) < 1 ? 'inventory_full' : null;
    case 'Extract':
      return 'extraction_unavailable'; // Decisión del diseño: no disponible al inicio.
  }
}

/** ¿Estás junto a Kohaku, la tallista? */
function enchanterNear(s: GameState, npcId: string): boolean {
  const n = s.npcs.find((x) => x.id === npcId && x.kind === ENCHANTER_KIND);
  return !!n && chebyshev(s.player.pos, n.pos) <= 1;
}

/** ¿Estás junto a Ginjirō, el boticario? */
function alchemistNear(s: GameState, npcId: string): boolean {
  const n = s.npcs.find((x) => x.id === npcId && x.kind === ALCHEMIST_KIND);
  return !!n && chebyshev(s.player.pos, n.pos) <= 1;
}

/** Cuántas unidades de `id` cabrían tras gastar `spend` de la mochila (para comprobar una fabricación antes de hacerla). */
function roomAfter(p: Player, spend: Record<string, number>, id: string, n: number): number {
  const inv = { ...p.inventory };
  for (const [k, v] of Object.entries(spend)) {
    inv[k] = (inv[k] ?? 0) - v;
    if (inv[k] <= 0) delete inv[k];
  }
  return roomFor({ inventory: inv, bags: p.bags }, id, n);
}

// ----- Talleres de la aldea (Hito 9.6): forja, taller de cristales y botica cuentan también lo que guardas en el baúl -----

/** Lo que tienes a mano en un taller: la mochila y, en la aldea, también el baúl. Fuera de la aldea, solo la mochila. */
export function workshopInventory(s: GameState): Record<string, number> {
  if (s.floor !== 0 || !s.world) return s.player.inventory;
  const out: Record<string, number> = { ...s.player.inventory };
  for (const [id, n] of Object.entries(s.world.chest.items)) if (n > 0) out[id] = (out[id] ?? 0) + n;
  return out;
}

/** El jugador tal como lo ve un taller: con el baúl de la aldea incluido en su mochila (solo para mirar y comprobar, no para modificar). */
export const workshopView = (s: GameState): Player => ({ ...s.player, inventory: workshopInventory(s) });

/** Gasta `n` unidades de un taller: primero de la mochila y, si no bastan, del baúl. */
function spendStock(s: GameState, id: string, n: number): void {
  const fromPack = Math.min(n, s.player.inventory[id] ?? 0);
  dec(s.player.inventory, id, fromPack);
  if (n > fromPack && s.world) dec(s.world.chest.items, id, n - fromPack);
}

/** Cuánto de un gasto saldría de la mochila (lo del baúl no libera huecos). */
function packShare(s: GameState, spend: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(spend)) out[id] = Math.min(n, s.player.inventory[id] ?? 0);
  return out;
}

/** Cambia el id de un arma que posees (al encantarla): sustituye en la colección y el equipo y conserva el nivel de forja y que esté identificada. */
function rekeyWeapon(p: Player, from: string, to: string): string {
  if (from === to) return to;
  const i = p.weapons.indexOf(from);
  if (i >= 0) {
    if (p.weapons.includes(to)) p.weapons.splice(i, 1);
    else p.weapons[i] = to;
  }
  if (p.equipment.weapon === from) p.equipment.weapon = to;
  if (p.weaponLevels[from] !== undefined) {
    p.weaponLevels[to] = Math.max(p.weaponLevels[to] ?? 0, p.weaponLevels[from]);
    delete p.weaponLevels[from];
  }
  if (!p.identified.includes(to)) p.identified.push(to);
  return to;
}

// ----- Mochila por huecos y venta (Hito 9.1) -----

/** ¿Va a la mochila (ocupa huecos)? El equipo, las monedas, las esquirlas y las llaves no. */
const goesToPack = (id: string): boolean => !isGear(id) && id !== 'moneda' && id !== 'esquirla' && !isKey(id) && id !== RANDOM_TRINKET && id !== MANUAL_ITEM && id !== MANUAL_FUSION;

/** Por qué no se puede tirar un objeto (null = se puede): el equipo puesto, las monedas, las esquirlas y las llaves se quedan contigo. */
function dropBlocker(s: GameState, id: string): InvalidReason | null {
  const p = s.player;
  if (id === 'moneda' || id === 'esquirla' || isKey(id)) return 'cannot_drop';
  if (isGear(id)) {
    const owned = p.weapons.includes(id) || p.armors.includes(id) || p.trinkets.includes(id);
    if (!owned) return 'no_item';
    return Object.values(p.equipment).includes(id) ? 'already_equipped' : null;
  }
  return (p.inventory[id] ?? 0) > 0 ? null : 'no_item';
}

/** Por qué no se puede vender un objeto (null = se puede). */
function sellBlocker(s: GameState, id: string): InvalidReason | null {
  const p = s.player;
  if (isGear(id)) {
    const owned = p.weapons.includes(id) || p.armors.includes(id) || p.trinkets.includes(id);
    if (!owned) return 'no_item';
    return Object.values(p.equipment).includes(id) ? 'already_equipped' : null;
  }
  if ((p.inventory[id] ?? 0) <= 0) return 'no_item';
  return unitSellPrice(id) > 0 ? null : 'not_sellable';
}

// ---------- Resolución ----------

interface Ctx {
  state: GameState;
  events: GameEvent[];
  /** Acabas de caer a otro sector: sus enemigos no actúan en esta ronda (nadie te ha visto aterrizar). */
  fell?: boolean;
  /** Casilla a la que has atacado en esta ronda (la usa el compañero con la orden «solo si atacas»). */
  strike?: Vec;
}

function say(ctx: Ctx, text: string): void {
  ctx.state.log.push(text);
  const over = ctx.state.log.length - BALANCE.logLimit;
  if (over > 0) ctx.state.log.splice(0, over);
}

/** Muestra un diálogo una sola vez por expedición (la presentación lo pinta al recibir el evento). */
function dialogueOnce(ctx: Ctx, id: string): void {
  if (ctx.state.seenDialogues.includes(id)) return;
  ctx.state.seenDialogues.push(id);
  ctx.events.push({ type: 'Dialogue', id });
}

/** Un enemigo pasa de no saber de ti a saberlo. El jefe se presenta. */
function noticePlayer(ctx: Ctx, enemy: Enemy): void {
  ctx.events.push({ type: 'EnemyAlerted', enemyId: enemy.id });
  const intro = getEnemy(enemy.kind)?.boss?.dialogues.intro;
  if (intro) dialogueOnce(ctx, intro);
  if (getEnemy(enemy.kind)?.boss?.shield) raiseShield(ctx, enemy);
}

/** Un enemigo que recibe daño sabe dónde estás, aunque no te viera. */
function alertEnemy(ctx: Ctx, enemy: Enemy): void {
  if (enemy.alert === 0) noticePlayer(ctx, enemy);
  enemy.alert = BALANCE.alertTurns;
  enemy.tracking = false;
  enemy.unseen = false;
  enemy.lastSeen = { ...ctx.state.player.pos };
}

/** ¿Lo pillas por sorpresa? Si no sabe de ti, o va tras tu rastro sin haberte visto aún (esperando tras una puerta, un arbusto o una esquina). */
const caughtOffGuard = (e: Enemy): boolean => e.alert === 0 || e.unseen === true;

/** Fase del jefe según su vida restante: 1 (>2/3), 2 (>1/3), 3 (resto). */
const bossPhaseFor = (e: Enemy): number => (e.hp * 3 > e.maxHp * 2 ? 1 : e.hp * 3 > e.maxHp ? 2 : 3);

/** Casillas libres alrededor de `origin`, de más cerca a más lejos (orden fijo: desempate determinista). */
function freeCellsAround(s: GameState, origin: Vec, maxRadius: number): Vec[] {
  const out: Vec[] = [];
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) + Math.abs(dy) !== r) continue;
        const c = { x: origin.x + dx, y: origin.y + dy };
        if (cellFree(s, c)) out.push(c);
      }
    }
  }
  return out;
}

function summonEnemies(ctx: Ctx, owner: Enemy, enemyId: string, count: number, text: string): void {
  const s = ctx.state;
  const def = ENEMIES[enemyId];
  if (!def) return;
  const cells = freeCellsAround(s, owner.pos, 4);
  for (let i = 0; i < count && i < cells.length; i++) {
    const minion = createEnemy(def, `enemy-${enemyId}-${s.turn}-${owner.id}-${i}`, cells[i], s.floor);
    minion.alert = BALANCE.alertTurns;
    minion.lastSeen = { ...s.player.pos };
    s.enemies.push(minion);
    ctx.events.push({ type: 'EnemySummoned', enemyId: minion.id, pos: cells[i] });
  }
  say(ctx, text);
}

function updateBossPhase(ctx: Ctx, enemy: Enemy): void {
  const def = getEnemy(enemy.kind);
  if (!def?.boss || enemy.hp <= 0) return;
  const phase = bossPhaseFor(enemy);
  if (phase <= enemy.phase) return;
  enemy.phase = phase;
  ctx.events.push({ type: 'BossPhase', enemyId: enemy.id, phase });
  say(ctx, `${enemyName(enemy)} entra en la fase ${phase}.`);
  dialogueOnce(ctx, phase === 2 ? def.boss.dialogues.phase2 : def.boss.dialogues.phase3);
  if (phase === 3 && def.boss.phaseSummon) summonEnemies(ctx, enemy, def.boss.phaseSummon.enemy, def.boss.phaseSummon.count, def.boss.phaseSummon.text);
  if (def.boss.shield) raiseShield(ctx, enemy);
}

// ---------- Mecánicas de jefe: escudo de tablillas y sustitución ----------

/** ¿Está el jefe protegido ahora mismo? (queda alguna de sus tablillas en pie) */
function shieldUp(s: GameState, e: Enemy): boolean {
  const sh = getEnemy(e.kind)?.boss?.shield;
  return !!sh && s.enemies.some((o) => o.kind === sh.enemy && o.hp > 0);
}

/** Casillas de suelo libres a distancia de camino 2-6 del origen y separadas entre sí (para repartir tablillas por la arena). */
function spreadCells(ctx: Ctx, origin: Vec, count: number): Vec[] {
  const s = ctx.state;
  const pool = freeCellsAround(s, origin, 6).filter((c) => terrainAt(s.map, c) === 'floor' && manhattan(c, origin) >= 2 && chebyshev(c, s.player.pos) >= 2);
  const out: Vec[] = [];
  let guard = 0;
  while (out.length < count && pool.length > 0 && guard++ < 80) {
    const i = Math.floor(rand(ctx) * pool.length);
    const c = pool.splice(i, 1)[0];
    if (out.every((o) => manhattan(o, c) >= 3) || guard > 40) out.push(c);
  }
  return out;
}

/** El jefe alza sus tablillas (si no tiene ya). Mientras queden, no recibe daño. */
function raiseShield(ctx: Ctx, boss: Enemy): void {
  const s = ctx.state;
  const sh = getEnemy(boss.kind)?.boss?.shield;
  const tabletDef = sh ? ENEMIES[sh.enemy] : undefined;
  if (!sh || !tabletDef || shieldUp(s, boss)) return;
  const cells = spreadCells(ctx, boss.pos, sh.count + (boss.phase >= 3 ? 1 : 0));
  if (cells.length === 0) return;
  cells.forEach((c, i) => {
    const tablet = createBoss(tabletDef, `enemy-${sh.enemy}-${s.turn}-${boss.id}-${i}`, c);
    tablet.phase = 0;
    s.enemies.push(tablet);
    ctx.events.push({ type: 'EnemySummoned', enemyId: tablet.id, pos: c });
  });
  ctx.events.push({ type: 'ShieldRaised', enemyId: boss.id });
  say(ctx, sh.text);
}

/** Sustitución del jefe (Yūgiri): su sitio lo ocupa una marioneta y él reaparece lejos. Devuelve si ocurrió. */
function substituteBoss(ctx: Ctx, boss: Enemy): boolean {
  const s = ctx.state;
  const sub = getEnemy(boss.kind)?.boss?.substitute;
  const puppetDef = sub ? ENEMIES[sub.enemy] : undefined;
  if (!sub || !puppetDef || (boss.cooldowns.kawarimi ?? 0) > 0) return false;
  const spots = freeCellsAround(s, boss.pos, 9).filter((c) => terrainAt(s.map, c) === 'floor' && manhattan(c, s.player.pos) >= 4 && manhattan(c, boss.pos) >= 4);
  if (spots.length === 0) return false;
  const dest = spots[Math.floor(rand(ctx) * spots.length)];
  const from = boss.pos;
  cancelTelegraphs(ctx, boss.id);
  boss.pos = dest;
  boss.cooldowns.kawarimi = boss.phase >= 3 ? Math.ceil(sub.cooldown * 0.6) : sub.cooldown;
  const puppet = createBoss(puppetDef, `enemy-${sub.enemy}-${s.turn}-${boss.id}`, from);
  puppet.phase = 0;
  puppet.alert = BALANCE.alertTurns;
  puppet.lastSeen = { ...s.player.pos };
  s.enemies.push(puppet);
  ctx.events.push({ type: 'Substitution', enemyId: boss.id, from, to: dest });
  ctx.events.push({ type: 'EnemySummoned', enemyId: puppet.id, pos: from });
  say(ctx, sub.text);
  return true;
}

function damageEnemy(ctx: Ctx, enemy: Enemy, amount: number, source: string, mult = 1): void {
  if (amount > 0 && enemy.hp > 0) {
    if (shieldUp(ctx.state, enemy)) {
      // El escudo de tablillas absorbe el golpe.
      ctx.events.push({ type: 'ShieldHit', enemyId: enemy.id });
      say(ctx, `El escudo de tablillas absorbe el golpe a ${enemyName(enemy)}: ¡hay que romper las tablillas!`);
      alertEnemy(ctx, enemy);
      return;
    }
    if (getEnemy(enemy.kind)?.boss?.substitute && substituteBoss(ctx, enemy)) {
      alertEnemy(ctx, enemy);
      return;
    }
  }
  enemy.hp = Math.max(0, enemy.hp - amount);
  ctx.state.stats.damageDealt += amount;
  ctx.events.push(mult === 1 ? { type: 'DamageApplied', targetId: enemy.id, amount, source } : { type: 'DamageApplied', targetId: enemy.id, amount, source, mult });
  alertEnemy(ctx, enemy);
  updateBossPhase(ctx, enemy);
}

/** Marea Viva: toda curación rinde un 50 % más. */
function boostHeal(p: Player, amount: number): number {
  let m = 1;
  if (hasPassive(p, 'marea_viva') || hasPassive(p, 'sello_de_vida')) m *= 1.5;
  if (hasPassive(p, 'bosque_vivo')) m *= 1.25;
  return m === 1 ? amount : Math.ceil(amount * m);
}

/**
 * Multiplicador de daño de las pasivas de los personajes que se desbloquean durante la expedición (Hito 9.4); los cinco originales
 * dan ×1. `basic` = golpes y arrojadizas; `tech` = técnicas. Se redondea y nunca baja de 1.
 */
function passiveMult(p: Player, enemy: Enemy, kind: 'basic' | 'tech'): number {
  let m = 1;
  if (hasPassive(p, 'corazon_desbocado') && p.hp * 2 < p.maxHp) m *= kind === 'basic' ? 1.5 : 1.3;
  if (hasPassive(p, 'voluntad_de_hierro') && kind === 'tech') m *= 1.2;
  if (hasPassive(p, 'mente_fria') && enemy.statuses.some((st) => st.id === 'atado' || st.id === 'ralentizado' || st.id === 'aturdido')) m *= 1.3;
  if (hasPassive(p, 'mira_fulgurante') && chebyshev(p.pos, enemy.pos) >= 3) m *= 1.3;
  return m;
}
const boosted = (dmg: number, m: number): number => (m === 1 ? dmg : Math.max(1, Math.round(dmg * m)));

/** Probabilidad de esquivar un golpe (Marca del Instante 25 %, Ojo del Cuervo 15 %). */
function dodgeChance(p: Player): number {
  return (hasPassive(p, 'marca_del_instante') ? 0.25 : 0) + (hasPassive(p, 'ojo_del_cuervo') ? 0.15 : 0);
}

/** ¿Esquivas el golpe de este enemigo? Solo gasta azar quien tiene una pasiva de esquiva (las partidas de siempre no cambian). */
function tryDodge(ctx: Ctx, enemy: Enemy): boolean {
  const chance = dodgeChance(ctx.state.player);
  if (chance <= 0 || ctx.state.debug?.god) return false;
  if (rand(ctx) >= chance) return false;
  say(ctx, `¡Esquivas el golpe de ${enemyName(enemy)}!`);
  return true;
}

/** Turnos extra de un estado que provocas, según la pasiva (Mente Fría: atar y frenar; Ojo del Cuervo: ceguera y aturdimiento). */
function statusBonusTurns(p: Player, status: StatusId): number {
  if (hasPassive(p, 'mente_fria') && (status === 'atado' || status === 'ralentizado')) return 2;
  if (hasPassive(p, 'ojo_del_cuervo') && (status === 'aturdido' || status === 'ceguera')) return 2;
  return 0;
}

/** Sello de Vida: una vez por sector, al caer por debajo del 30 % de vida recuperas el 40 % de tu vida máxima. */
function lifeSeal(ctx: Ctx): void {
  const s = ctx.state;
  const p = s.player;
  if (!hasPassive(p, 'sello_de_vida') || p.hp <= 0 || p.hp >= p.maxHp * 0.3 || p.lifeSealFloor === s.floor) return;
  p.lifeSealFloor = s.floor;
  const gained = Math.min(Math.ceil(p.maxHp * 0.4), p.maxHp - p.hp);
  p.hp += gained;
  ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'hp' });
  say(ctx, `El Sello de Vida se enciende: recuperas ${gained} de vida.`);
}

function defeatPlayer(ctx: Ctx): void {
  if (ctx.state.status !== 'playing') return;
  ctx.state.status = 'lost';
  ctx.events.push({ type: 'PlayerDefeated' });
  say(ctx, ctx.state.world ? 'Caes derrotado...' : 'Caes derrotado. La expedición termina.');
}

/** Multiplicador con que un enemigo te daña según su afinidad frente a tu afinidad de nacimiento (tu debilidad). */
function incomingFactor(s: GameState, e: Enemy): number {
  const f = affinityFactor([e.affinity], s.player.affinity);
  return f > 1 && wornEffects(s.player.equipment).weakCover ? 1 + (f - 1) / 2 : f;
}

/** Frase para el registro cuando la afinidad cambia el daño. */
function factorNote(factor: number, who: 'enemy' | 'you'): string {
  if (factor > 1) return who === 'enemy' ? ' ¡Es débil a esa afinidad!' : ' ¡Es tu punto débil!';
  if (factor < 1) return who === 'enemy' ? ' Lo resiste.' : ' Lo resistes.';
  return '';
}

function damagePlayer(ctx: Ctx, rawAmount: number, source: string, mult = 1): void {
  const p = ctx.state.player;
  if (ctx.state.debug?.god) return; // modo debug: invulnerable
  let amount = rawAmount + (rawAmount > 0 ? (getMod(p.equipment.armor)?.damageTaken ?? 0) + (wornEffects(p.equipment).damageTaken ?? 0) : 0);
  if (amount > 1 && hasPassive(p, 'piel_de_granito')) amount -= 1; // Piel de Granito: un punto menos por golpe.
  p.hp = Math.max(0, p.hp - amount);
  ctx.state.stats.damageTaken += amount;
  ctx.events.push(mult === 1 ? { type: 'DamageApplied', targetId: 'player', amount, source } : { type: 'DamageApplied', targetId: 'player', amount, source, mult });
  if (amount > 0 && p.hp > 0) {
    // Usar la vestimenta (aguantar golpes) y las joyas (pelear con ellas) las acerca a revelarse.
    addWear(ctx, p.equipment.armor, BALANCE.identifyUse.armor);
    addWear(ctx, p.equipment.ring, BALANCE.identifyUse.trinket);
    addWear(ctx, p.equipment.pendant, BALANCE.identifyUse.trinket);
  }
  if (p.hp <= 0) {
    ctx.state.stats.defeatedBy = ctx.state.enemies.find((e) => e.id === source)?.kind ?? source;
    defeatPlayer(ctx);
  } else lifeSeal(ctx);
}

/** Un estado no se acumula: volver a aplicarlo refresca su duración al máximo de ambas. */
function applyStatus(target: { statuses: { id: StatusId; turns: number }[] }, id: StatusId, turns: number): void {
  const existing = target.statuses.find((s) => s.id === id);
  if (existing) existing.turns = Math.max(existing.turns, turns);
  else target.statuses.push({ id, turns });
}

/** Daño por ronda de quemadura y veneno: un porcentaje de la vida máxima (mínimo `burnDamage`), más suave contra jefes. */
function dotDamage(target: { maxHp: number }, boss: boolean): number {
  return Math.max(BALANCE.burnDamage, Math.round(target.maxHp * (boss ? BALANCE.dot.bossPct : BALANCE.dot.pct)));
}

function tickStatuses(ctx: Ctx, target: Player | Enemy, targetId: string): void {
  let exhausted = false;
  for (const st of target.statuses) {
    if ((st.id === 'regeneracion' || st.id === 'despertar') && targetId === 'player' && target.hp < target.maxHp) {
      target.hp += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
    }
    if ((st.id === 'quemadura' || st.id === 'veneno') && !(targetId !== 'player' && shieldUp(ctx.state, target as Enemy)) && !(targetId === 'player' && ctx.state.debug?.god)) {
      const dot = dotDamage(target, targetId !== 'player' && isBoss(target as Enemy));
      target.hp = Math.max(0, target.hp - dot);
      if (targetId === 'player') ctx.state.stats.damageTaken += dot;
      else ctx.state.stats.damageDealt += dot;
      ctx.events.push({ type: 'DamageApplied', targetId, amount: dot, source: st.id });
    }
    st.turns -= 1;
    if (st.id === 'despertar' && st.turns <= 0 && targetId === 'player') exhausted = true;
  }
  target.statuses = target.statuses.filter((st) => st.turns > 0);
  if (exhausted) {
    applyStatus(target, 'ralentizado', BALANCE.awakenExhaust);
    ctx.events.push({ type: 'StatusApplied', targetId, status: 'ralentizado', turns: BALANCE.awakenExhaust });
  }
}

/** Efectos de una poción o pergamino. Usarlo lo identifica para el resto de la expedición. */
function useArcana(ctx: Ctx, id: string): void {
  const s = ctx.state;
  const p = s.player;
  const def = getArcana(id);
  if (!def) return;
  const shownName = itemName(id, s);
  consume(p, id);
  s.stats.itemsUsed += 1;
  ctx.events.push({ type: 'ItemUsed', itemId: id });
  say(ctx, isPotion(id) ? `Bebes ${shownName}.` : `Desenrollas ${shownName}.`);
  if (isPotion(id)) drinkPotion(ctx, (getPotion(id) as NonNullable<ReturnType<typeof getPotion>>).effect);
  else readScroll(ctx, (getScroll(id) as NonNullable<ReturnType<typeof getScroll>>).effect);
  if (!p.known.includes(id)) {
    p.known.push(id);
    ctx.events.push({ type: 'ArcanaIdentified', itemId: id });
    say(ctx, `Ahora lo sabes: era ${def.name}.`);
  }
}

function drinkPotion(ctx: Ctx, fx: PotionEffect): void {
  const s = ctx.state;
  const p = s.player;
  switch (fx.kind) {
    case 'heal': {
      const gained = Math.min(boostHeal(p, fx.amount), p.maxHp - p.hp);
      p.hp += gained;
      ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'hp' });
      say(ctx, `Recuperas ${gained} de vida.`);
      if (fx.cleanse) p.statuses = p.statuses.filter((st) => st.id !== 'quemadura' && st.id !== 'veneno' && st.id !== 'ceguera');
      return;
    }
    case 'kiro': {
      const gained = Math.min(fx.amount, p.maxKiro - p.kiro);
      p.kiro += gained;
      ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'kiro' });
      say(ctx, `Recuperas ${gained} de kiro.`);
      return;
    }
    case 'strength':
      p.strength += 1;
      say(ctx, `Sientes los músculos arder: tu Fuerza sube a ${p.strength} para siempre.`);
      return;
    case 'status':
      applyStatus(p, fx.status, fx.turns);
      ctx.events.push({ type: 'StatusApplied', targetId: 'player', status: fx.status, turns: fx.turns });
      say(ctx, STATUS_NAMES[fx.status] ? `${STATUS_NAMES[fx.status]} (${fx.turns} rondas).` : `Efecto: ${fx.status}.`);
      return;
    case 'reveal':
      revealMap(ctx);
      return;
    case 'alarm':
      raiseAlarm(ctx, 'Un silbido agudo recorre el sector: todos saben dónde estás.');
      return;
  }
}

/** Descubre el efecto de una poción o pergamino para el resto de la expedición. */
function identifyArcana(ctx: Ctx, id: string): void {
  const p = ctx.state.player;
  const def = getArcana(id);
  if (!def || p.known.includes(id)) return;
  p.known.push(id);
  ctx.events.push({ type: 'ArcanaIdentified', itemId: id });
  say(ctx, `Ahora lo sabes: era ${def.name}.`);
}

/** Lanza una poción: se rompe donde cae (o en el primer enemigo) y su efecto alcanza un área. Las buenas se derraman sin más. */
function throwPotion(ctx: Ctx, id: string, target: Vec): void {
  const s = ctx.state;
  const p = s.player;
  const def = getPotion(id) as NonNullable<ReturnType<typeof getPotion>>;
  const shown = itemName(id, s);
  consume(p, id);
  s.stats.itemsUsed += 1;
  const { landing, victim } = throwPath(s, target);
  ctx.events.push({ type: 'ItemThrown', itemId: id, from: p.pos, to: landing, hit: Boolean(victim) });
  say(ctx, `Lanzas ${shown}: el frasco se hace añicos.`);
  const fx = def.thrown;
  if (!fx) {
    say(ctx, 'El líquido se derrama por el suelo sin provocar nada que se vea. (Una poción buena desperdiciada.)');
    return;
  }
  const cells = region(s, landing, BALANCE.potionThrow.radius, true);
  const inArea = (pos: Vec): boolean => cells.some((c) => equals(c, pos));
  const foes = s.enemies.filter((e) => e.hp > 0 && inArea(e.pos));
  const hitYou = inArea(p.pos);
  const inflict = (status: StatusId, turns: number, verb: string): void => {
    for (const e of foes) {
      if (isBoss(e) && BOSS_IMMUNE.includes(status)) {
        say(ctx, `${enemyName(e)} resiste el efecto.`);
        continue;
      }
      applyStatus(e, status, turns);
      ctx.events.push({ type: 'StatusApplied', targetId: e.id, status, turns });
      alertEnemy(ctx, e);
    }
    if (hitYou) {
      applyStatus(p, status, turns);
      ctx.events.push({ type: 'StatusApplied', targetId: 'player', status, turns });
      say(ctx, `¡Las salpicaduras te alcanzan!`);
    }
    say(ctx, foes.length > 0 ? `${verb} a ${foes.length === 1 ? enemyName(foes[0]) : `${foes.length} enemigos`}.` : `${verb}, pero no alcanza a nadie.`);
  };
  switch (fx.kind) {
    case 'fire':
      igniteArea(ctx, cells);
      inflict('quemadura', fx.burnTurns, 'Las llamas prenden');
      break;
    case 'poison':
      inflict('veneno', fx.turns, 'Una nube de hiel envenena');
      break;
    case 'blind':
      inflict('ceguera', fx.turns, 'Una niebla negra ciega');
      break;
    case 'lure': {
      let lured = 0;
      for (const e of s.enemies) {
        if (e.hp <= 0 || isBoss(e) || manhattan(e.pos, landing) > BALANCE.chaseLimit) continue;
        if (e.alert === 0) noticePlayer(ctx, e);
        e.alert = BALANCE.alertTurns;
        e.lastSeen = { ...landing };
        e.tracking = false;
        lured += 1;
      }
      say(ctx, lured > 0 ? `Un silbido agudo resuena donde cayó: ${lured} enemigo${lured === 1 ? '' : 's'} acuden hacia allí.` : 'Un silbido agudo resuena, pero nadie acude.');
      break;
    }
  }
  identifyArcana(ctx, id);
}

function revealMap(ctx: Ctx): void {
  ctx.state.explored.fill(true);
  say(ctx, 'El mapa del sector se despliega ante tus ojos.');
}

function raiseAlarm(ctx: Ctx, text: string): void {
  const s = ctx.state;
  for (const e of s.enemies) {
    if (e.hp <= 0) continue;
    if (e.alert === 0) noticePlayer(ctx, e);
    e.alert = BALANCE.alertTurns;
    e.lastSeen = { ...s.player.pos };
    e.tracking = false;
  }
  say(ctx, text);
}

function readScroll(ctx: Ctx, fx: ScrollEffect): void {
  const s = ctx.state;
  const p = s.player;
  switch (fx.kind) {
    case 'summon':
      summonAllies(ctx, fx.ally, fx.count, fx.turns);
      return;
    case 'teleport': {
      const cells: Vec[] = [];
      for (let y = 0; y < s.map.height; y++) {
        for (let x = 0; x < s.map.width; x++) {
          const c = { x, y };
          if (s.explored[y * s.map.width + x] && terrainAt(s.map, c) === 'floor' && cellFree(s, c) && manhattan(c, p.pos) >= 6) cells.push(c);
        }
      }
      if (cells.length === 0) {
        say(ctx, 'El tronco cae sin más: no hay a dónde ir.');
        return;
      }
      const dest = cells[Math.floor(rand(ctx) * cells.length)];
      const from = p.pos;
      p.pos = dest;
      ctx.events.push({ type: 'PlayerMoved', from, to: dest });
      placeDecoy(ctx, from, 8);
      say(ctx, 'Reapareces lejos, en otro punto que ya conocías.');
      return;
    }
    case 'reveal':
      revealMap(ctx);
      return;
    case 'purify': {
      const cleaned: string[] = [];
      for (const slot of ['weapon', 'armor'] as const) {
        const cur = p.equipment[slot];
        if (cur && isCursedGear(cur)) cleaned.push(itemName(purifyGear(ctx, cur), s));
      }
      for (const slot of ['ring', 'pendant'] as const) {
        const cur = p.equipment[slot];
        if (cur && isCursedTrinket(cur)) cleaned.push(itemName(purifyTrinket(ctx, cur), s));
      }
      say(ctx, cleaned.length ? `Los sellos malditos se desvanecen: ${cleaned.join(' y ')}.` : 'No hay ninguna maldición que romper en lo que llevas puesto.');
      return;
    }
    case 'blast': {
      const cells = region(s, p.pos, fx.radius, true, 'square');
      const hit = s.enemies.filter((e) => e.hp > 0 && cells.some((c) => equals(c, e.pos)));
      for (const e of hit) {
        damageEnemy(ctx, e, fx.power, 'sello_explosivo');
        say(ctx, `La explosión alcanza a ${enemyName(e)} (${fx.power} de daño).`);
      }
      const broken = shatterWalls(ctx, cells);
      if (hit.length === 0 && broken === 0) say(ctx, 'El sello estalla sin tocar a nadie.');
      ctx.events.push({ type: 'TechniqueCast', techniqueId: 'sello_explosivo', target: p.pos, cells });
      return;
    }
    case 'bind':
    case 'stun': {
      const status: StatusId = fx.kind === 'bind' ? 'atado' : 'aturdido';
      const visible = visibleCells(s);
      let n = 0;
      for (const e of s.enemies) {
        if (e.hp <= 0 || !canSeeEntity(s, visible, e.pos) || isBoss(e)) continue;
        applyStatus(e, status, fx.turns);
        ctx.events.push({ type: 'StatusApplied', targetId: e.id, status, turns: fx.turns });
        alertEnemy(ctx, e);
        n += 1;
      }
      say(ctx, n > 0 ? `${n} ${n === 1 ? 'enemigo queda' : 'enemigos quedan'} ${fx.kind === 'bind' ? 'inmovilizados' : 'aturdidos'} ${fx.turns} rondas.` : 'No hay nadie a la vista (o se resisten).');
      return;
    }
    case 'upgrade': {
      const w = p.equipment.weapon;
      if (!w || weaponLevel(p, w) >= BALANCE.forge.maxLevel) {
        say(ctx, 'Tu arma ya no admite más refuerzos: el sello se consume sin efecto.');
        return;
      }
      p.weaponLevels[w] = weaponLevel(p, w) + 1;
      ctx.events.push({ type: 'WeaponUpgraded', weaponId: w, level: p.weaponLevels[w] });
      say(ctx, `${itemName(w, s)} se refuerza: +${p.weaponLevels[w]}.`);
      return;
    }
    case 'identify': {
      // Revela UN objeto a elección del jugador: cualquier arma, vestimenta o joya sin identificar, o una poción o
      // pergamino de la mochila cuyo efecto aún no conozca. Con una sola opción se aplica sin preguntar.
      const options = identifyCandidates(p);
      if (options.length === 0) {
        say(ctx, 'El pergamino brilla, pero no hay nada que revelar: todo lo que llevas ya lo conoces.');
      } else if (options.length === 1) {
        revealChoice(ctx, options[0]);
      } else {
        s.pick = { kind: 'identify', options };
        say(ctx, 'El pergamino arde con una luz clara: elige qué objeto quieres revelar.');
      }
      return;
    }
    case 'alarm':
      raiseAlarm(ctx, 'Un trueno sin tormenta retumba por la cripta: todos saben dónde estás.');
      return;
  }
}

/** Gasta una unidad de un objeto de la mochila. */
function consume(p: Player, itemId: string, n = 1): void {
  const left = (p.inventory[itemId] ?? 0) - n;
  if (left > 0) p.inventory[itemId] = left;
  else delete p.inventory[itemId];
}

/** Sube un nivel: más vida, kiro y poder, y técnicas del kit o de la segunda afinidad. */
function levelUp(ctx: Ctx): void {
  const p = ctx.state.player;
  p.level += 1;
  p.maxHp += BALANCE.levelUp.hp;
  p.hp = Math.min(p.maxHp, p.hp + BALANCE.levelUp.hp);
  p.maxKiro += BALANCE.levelUp.kiro;
  p.kiro += BALANCE.levelUp.kiro;
  if (p.level % BALANCE.levelUp.powerEvery === 0) p.power += 1;
  if (p.affinity2) p.tier2 += 1;
  const unlocked = [...kitAt(p.hero, p.level), ...(p.affinity2 ? techniquesFor(p.affinity2, p.tier2) : [])];
  const learned = unlocked.filter((id, i) => unlocked.indexOf(id) === i && !p.techniques.includes(id) && !p.grimoire.includes(id));
  ctx.events.push({ type: 'LevelUp', level: p.level, learned });
  say(ctx, `¡Subes al nivel ${p.level}!`);
  for (const id of learned) learnTechnique(ctx, id);
}

/** Experiencia que da un enemigo al caer en un sector: crece con la profundidad y se triplica con los jefes. */
export function xpFor(e: Enemy, floor: number): number {
  const base = getEnemy(e.kind)?.xp ?? 0;
  const scaled = base * (1 + BALANCE.xp.depthBonus * Math.max(0, floor - 1)) * (isBoss(e) ? BALANCE.xp.bossMult : 1);
  return Math.max(base > 0 ? 1 : 0, Math.round(scaled));
}

/** Suma experiencia y sube de nivel cuantas veces toque (hasta el nivel máximo). */
export function gainXp(ctx: Ctx, amount: number): void {
  const p = ctx.state.player;
  if (amount <= 0 || p.level >= BALANCE.xp.maxLevel) return;
  p.xp += amount;
  ctx.events.push({ type: 'XpGained', amount });
  while (p.level < BALANCE.xp.maxLevel && p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    levelUp(ctx);
  }
  if (p.level >= BALANCE.xp.maxLevel) p.xp = 0;
}

/** Aprende una técnica: va a una ranura libre si la hay y, si no, al grimorio (el jugador elige luego cuál sustituir). */
function learnTechnique(ctx: Ctx, id: string): boolean {
  const p = ctx.state.player;
  const def = getTechnique(id);
  if (!def || p.techniques.includes(id) || p.grimoire.includes(id)) return false;
  const equipped = p.techniques.length < BALANCE.techniqueSlots;
  (equipped ? p.techniques : p.grimoire).push(id);
  ctx.events.push({ type: 'TechniqueLearned', techniqueId: id, equipped });
  say(ctx, equipped ? `Aprendes ${def.name}.` : `Aprendes ${def.name}, pero no tienes ranura libre: elige cuál de tus técnicas sustituir (Tab → Técnicas).`);
  return true;
}

/** Manual de la técnica de fusión de tus dos afinidades, si aún no la conoces ni la llevas como manual. */
function fusionManualFor(p: Player): string | undefined {
  const f = fusionFor(p.affinity, p.affinity2);
  if (!f || p.techniques.includes(f.id) || p.grimoire.includes(f.id) || p.inventory[MANUAL_PREFIX + f.id] > 0) return undefined;
  return MANUAL_PREFIX + f.id;
}

/** Primera técnica aprendible de tu afinidad (o común) que todavía no conoces ni llevas como manual. */
function nextLearnable(p: Player): string | undefined {
  return teachableFor(p).find((id) => !p.techniques.includes(id) && !p.grimoire.includes(id) && !(p.inventory[MANUAL_PREFIX + id] > 0));
}

/** Cuenta una baja: da experiencia y, al caer el último enemigo del sector (los convocados no cuentan), un bonus por despejarlo. */
function registerKill(ctx: Ctx, e: Enemy): void {
  const s = ctx.state;
  const def = getEnemy(e.kind);
  // Los convocados no dan experiencia (se evitan granjas con las invocaciones de los jefes), salvo el rival de un duelo.
  if (def?.summoned && !isRivalKind(e.kind)) return;
  gainXp(ctx, xpFor(e, s.floor));
  if (def?.summoned) return;
  s.floorKilled += 1;
  // Voluntad de Hierro (Kagetora): cada enemigo que cae te da vida y kiro.
  if (hasPassive(s.player, 'voluntad_de_hierro') && s.status === 'playing') {
    s.player.hp = Math.min(s.player.maxHp, s.player.hp + 2);
    s.player.kiro = Math.min(s.player.maxKiro, s.player.kiro + 1);
    ctx.events.push({ type: 'HealApplied', amount: 2, resource: 'hp' });
  }
  questProgress(ctx, (q) => killCounts(q, e.kind) || (q.objective.kind === 'hunt' && q.objective.enemy === e.kind));
  if (!s.floorCleared && s.floorEnemies > 0 && s.floorKilled >= s.floorEnemies) {
    s.floorCleared = true;
    ctx.events.push({ type: 'FloorCleared', floor: s.floor });
    say(ctx, '¡Sector despejado!');
    gainXp(ctx, BALANCE.xp.clearBase + BALANCE.xp.clearPerFloor * s.floor);
    questProgress(ctx, (q) => q.objective.kind === 'clear');
  }
}

// ---------- Encargos del tablón (Hito 8.2) ----------

/** Pone al día lo que ofrece el tablón: aceptar los encargos nuevos, y consultar o cobrar los que ya llevas. */
function refreshBoard(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world;
  const board = s.npcs.find((n) => n.kind === VILLAGE_NPCS.tablon);
  if (!w || !board) return;
  const book = questBook(w);
  const ready: string[] = [];
  const doing: string[] = [];
  for (const q of QUESTS) {
    const st = book[q.id];
    if (st && st.status !== 'done') (questReady(q, st, s.player) ? ready : doing).push(questReady(q, st, s.player) ? questOptionIds.claim(q.id) : questOptionIds.status(q.id));
  }
  board.offer = [...ready, ...doing, ...availableQuests(w).map((q) => questOptionIds.accept(q.id))];
}

function acceptQuest(ctx: Ctx, id: string): void {
  const w = ctx.state.world;
  const q = getQuest(id);
  if (!w || !q) return;
  (w.quests ??= {})[id] = { status: 'active', progress: 0 };
  ctx.events.push({ type: 'QuestAccepted', questId: id });
  say(ctx, `Encargo aceptado: ${q.title}. ${objectiveText(q)}.`);
  refreshBoard(ctx);
}

/** Texto de cómo va un encargo (lo que se ve al consultarlo en el tablón). */
function questProgressText(s: GameState, id: string): string {
  const q = getQuest(id);
  const st = s.world ? questBook(s.world)[id] : undefined;
  if (!q || !st) return 'Ese encargo no está en curso.';
  if (q.objective.kind === 'gather') return `${q.title}: llevas ${Math.min(s.player.inventory[q.objective.item] ?? 0, q.objective.count)}/${q.objective.count}. ${objectiveText(q)}.`;
  return `${q.title}: ${Math.min(st.progress, questTarget(q))}/${questTarget(q)}. ${objectiveText(q)}.`;
}

/** Suma avance a los encargos activos de la zona actual que cumplan el predicado; al llegar a la meta quedan listos para cobrar. */
function questProgress(ctx: Ctx, matches: (q: QuestDef) => boolean): void {
  const w = ctx.state.world;
  if (!w?.zone) return;
  for (const q of QUESTS) {
    const st = w.quests?.[q.id];
    if (!st || st.status !== 'active' || q.zone !== w.zone || q.objective.kind === 'gather' || !matches(q)) continue;
    st.progress += 1;
    if (st.progress >= questTarget(q)) {
      st.status = 'ready';
      ctx.events.push({ type: 'QuestReady', questId: q.id });
      say(ctx, `¡Encargo cumplido: ${q.title}! Vuelve al tablón de Hotaru a cobrarlo.`);
    } else {
      say(ctx, `Encargo «${q.title}»: ${st.progress}/${questTarget(q)}.`);
    }
  }
}

/** El shinobi de una cacería activa espera en su sector (también si repites la zona). */
function placeQuestTargets(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world;
  if (!w?.zone) return;
  for (const q of QUESTS) {
    if (q.zone !== w.zone || q.objective.kind !== 'hunt' || w.quests?.[q.id]?.status !== 'active' || huntFloor(q) !== s.floor) continue;
    const def = getEnemy(q.objective.enemy);
    if (!def || s.enemies.some((e) => e.kind === def.id)) continue;
    const free = (c: Vec): boolean => terrainAt(s.map, c) === 'floor' && !enemyAt(s, c) && !chestAt(s, c) && !npcAt(s, c) && !equals(s.player.pos, c);
    const far: Vec[] = [];
    const near: Vec[] = [];
    for (let y = 0; y < s.map.height; y++) {
      for (let x = 0; x < s.map.width; x++) {
        const c = { x, y };
        if (free(c)) (manhattan(c, s.player.pos) >= 10 ? far : near).push(c);
      }
    }
    const pool = far.length > 0 ? far : near;
    if (pool.length === 0) continue;
    const at = pool[Math.floor(rand(ctx) * pool.length)];
    s.enemies.push(createEnemy(def, `enemy-quest-${q.id}`, at, s.floor));
    s.floorEnemies += 1;
    say(ctx, `${def.name} espera en este sector: es el objetivo del encargo «${q.title}».`);
  }
}

/** Cobra un encargo cumplido: entrega la recompensa (las monedas, las piezas, las técnicas y las mejoras de la aldea). */
function claimQuest(ctx: Ctx, id: string): void {
  const s = ctx.state;
  const p = s.player;
  const w = s.world;
  const q = getQuest(id);
  if (!w || !q) return;
  w.quests = { ...questBook(w), [id]: { status: 'done', progress: questTarget(q) } };
  ctx.events.push({ type: 'QuestDone', questId: id });
  say(ctx, `Encargo cobrado: ${q.title}.`);
  for (const r of q.rewards) {
    switch (r.kind) {
      case 'coins':
        collect(ctx, 'moneda', r.amount, 'Cobras', true);
        break;
      case 'shards':
        collect(ctx, 'esquirla', r.amount, 'Cobras', true);
        break;
      case 'xp':
        gainXp(ctx, r.amount);
        break;
      case 'gear':
        collect(ctx, r.id, 1, 'Recibes', true);
        break;
      case 'item':
        if (isArcana(r.id) && !p.known.includes(r.id)) p.known.push(r.id);
        collect(ctx, r.id, r.count, 'Recibes', true);
        break;
      case 'technique': {
        const tid = r.id === 'next' ? nextLearnable(p) : r.id;
        if (tid && learnTechnique(ctx, tid)) break;
        collect(ctx, 'esquirla', 4, 'No te queda nada que aprender: cobras', true);
        break;
      }
      case 'stat':
        if (r.stat === 'maxHp') {
          p.maxHp += r.amount;
          p.hp += r.amount;
        } else if (r.stat === 'maxKiro') {
          p.maxKiro += r.amount;
          p.kiro += r.amount;
        } else p[r.stat] += r.amount;
        say(ctx, `+${r.amount} de ${{ maxHp: 'vida máxima', maxKiro: 'kiro máximo', power: 'poder', defense: 'defensa' }[r.stat]}.`);
        break;
      case 'perk': {
        const perks = (w.perks ??= []);
        if (!perks.includes(r.id)) perks.push(r.id);
        say(ctx, `Mejora de la aldea: ${getPerk(r.id)?.name}. ${getPerk(r.id)?.description}`);
        break;
      }
    }
  }
  refreshBoard(ctx);
}

/** Quita los ataques anunciados de un enemigo (cae o queda aturdido) y avisa a la presentación. */
function cancelTelegraphs(ctx: Ctx, ownerId: string): boolean {
  const had = ctx.state.telegraphs.some((t) => t.ownerId === ownerId);
  if (!had) return false;
  ctx.state.telegraphs = ctx.state.telegraphs.filter((t) => t.ownerId !== ownerId);
  ctx.events.push({ type: 'TelegraphCancelled', ownerId });
  return true;
}

/** Surtido del mercader: una poción de sanación y una de kiro, otra poción, un pergamino, una pieza de equipo y un manual (todo identificado, sin maldiciones). */
function makeStock(ctx: Ctx, depth = ctx.state.floor): Offer[] {
  const s = ctx.state;
  const p = s.player;
  const stock: Offer[] = [];
  const off = hasPerk(s.world, 'mercader_amigo') ? 0.8 : 1;
  const add = (itemId: string, price: number, count = 1): void => {
    stock.push({ id: `of-${stock.length}`, itemId, count, price: Math.max(1, Math.round(price * off)), sold: false });
  };
  add('pocion:sanacion', getArcana('pocion:sanacion')?.price ?? 14);
  add('pocion:kiro_mayor', getArcana('pocion:kiro_mayor')?.price ?? 12);
  const potion = rollArcana('potion', rand(ctx));
  add(potion, getArcana(potion)?.price ?? 12);
  const scroll = rollArcana('scroll', rand(ctx));
  add(scroll, getArcana(scroll)?.price ?? 14);
  // Equipo: de la tabla del cofre lacado según el sector; solo corriente o encantado.
  const gear = lootTableFor(depth, LACQUER_LOOT);
  const owned = (id: string): boolean => p.weapons.some((w) => baseGearId(w) === id) || p.armors.some((a) => baseGearId(a) === id) || baseGearId(p.equipment.armor ?? '') === id;
  const fresh = gear.filter((e) => !owned(e.id));
  const pick = (fresh.length > 0 ? fresh : gear)[Math.floor(rand(ctx) * (fresh.length > 0 ? fresh : gear).length)];
  const slot: GearSlot = getWeapon(pick.id) ? 'weapon' : 'armor';
  const enchanted = rand(ctx) < 0.4;
  const pool = modsFor(slot, 'enchant');
  const mod = enchanted ? pool[Math.floor(rand(ctx) * pool.length)].id : null;
  const bonus = (getWeapon(pick.id)?.bonus ?? getEquipment(pick.id)?.bonus ?? 1);
  add(makeGearId(pick.id, mod), (slot === 'weapon' ? SHOP_PRICES.weaponBase : SHOP_PRICES.armorBase) + bonus * SHOP_PRICES.perBonus + (mod ? SHOP_PRICES.enchantExtra : 0));
  // Un manual de técnica que aún no conozcas.
  const pool2 = teachableFor(p).filter((id) => !p.techniques.includes(id) && !p.grimoire.includes(id) && !(p.inventory[MANUAL_PREFIX + id] > 0));
  if (pool2.length > 0) add(MANUAL_PREFIX + pool2[Math.floor(rand(ctx) * pool2.length)], SHOP_PRICES.manual);
  const fm = fusionManualFor(p);
  if (fm) add(fm, SHOP_PRICES.fusion);
  return stock;
}

/** Tras caer un jefe aparece un mercader cerca de donde cayó (sin cerrar el camino a la salida). */
function placeMerchant(ctx: Ctx, near: Vec): void {
  const s = ctx.state;
  let exit: Vec | null = null;
  for (let y = 0; y < s.map.height && !exit; y++) for (let x = 0; x < s.map.width; x++) if (s.map.tiles[y * s.map.width + x] === 'exit') exit = { x, y };
  const open = freeCellsAround(s, near, 8).filter((c) => terrainAt(s.map, c) === 'floor' && !equals(c, s.player.pos) && !s.drops.some((d) => equals(d.pos, c)));
  // Nunca pegado a la escalera (el mercader estorbaba al bajar): solo si no queda otro hueco se acepta cerca de ella.
  const apart = exit ? open.filter((c) => chebyshev(c, exit as Vec) > 2) : open;
  const candidates = apart.length > 0 ? apart : open;
  for (const c of candidates) {
    if (exit) {
      const blocked = (q: Vec): boolean => equals(q, c) || !isWalkable(s.map, q) || chestAt(s, q) !== undefined || npcAt(s, q) !== undefined;
      if (!findPath(s.map, s.player.pos, exit, blocked) && chebyshev(s.player.pos, exit) > 1) continue;
    }
    const npc: Npc = { id: `npc-merchant-${s.floor}`, kind: MERCHANT_KIND, pos: c, used: false, stock: makeStock(ctx) };
    s.npcs.push(npc);
    ctx.events.push({ type: 'MerchantAppeared', npcId: npc.id, pos: c });
    say(ctx, 'Un mercader surge de entre las sombras con su fardo: «Los muertos no gastan. Los vivos, sí.»');
    return;
  }
}

function defeatBoss(ctx: Ctx, boss: Enemy): void {
  const s = ctx.state;
  const bdef = getEnemy(boss.kind)?.boss;
  s.stats.bossDefeated = true;
  s.bossesDefeated += 1;
  if (bdef && !s.player.relics.includes(bdef.relic)) s.player.relics.push(bdef.relic);
  // Todo lo que convocó se desvanece con su amo.
  const minions = s.enemies.filter((o) => getEnemy(o.kind)?.summoned);
  for (const e of minions) {
    cancelTelegraphs(ctx, e.id);
    ctx.events.push({ type: 'EnemyDefeated', enemyId: e.id });
    releaseStuck(s, e);
  }
  s.enemies = s.enemies.filter((o) => !getEnemy(o.kind)?.summoned);
  ctx.events.push({ type: 'BossDefeated', enemyId: boss.id });
  say(ctx, bdef?.defeatText ?? 'El jefe cae y la salida se abre.');
  if (bdef) dialogueOnce(ctx, bdef.dialogues.defeat);
  // Un Eco Primordial no deja mercader ni afinidad: queda aquietado y espera tu decisión.
  const eco = ecoOfBoss(boss.kind);
  if (eco) {
    placeEcoFate(ctx, boss.pos, eco);
    return;
  }
  // El Gran Eco cae: el camino del Tañido llega a su fin.
  if (boss.kind === GRAN_ECO_ID) {
    finishEnding(ctx, 'tanido');
    return;
  }
  placeMerchant(ctx, boss.pos);
  // Ōkane cae: la Campana Mayor aguarda una decisión (y no hay afinidad nueva que elegir: la historia tiene prioridad).
  if (boss.kind === FINAL_BOSS_ID && ctx.state.world) {
    placeBell(ctx, boss.pos);
    return;
  }
  offerAffinity(ctx);
}

// ----- El desenlace (Hito 8.5) -----

/** La Campana Mayor aparece cerca de donde cayó Ōkane (lejos de la salida) y espera una decisión. */
function placeBell(ctx: Ctx, near: Vec): void {
  const s = ctx.state;
  if (s.npcs.some((n) => n.kind === BELL_KIND)) return;
  const exit = s.map.tiles.indexOf('exit');
  const exitPos = exit >= 0 ? { x: exit % s.map.width, y: Math.floor(exit / s.map.width) } : null;
  const open = freeCellsAround(s, near, 8).filter((c) => terrainAt(s.map, c) === 'floor' && !equals(c, s.player.pos) && !s.drops.some((d) => equals(d.pos, c)) && npcAt(s, c) === undefined && !chestAt(s, c));
  const apart = exitPos ? open.filter((c) => chebyshev(c, exitPos) > 2) : open;
  const at = (apart.length > 0 ? apart : open)[0] ?? { ...near };
  s.npcs.push({ id: 'npc-campana-mayor', kind: BELL_KIND, pos: at, used: false });
  say(ctx, 'La Campana Mayor desciende hasta el suelo del campanario y espera tu decisión (acércate y habla con ella).');
}

/** Los Ecos liberados te acompañan en el combate final: uno cura, tres o más te protegen. */
function finaleAid(ctx: Ctx): void {
  const p = ctx.state.player;
  const freed = Object.values(p.ecos ?? {}).filter((f) => f.fate === 'freed').length;
  if (freed === 0) return;
  applyStatus(p, 'regeneracion', 80);
  if (freed >= 3) applyStatus(p, 'protegido', 80);
  say(ctx, `Los ${freed} Ecos que liberaste responden desde lejos: ${freed >= 3 ? 'te curan y te protegen' : 'te curan'} durante el combate final.`);
}

/** Elegir el destino de la campana: los cuatro primeros cierran la historia; el Tañido despierta al Gran Eco. */
function chooseEnding(ctx: Ctx, npc: Npc, id: EndingId): void {
  const s = ctx.state;
  if (id !== 'tanido') {
    s.npcs = s.npcs.filter((n) => n.id !== npc.id);
    finishEnding(ctx, id);
    return;
  }
  const def = getEnemy(GRAN_ECO_ID);
  if (!def) return;
  s.npcs = s.npcs.filter((n) => n.id !== npc.id);
  const held = Object.values(s.player.ecos ?? {}).filter((f) => f.fate !== 'freed').length;
  const hp = Math.round(def.maxHp * (1 + GRAN_ECO_HP_PER_ECO * held));
  const free = freeCellsAround(s, npc.pos, 4).filter((c) => terrainAt(s.map, c) === 'floor' && !equals(c, s.player.pos) && !enemyAt(s, c));
  const at = free[0] ?? { ...npc.pos };
  const big: Enemy = { ...createEnemy(def, 'enemy-gran-eco', at, s.floor), maxHp: hp, hp };
  s.enemies.push(big);
  s.floorEnemies += 1;
  alertEnemy(ctx, big);
  ctx.events.push({ type: 'EnemySummoned', enemyId: big.id, pos: { ...at } });
  say(ctx, `Tañes la campana. ${held > 0 ? `Los ${held} Ecos que seguían sellados se arrancan de donde dormían` : 'Los Ecos que aún esperaban en sus cámaras'} y se funden bajo el campanario: ¡el Gran Eco despierta!`);
  finaleAid(ctx);
}

/** Cierra la historia con ese desenlace: se anota, se avisa a la presentación y se abre la salida. */
function finishEnding(ctx: Ctx, id: EndingId): void {
  const w = ctx.state.world;
  if (!w) return;
  w.ending = id;
  w.endings = [...new Set([...(w.endings ?? []), id])];
  ctx.events.push({ type: 'EndingReached', ending: id });
  say(ctx, 'La historia de la Noche de las Mil Campanas ha tenido su final. La salida del Campanario está abierta.');
}

// ----- Ecos Primordiales (Hito 8.4) -----

/** Opciones de la decisión de un Eco ahora mismo: sellarlo en ti si te queda hueco, en cada compañero que ya tengas, o liberarlo. */
function ecoOffer(s: GameState): string[] {
  const out: string[] = [];
  if (ecosCarriedBy(s.player.ecos, 'self').length < ECO_CAPACITY) out.push('sello_yo');
  for (const h of s.world?.heroes ?? []) if (h !== s.player.hero) out.push(ecoMateOption(h));
  out.push(ecoFreeOption);
  return out;
}

/** El Eco vencido queda aquietado cerca de donde cayó. */
function placeEcoFate(ctx: Ctx, near: Vec, eco: EcoDef): void {
  const s = ctx.state;
  const open = freeCellsAround(s, near, 8).filter((c) => terrainAt(s.map, c) === 'floor' && !equals(c, s.player.pos) && !s.drops.some((d) => equals(d.pos, c)) && npcAt(s, c) === undefined);
  const exit = s.map.tiles.indexOf('exit');
  const exitPos = exit >= 0 ? { x: exit % s.map.width, y: Math.floor(exit / s.map.width) } : null;
  const apart = exitPos ? open.filter((c) => chebyshev(c, exitPos) > 2) : open;
  const at = (apart.length > 0 ? apart : open)[0] ?? { ...near };
  const npc: Npc = { id: `npc-eco-${eco.id}`, kind: ecoFateKind(eco.id), pos: at, used: false, offer: ecoOffer(s) };
  s.npcs.push(npc);
  say(ctx, `${eco.name} queda aquietado. Su Eco espera tu decisión (acércate y habla con él).`);
}

/** Aplica un paquete de estadísticas al protagonista (vida y kiro máximos suben también el actual). */
function givePackage(p: Player, pk: EcoPackage): void {
  p.maxHp += pk.maxHp ?? 0;
  p.hp += pk.maxHp ?? 0;
  p.maxKiro += pk.maxKiro ?? 0;
  p.kiro += pk.maxKiro ?? 0;
  p.power += pk.power ?? 0;
  p.defense += pk.defense ?? 0;
}

/** Decides qué hacer con el Eco: sellarlo en ti, en un compañero o liberarlo. */
function sealEco(ctx: Ctx, npc: Npc, fate: 'self' | 'free' | HeroId): void {
  const s = ctx.state;
  const p = s.player;
  const eco = ecoOfFateKind(npc.kind);
  if (!eco) return;
  p.ecos ??= {};
  if (fate === 'self') {
    p.ecos[eco.id] = { fate: 'self' };
    givePackage(p, eco.gift);
    ctx.events.push({ type: 'Dialogue', id: `eco_${eco.id}_yo` });
    say(ctx, `${eco.name} se sella en ti: ${describePackage(eco.gift)}.`);
    learnTechnique(ctx, eco.technique);
  } else if (fate === 'free') {
    p.ecos[eco.id] = { fate: 'freed' };
    givePackage(p, eco.freed);
    ctx.events.push({ type: 'Dialogue', id: `eco_${eco.id}_libre` });
    say(ctx, `${eco.name} se marcha libre y te deja un regalo: ${describePackage(eco.freed)}.`);
  } else {
    p.ecos[eco.id] = { fate: 'mate', hero: fate };
    ctx.events.push({ type: 'Dialogue', id: `eco_${eco.id}_compa` });
    say(ctx, `${eco.name} se sella en ${heroFor(fate).name}: cuando te acompañe tendrá ${describePackage(eco.mate)}.`);
    refreshMate(s);
  }
  // Se marcha el brillo del Eco: el PNJ aquietado desaparece de la cámara.
  s.npcs = s.npcs.filter((n) => n.id !== npc.id);
}

/** Recompensa del primer jefe: elegir entre dos afinidades al azar (de las que aún no dominas). */
function offerAffinity(ctx: Ctx): void {
  const s = ctx.state;
  const p = s.player;
  if (p.affinity2 || s.affinityOffer) return;
  const pool = AFFINITIES.filter((a) => a !== p.affinity);
  const options: typeof pool = [];
  while (options.length < 2 && pool.length > 0) options.push(pool.splice(Math.floor(rand(ctx) * pool.length), 1)[0]);
  s.affinityOffer = options;
  ctx.events.push({ type: 'AffinityOffered', options });
  say(ctx, 'El jefe caído deja tras de sí un eco de poder: puedes aprender una afinidad nueva.');
}

/** Aprende la afinidad elegida: su técnica más básica y, desde ahí, el resto con cada nivel. También reconoces su poción y pergamino. */
function learnAffinity(ctx: Ctx, affinity: Affinity): void {
  const s = ctx.state;
  const p = s.player;
  p.affinity2 = affinity;
  p.tier2 = 1;
  s.affinityOffer = null;
  for (const k of STARTING_KNOWN[affinity]) if (!p.known.includes(k)) p.known.push(k);
  ctx.events.push({ type: 'AffinityLearned', affinity });
  say(ctx, `Aprendes la afinidad ${AFFINITY_NAMES[affinity]}.`);
  for (const id of techniquesFor(affinity, 1)) learnTechnique(ctx, id);
  // El mercader del jefe ya estaba abierto cuando aún no se conocía la pareja: ahora puede ofrecer su fusión.
  const fm = fusionManualFor(p);
  const merchant = s.npcs.find((n) => n.kind === MERCHANT_KIND && n.stock);
  if (fm && merchant?.stock && !merchant.stock.some((o) => o.itemId === fm)) {
    merchant.stock.push({ id: `of-${merchant.stock.length}`, itemId: fm, count: 1, price: SHOP_PRICES.fusion, sold: false });
  }
}

function reapDead(ctx: Ctx): void {
  const alive: Enemy[] = [];
  const fallen: Enemy[] = [];
  for (const e of ctx.state.enemies) (e.hp > 0 ? alive : fallen).push(e);
  ctx.state.enemies = alive;
  for (const e of fallen) {
    ctx.events.push({ type: 'EnemyDefeated', enemyId: e.id });
    say(ctx, `${enemyName(e)} cae derrotado.`);
    ctx.state.stats.kills += 1;
    cancelTelegraphs(ctx, e.id);
    registerKill(ctx, e);
    releaseStuck(ctx.state, e);
    dropEnemyLoot(ctx, e);
    if (isRivalKind(e.kind)) winDuel(ctx, e);
    if (isBoss(e)) defeatBoss(ctx, e);
    // Cae la última tablilla: el escudo del jefe se rompe.
    for (const boss of ctx.state.enemies) {
      const sh = getEnemy(boss.kind)?.boss?.shield;
      if (sh && sh.enemy === e.kind && !shieldUp(ctx.state, boss)) {
        ctx.events.push({ type: 'ShieldBroken', enemyId: boss.id });
        say(ctx, sh.brokenText);
      }
    }
  }
}

/** Las armas arrojadizas clavadas en un enemigo caen al suelo donde muere. */
function releaseStuck(s: GameState, e: Enemy): void {
  for (const [id, n] of Object.entries(e.stuck ?? {})) placeDrop(s, e.pos, id, n);
  for (const [id, n] of Object.entries(e.stuckMate ?? {})) placeDrop(s, e.pos, id, n, 'companion');
  e.stuck = {};
  e.stuckMate = {};
}

const hashId = (id: string): number => [...id].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);

/** El eco cae: libera el equipo con el que murió quien fue (purificado) y la cripta deja de recordarlo. */
function releaseEcho(ctx: Ctx, e: Enemy): void {
  const s = ctx.state;
  const rec = s.echo;
  if (!rec) return;
  const clean = (id: string | null, slot: GearSlot): string | null => {
    if (!id) return null;
    const base = baseGearId(id);
    const known = slot === 'weapon' ? getWeapon(base) : getEquipment(base);
    return known ? purified(id) : null;
  };
  const weapon = clean(rec.weapon, 'weapon');
  const armor = clean(rec.armor, 'armor');
  if (weapon) placeDrop(s, e.pos, weapon, 1);
  if (armor) placeDrop(s, e.pos, armor, 1);
  placeDrop(s, e.pos, 'esquirla', BALANCE.echoLoot.shards);
  placeDrop(s, e.pos, 'moneda', BALANCE.echoLoot.coins);
  s.echo = null;
  ctx.events.push({ type: 'EchoDefeated' });
  dialogueOnce(ctx, 'eco_derrota');
  say(ctx, 'El eco se deshace en humo y deja caer lo que llevaba: tu propia sombra descansa por fin.');
}

/** Monedas que suelta un enemigo al caer (determinista: no consume el generador de la partida). El jefe da un botín fijo. */
function dropEnemyLoot(ctx: Ctx, e: Enemy): void {
  const s = ctx.state;
  const def = getEnemy(e.kind);
  if (!def || def.noLoot) return;
  if (isEchoKind(e.kind) && s.echo) {
    releaseEcho(ctx, e);
    return;
  }
  const zone = s.world?.zone ? getZone(s.world.zone) : undefined;
  // Las cámaras de los Ecos sueltan los materiales de la zona de la que cuelgan; el resto, los del sector.
  const tier = tierOfFloor(zone?.optional && zone.requires ? (getZone(zone.requires)?.first ?? s.floor) : s.floor);
  if (isBoss(e)) {
    placeDrop(s, e.pos, 'moneda', BALANCE.bossLoot.coins);
    placeDrop(s, e.pos, 'esquirla', BALANCE.bossLoot.shards);
    if (s.world) {
      if (zone?.optional) placeDrop(s, e.pos, commonMaterialOf(Math.min(9, tier + 1)), BALANCE.materials.ecoCommons);
      else {
        placeDrop(s, e.pos, coreMaterialOf(tier), 1);
        placeDrop(s, e.pos, commonMaterialOf(tier), BALANCE.materials.bossCommons);
      }
    }
    return;
  }
  const rng = new Rng(mixSeed((s.seed + Math.imul(s.turn, 0x9e3779b1)) >>> 0, s.floor, hashId(e.id)));
  const c = BALANCE.enemyCoins;
  if (rng.chance(c.chance)) placeDrop(s, e.pos, 'moneda', rng.int(c.min, c.max) + (s.floor - 1) * c.perFloor);
  // Material común del tramo (solo con mundo: en el modo lineal no hay forja de recetas) y nunca de lo que invoca un jefe.
  if (s.world && !def.summoned && rng.chance(BALANCE.materials.chance)) placeDrop(s, e.pos, commonMaterialOf(tier), 1);
  // Ingredientes de alquimia: los enemigos con afinidad dejan sobre todo su mota (las de rayo chispean, las de fuego humean...).
  if (s.world && !def.summoned && rng.chance(BALANCE.ingredients.chance)) placeDrop(s, e.pos, rollIngredient(rng.next(), e.affinity ?? def.affinity), 1);
}

/** Tirada ponderada en una tabla de botín: sin repetir armas ya tenidas ni vestimenta peor que la puesta (si no queda nada, vale todo). */
function rollFrom(ctx: Ctx, table: readonly LootEntry[]): LootEntry {
  const p = ctx.state.player;
  // Los ingredientes solo caen con mundo (en el modo lineal no hay botica).
  const floorTable = lootTableFor(ctx.state.floor, table).filter((e) => e.id !== RANDOM_INGREDIENT || ctx.state.world);
  const useful = floorTable.filter((e) => {
    if (e.kind === 'weapon') return !p.weapons.includes(e.id);
    if (e.kind === 'equipment') return !p.armors.some((a) => a.split('~')[0] === e.id) && p.equipment.armor?.split('~')[0] !== e.id;
    return true;
  });
  const pool = useful.length > 0 ? useful : floorTable;
  const total = pool.reduce((sum, e) => sum + e.weight, 0);
  const r = nextRandom(ctx.state.rngState);
  ctx.state.rngState = r.state;
  let roll = r.value * total;
  for (const entry of pool) {
    if (roll < entry.weight) return entry;
    roll -= entry.weight;
  }
  return pool[pool.length - 1];
}

/** Empuja a un enemigo `steps` casillas alejándolo del jugador; si choca, recibe daño de impacto. */
function pushEnemy(ctx: Ctx, enemy: Enemy, steps: number): void {
  const s = ctx.state;
  const dir = pushDir(s.player.pos, enemy.pos);
  for (let i = 0; i < steps; i++) {
    const next = { x: enemy.pos.x + dir.x, y: enemy.pos.y + dir.y };
    if (inBounds(s.map, next) && terrainAt(s.map, next) === 'chasm' && !enemyAt(s, next) && !equals(next, s.player.pos)) {
      // Empujado al vacío: cae al sector de abajo y no vuelve (su botín se pierde con él).
      const from = enemy.pos;
      enemy.pos = next;
      enemy.hp = 0;
      enemy.stuck = {};
      ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: next });
      say(ctx, `${enemyName(enemy)} cae por el precipicio.`);
      return;
    }
    if (!cellFree(s, next)) {
      damageEnemy(ctx, enemy, BALANCE.slamDamage, 'impacto');
      say(ctx, `${enemyName(enemy)} se estrella (${BALANCE.slamDamage} de daño).`);
      return;
    }
    const from = enemy.pos;
    enemy.pos = next;
    ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: next });
  }
}

function castTechnique(ctx: Ctx, def: TechniqueDef, target: Vec): void {
  const s = ctx.state;
  const p = s.player;
  p.kiro -= def.kiroCost;
  s.stats.techniquesUsed += 1;
  ctx.events.push({ type: 'KiroSpent', amount: def.kiroCost });
  const cells = techniqueCells(s, def, target);
  ctx.events.push({ type: 'TechniqueCast', techniqueId: def.id, target, cells });
  say(ctx, `Usas ${def.name} (-${def.kiroCost} kiro).`);

  if (def.selfStatus) {
    applyStatus(p, def.selfStatus.status, def.selfStatus.turns);
    ctx.events.push({ type: 'StatusApplied', targetId: 'player', status: def.selfStatus.status, turns: def.selfStatus.turns });
  }
  if (def.heal) {
    const gained = Math.min(boostHeal(p, def.heal), p.maxHp - p.hp);
    p.hp += gained;
    ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'hp' });
    say(ctx, `Recuperas ${gained} de vida.`);
  }
  if (def.selfDamage) {
    const paid = Math.max(0, Math.min(def.selfDamage, p.hp - 1));
    p.hp -= paid;
    s.stats.damageTaken += paid;
    ctx.events.push({ type: 'DamageApplied', targetId: 'player', amount: paid, source: def.id });
  }
  if (def.restoreKiro) {
    const gained = Math.min(def.restoreKiro, p.maxKiro - p.kiro);
    p.kiro += gained;
    ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'kiro' });
    say(ctx, `Recuperas ${gained} de kiro.`);
  }
  if (def.summon) summonAllies(ctx, def.summon.kind, def.summon.count, def.summon.turns, def.target.kind === 'place' ? target : undefined);
  if (def.target.kind === 'blink') {
    const from = p.pos;
    p.pos = target;
    ctx.events.push({ type: 'PlayerMoved', from, to: target });
    if (def.leaveDecoy) placeDecoy(ctx, from, def.leaveDecoy.turns);
  }
  if (def.target.kind === 'dash') {
    const plan = dashPlan(s, def.target.length, target);
    if (plan.dest) {
      const from = p.pos;
      p.pos = plan.dest;
      ctx.events.push({ type: 'PlayerMoved', from, to: plan.dest });
    }
  }
  if (def.target.kind === 'barrier') {
    for (const c of cells) s.barriers.push({ pos: c, turns: def.barrierTurns ?? 6 });
    ctx.events.push({ type: 'BarrierRaised', cells });
  }

  // Bonificación de nivel a las técnicas ofensivas: +1 cada dos niveles (nivel 1 = 0).
  const levelBonus = Math.floor((p.level - 1) / 2) + (hasPassive(p, 'brasa_callada') ? 2 : 0);
  for (const enemy of [...s.enemies]) {
    if (!cells.some((c) => equals(c, enemy.pos))) continue;
    if (def.damage) {
      const factor = affinityFactor(def.fusion ?? [def.affinity], enemy.affinity);
      const dmg = boosted(scaleDamage(calcDamage(def.damage.power, levelBonus, def.damage.ignoreDefense ? 0 : defenseOf(enemy)), factor), passiveMult(p, enemy, 'tech'));
      damageEnemy(ctx, enemy, dmg, def.id, factor);
      say(ctx, `${enemyName(enemy)} recibe ${dmg} de daño.${factorNote(factor, 'enemy')}`);
    }
    if (def.inflict && enemy.hp > 0) {
      if (isBoss(enemy) && BOSS_IMMUNE.includes(def.inflict.status)) {
        say(ctx, `${enemyName(enemy)} es inmune a ${STATUS_NAMES[def.inflict.status].toLowerCase()}.`);
      } else {
        const turns = def.inflict.turns + statusBonusTurns(p, def.inflict.status);
        applyStatus(enemy, def.inflict.status, turns);
        ctx.events.push({ type: 'StatusApplied', targetId: enemy.id, status: def.inflict.status, turns });
      }
    }
    if (def.push && enemy.hp > 0 && !isBoss(enemy)) pushEnemy(ctx, enemy, def.push);
    if (def.pull && enemy.hp > 0 && !isBoss(enemy)) pullEnemy(ctx, enemy, def.pull);
  }
  reactTerrain(ctx, def, cells, target);
}

/** Arrastra a un enemigo `steps` casillas hacia el jugador (se detiene ante obstáculos y ante el propio jugador). */
function pullEnemy(ctx: Ctx, enemy: Enemy, steps: number): void {
  const s = ctx.state;
  for (let i = 0; i < steps; i++) {
    const dir = pushDir(enemy.pos, s.player.pos);
    const next = { x: enemy.pos.x + dir.x, y: enemy.pos.y + dir.y };
    if (!cellFree(s, next) || !stepOk(s.map, enemy.pos, next)) return;
    const from = enemy.pos;
    enemy.pos = next;
    ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: next });
  }
}

/** Número en [0,1) del generador de la partida. */
function rand(ctx: Ctx): number {
  const r = nextRandom(ctx.state.rngState);
  ctx.state.rngState = r.state;
  return r.value;
}

/** Sortea el modificador de una pieza nueva: maldita, encantada o corriente (null). */
function rollGearMod(ctx: Ctx, baseId: string): string | null {
  const slot: GearSlot = getWeapon(baseId) ? 'weapon' : 'armor';
  const roll = rand(ctx);
  const kind = roll < BALANCE.gear.curseChance ? 'curse' : roll < BALANCE.gear.curseChance + BALANCE.gear.enchantChance ? 'enchant' : null;
  if (!kind) return null;
  const pool = modsFor(slot, kind);
  return pool[Math.floor(rand(ctx) * pool.length)].id;
}

function markIdentified(p: Player, id: string): void {
  if (!p.identified.includes(id)) p.identified.push(id);
}

/** Al equipar por primera vez una pieza se descubre qué escondía. */
function identifyGear(ctx: Ctx, id: string): void {
  const p = ctx.state.player;
  if (p.identified.includes(id)) return;
  p.identified.push(id);
  ctx.events.push({ type: 'GearIdentified', itemId: id });
  const mod = getMod(id);
  if (!mod) say(ctx, `${itemName(id, ctx.state)}: no tiene nada de particular, es una pieza corriente.`);
  else say(ctx, mod.kind === 'curse' ? `¡Está maldita! ${itemName(id, ctx.state)}: ${mod.description}` : `Está encantada: ${itemName(id, ctx.state)}. ${mod.description}`);
}

/**
 * Ponerse una pieza sin identificar: las malditas se revelan al instante (y ya no se las puede quitar sin purificarlas);
 * las demás tardan BALANCE.identifyTurns rondas puestas en revelar su secreto, menos lo que acorte usarlas (`useWear`).
 */
function wearGear(ctx: Ctx, id: string): void {
  const p = ctx.state.player;
  if (p.identified.includes(id)) return;
  if (isCursedGear(id)) {
    identifyGear(ctx, id);
    return;
  }
  say(ctx, `Aún no sabes qué esconde: lo notarás tras unas ${BALANCE.identifyTurns} rondas con ella puesta (usarla acorta la espera).`);
}

/** Una joya sin identificar se reconoce al fin: se sabe qué es, qué hace y si estaba maldita. */
function identifyTrinket(ctx: Ctx, id: string): void {
  const p = ctx.state.player;
  if (p.identified.includes(id)) return;
  markIdentified(p, id);
  delete p.wear[id];
  ctx.events.push({ type: 'GearIdentified', itemId: id });
  say(ctx, `Lo reconoces: ${trinketTrueName(id)}. ${trinketDescription(id)}`);
  if (isCursedTrinket(id)) say(ctx, '¡Está maldito! No podrás quitártelo hasta purificarlo (Sello de Purificación o forja).');
}

/** Revela una pieza concreta, sea equipo o joya. */
function revealPiece(ctx: Ctx, id: string): void {
  if (getTrinket(id)) identifyTrinket(ctx, id);
  else identifyGear(ctx, id);
}

/** Suma rondas de «desgaste» a una pieza sin identificar (al llegar a BALANCE.identifyTurns se revela). */
function addWear(ctx: Ctx, id: string | null | undefined, amount: number): void {
  const p = ctx.state.player;
  if (!id || p.identified.includes(id)) return;
  p.wear[id] = (p.wear[id] ?? 0) + amount;
  if (p.wear[id] >= BALANCE.identifyTurns) {
    delete p.wear[id];
    revealPiece(ctx, id);
  }
}

/** Cada ronda que acaba, las piezas y joyas puestas sin identificar se acercan a revelarse. */
function tickWear(ctx: Ctx): void {
  const eq = ctx.state.player.equipment;
  for (const id of [eq.weapon, eq.armor, eq.ring, eq.pendant]) addWear(ctx, id, 1);
}

/** ¿Lleva algo (armas, vestimentas, joyas) sin identificar? */
function hasUnidentified(p: Player): boolean {
  return [...p.weapons, ...p.armors, ...p.trinkets].some((id) => !p.identified.includes(id));
}

/** Objetos que el Pergamino de Revelación puede identificar: equipo y joyas sin identificar, y pociones/pergaminos desconocidos de la mochila. */
export function identifyCandidates(p: Player): string[] {
  const gear = [...p.weapons, ...p.armors, ...p.trinkets].filter((id, i, all) => all.indexOf(id) === i && !p.identified.includes(id));
  const arcana = Object.keys(p.inventory).filter((id) => isArcana(id) && (p.inventory[id] ?? 0) > 0 && !p.known.includes(id));
  return [...gear, ...arcana];
}

/** Identifica el objeto elegido (equipo, joya, poción o pergamino). */
function revealChoice(ctx: Ctx, id: string): void {
  const p = ctx.state.player;
  if (isArcana(id)) {
    if (!p.known.includes(id)) p.known.push(id);
    ctx.events.push({ type: 'ArcanaIdentified', itemId: id });
    say(ctx, `Reconoces ${itemName(id, ctx.state)}.`);
    return;
  }
  delete p.wear[id];
  revealPiece(ctx, id);
}

/** Revela de golpe todo lo que llevas sin identificar. */
function identifyEverything(ctx: Ctx): void {
  const p = ctx.state.player;
  for (const id of [...p.weapons, ...p.armors, ...p.trinkets]) {
    if (p.identified.includes(id)) continue;
    delete p.wear[id];
    revealPiece(ctx, id);
  }
}

/** Rompe la maldición de una pieza concreta; traslada su sitio, su mejora de forja y su identificación. Devuelve el id nuevo. */
/** Ajusta vida y kiro máximos cuando cambian las joyas puestas (al ganar máximo se gana también ese tanto; al perderlo, se recorta). */
function shiftMax(p: Player, before: TrinketEffects, after: TrinketEffects): void {
  const dHp = (after.maxHp ?? 0) - (before.maxHp ?? 0);
  const dKiro = (after.maxKiro ?? 0) - (before.maxKiro ?? 0);
  p.maxHp += dHp;
  p.hp = Math.max(1, dHp > 0 ? p.hp + dHp : Math.min(p.hp, p.maxHp));
  p.maxKiro += dKiro;
  p.kiro = Math.max(0, dKiro > 0 ? p.kiro + dKiro : Math.min(p.kiro, p.maxKiro));
}

function purifyTrinket(ctx: Ctx, id: string): string {
  const p = ctx.state.player;
  const clean = purifiedTrinket(id);
  if (clean === id) return id;
  const before = wornEffects(p.equipment);
  const i = p.trinkets.indexOf(id);
  if (i >= 0) p.trinkets[i] = clean;
  for (const slot of ['ring', 'pendant'] as const) if (p.equipment[slot] === id) p.equipment[slot] = clean;
  shiftMax(p, before, wornEffects(p.equipment));
  markIdentified(p, clean);
  ctx.events.push({ type: 'GearPurified', itemId: clean });
  return clean;
}

function purifyGear(ctx: Ctx, id: string): string {
  if (isTrinket(id)) return purifyTrinket(ctx, id);
  const p = ctx.state.player;
  const clean = purified(id);
  if (clean === id) return id;
  const swap = (list: string[]) => {
    const i = list.indexOf(id);
    if (i < 0) return;
    if (list.includes(clean)) list.splice(i, 1);
    else list[i] = clean;
  };
  swap(p.weapons);
  swap(p.armors);
  if (p.equipment.weapon === id) p.equipment.weapon = clean;
  if (p.equipment.armor === id) p.equipment.armor = clean;
  if (p.weaponLevels[id] !== undefined) {
    p.weaponLevels[clean] = Math.max(p.weaponLevels[clean] ?? 0, p.weaponLevels[id]);
    delete p.weaponLevels[id];
  }
  markIdentified(p, clean);
  ctx.events.push({ type: 'GearPurified', itemId: clean });
  return clean;
}

/** Lo que puede hacer un golpe con efecto (un arma encantada, una legendaria o una arrojadiza especial). */
type HitFx = Pick<ModDef, 'affinity' | 'onHitStatus' | 'onHitStatus2' | 'chain' | 'push' | 'echo'>;

/**
 * Aplica los efectos de un golpe sobre `enemy`. `dmg` es el daño normal del golpe (de él salen la descarga que salta y el eco).
 * La forja (+3 % por nivel) y la resonancia (tu afinidad es la del efecto: ×1,5 de probabilidad, +1 ronda y +20 % de salto) lo potencian.
 * Devuelve `true` si el golpe se pliega y debe repetirse una vez.
 */
function runHitFx(ctx: Ctx, fx: HitFx, enemy: Enemy, dmg: number, level: number): boolean {
  const p = ctx.state.player;
  const resonant = Boolean(fx.affinity) && (p.affinity === fx.affinity || p.affinity2 === fx.affinity);
  const chance = (base: number): number => Math.min(0.95, (base + 0.03 * level) * (resonant ? 1.5 : 1));
  for (const st of [fx.onHitStatus, fx.onHitStatus2]) {
    if (!st || enemy.hp <= 0) continue;
    if (isBoss(enemy) && BOSS_IMMUNE.includes(st.status)) continue;
    if (rand(ctx) < chance(st.chance)) {
      const turns = st.turns + (resonant ? 1 : 0);
      applyStatus(enemy, st.status, turns);
      ctx.events.push({ type: 'StatusApplied', targetId: enemy.id, status: st.status, turns });
    }
  }
  if (fx.chain && dmg > 0) {
    // La descarga salta al enemigo vivo más cercano (a 2 casillas o menos del golpeado).
    const near = ctx.state.enemies
      .filter((e) => e.id !== enemy.id && e.hp > 0 && chebyshev(e.pos, enemy.pos) <= 2)
      .sort((a, b) => chebyshev(a.pos, enemy.pos) - chebyshev(b.pos, enemy.pos))[0];
    if (near) {
      const arc = Math.max(1, Math.round(dmg * (fx.chain + (resonant ? 0.2 : 0))));
      say(ctx, `La descarga salta a ${enemyName(near)} (${arc} de daño).`);
      damageEnemy(ctx, near, arc, 'descarga');
    }
  }
  if (fx.push && enemy.hp > 0 && !isBoss(enemy) && rand(ctx) < chance(fx.push.chance)) pushEnemy(ctx, enemy, fx.push.cells);
  return Boolean(fx.echo) && enemy.hp > 0 && rand(ctx) < chance(fx.echo as number);
}

/** Efectos del arma (el propio, el del encantamiento o la maldición) tras un golpe cuerpo a cuerpo. `dmg` = daño normal de ese golpe. */
function applyWeaponMod(ctx: Ctx, enemy: Enemy, dmg = 0, factor = 1): void {
  const p = ctx.state.player;
  addWear(ctx, p.equipment.weapon, BALANCE.identifyUse.weapon);
  addWear(ctx, p.equipment.ring, BALANCE.identifyUse.trinket);
  addWear(ctx, p.equipment.pendant, BALANCE.identifyUse.trinket);
  const found = weaponFx(p.equipment.weapon);
  if (!found) return;
  const mod = found.mod;
  const again = runHitFx(ctx, mod, enemy, dmg, weaponLevel(p, p.equipment.weapon));
  if (again) {
    say(ctx, 'El golpe se pliega en el aire y cae una segunda vez.');
    damageEnemy(ctx, enemy, dmg, 'pliegue', factor);
  }
  if (mod.onHitHeal && p.hp < p.maxHp) {
    const gain = Math.min(mod.onHitHeal, p.maxHp - p.hp);
    p.hp += gain;
    ctx.events.push({ type: 'HealApplied', amount: gain, resource: 'hp' });
  }
  if (mod.onHitKiro) {
    const before = p.kiro;
    p.kiro = Math.max(0, Math.min(p.maxKiro, p.kiro + mod.onHitKiro));
    if (p.kiro !== before) ctx.events.push({ type: 'HealApplied', amount: p.kiro - before, resource: 'kiro' });
  }
  if (mod.onHitSelfDamage && p.hp > 1) {
    p.hp -= mod.onHitSelfDamage;
    ctx.state.stats.damageTaken += mod.onHitSelfDamage;
    ctx.events.push({ type: 'DamageApplied', targetId: 'player', amount: mod.onHitSelfDamage, source: 'sello_de_sangre' });
  }
}

function openChest(ctx: Ctx, chest: Chest): void {
  const p = ctx.state.player;
  const floor = ctx.state.floor;
  chest.opened = true;
  ctx.state.stats.chestsOpened += 1;
  if (chest.locked) {
    p.keys = p.keys.filter((k) => k !== 'llave_laca');
    say(ctx, 'La llave de laca gira y el cofre cede.');
  }
  const entry = rollFrom(ctx, chest.locked ? LACQUER_LOOT : CHEST_LOOT);
  ctx.events.push({ type: 'ChestOpened', chestId: chest.id, itemId: entry.id });
  const amount = entry.kind === 'coins' ? coinAmount(entry.amount ?? 4, floor) : (entry.amount ?? 1);
  collect(ctx, entry.id, amount, 'Abres el cofre y encuentras:');
  // Un cofre siempre trae algo de dinero, y el lacado además esquirlas.
  collect(ctx, 'moneda', coinAmount(chest.locked ? 6 : 3, floor), 'Dentro hay además');
  if (chest.locked) collect(ctx, 'esquirla', 2, 'Dentro hay además');
}

function placeDrop(s: GameState, pos: Vec, itemId: string, count = 1, owner?: 'companion'): void {
  if (terrainAt(s.map, pos) === 'chasm') return; // lo que cae al vacío se pierde
  const existing = s.drops.find((d) => d.itemId === itemId && equals(d.pos, pos) && d.owner === owner);
  if (existing) existing.count += count;
  else s.drops.push(owner ? { pos: { ...pos }, itemId, count, owner } : { pos: { ...pos }, itemId, count });
}

/**
 * Pasa un objeto al jugador: monedas y esquirlas se suman a su cartera, las llaves a su llavero, las armas a su colección,
 * la vestimenta se equipa si mejora la actual y lo demás va a la mochila. Lo repetido o peor se desmonta en esquirlas.
 */
function collect(ctx: Ctx, rawId: string, count: number, verb: string, fixed = false): void {
  const p = ctx.state.player;
  let itemId = rawId;
  // Los ids «al azar» se resuelven al recoger (tirada determinista con el generador de la partida).
  if (rawId === RANDOM_TRINKET) {
    const rolled = rollTrinket(rand(ctx), p.trinkets, undefined, ctx.state.floor);
    if (!rolled) {
      p.shards += 2;
      say(ctx, `${verb} una joya, pero ya tienes todas las que existen: la desmontas (+2 esquirlas).`);
      return;
    }
    itemId = rolled;
  } else if (rawId === RANDOM_POTION) itemId = rollArcana('potion', rand(ctx));
  else if (rawId === RANDOM_SCROLL) itemId = rollArcana('scroll', rand(ctx));
  else if (rawId === RANDOM_INGREDIENT) itemId = rollIngredient(rand(ctx));
  else if (!fixed && !rawId.includes('~') && (getWeapon(rawId) || getEquipment(rawId))) itemId = makeGearId(rawId, rollGearMod(ctx, rawId));
  ctx.events.push({ type: 'ItemPickedUp', itemId, count });
  if (itemId === 'moneda') {
    const bonus = wornEffects(p.equipment).coinBonus ?? 0;
    if (bonus > 0) count = Math.round(count * (1 + bonus));
    p.coins += count;
    ctx.state.stats.coinsFound += count;
    say(ctx, `${verb} ${count} ${CURRENCY.moneda.name.toLowerCase()}.`);
    return;
  }
  if (itemId === 'esquirla') {
    p.shards += count;
    say(ctx, `${verb} ${count} ${count === 1 ? 'esquirla' : 'esquirlas'} de campana.`);
    return;
  }
  if (isKey(itemId)) {
    if (!p.keys.includes(itemId)) p.keys.push(itemId);
    say(ctx, `${verb} ${KEYS[itemId].name}.`);
    return;
  }
  if (itemId === MANUAL_ITEM) {
    // El manual sin abrir se convierte en el de una técnica que aún no conoces.
    const pool = teachableFor(p).filter((id) => !p.techniques.includes(id) && !p.grimoire.includes(id) && !(p.inventory[MANUAL_PREFIX + id] > 0));
    if (pool.length === 0) {
      p.shards += 3;
      say(ctx, `${verb} un manual, pero ya dominas todo lo que enseña: lo desmontas (+3 esquirlas).`);
      return;
    }
    const id = pool[Math.floor(rand(ctx) * pool.length)];
    p.inventory[MANUAL_PREFIX + id] = 1;
    say(ctx, `${verb} un manual: «${getTechnique(id)?.name ?? id}». Léelo desde el menú (Tab → Objetos) para aprenderla.`);
    return;
  }
  if (itemId === MANUAL_FUSION) {
    const fm = fusionManualFor(p);
    if (!fm) {
      p.shards += 3;
      say(ctx, `${verb} un manual de fusión, pero no te sirve (ya la dominas o aún te falta la segunda afinidad): lo desmontas (+3 esquirlas).`);
      return;
    }
    p.inventory[fm] = 1;
    say(ctx, `${verb} un manual de fusión: «${getTechnique(fm.slice(MANUAL_PREFIX.length))?.name}». Estúdialo desde el menú (Tab → Objetos) para aprenderla.`);
    return;
  }
  if (getTrinket(itemId)) {
    if (!p.trinkets.includes(itemId)) {
      p.trinkets.push(itemId);
      if (fixed) markIdentified(p, itemId);
      say(ctx, `${verb} ${itemName(itemId, ctx.state)}. Póntelo desde el menú (Tab) para saber qué esconde.`);
    } else {
      p.shards += 1;
      say(ctx, `${verb} ${trinketTrueName(itemId)}, pero ya la tienes: la desmontas (+1 esquirla).`);
    }
    return;
  }
  const weapon = getWeapon(itemId);
  if (weapon) {
    if (!p.weapons.includes(itemId)) {
      p.weapons.push(itemId);
      if (fixed) markIdentified(p, itemId);
      say(ctx, `${verb} ${itemName(itemId, ctx.state)}. Equípala desde el menú (Tab) para saber qué esconde.`);
    } else {
      p.shards += 2;
      say(ctx, `${verb} ${weapon.name}, pero ya la tienes: la desmontas (+2 esquirlas).`);
    }
    return;
  }
  const armor = getEquipment(itemId);
  if (armor) {
    if (!p.armors.includes(itemId) && p.equipment.armor !== itemId) {
      p.armors.push(itemId);
      if (fixed) markIdentified(p, itemId);
      say(ctx, `${verb} ${itemName(itemId, ctx.state)}. Póntela desde el menú (Tab) para saber qué esconde.`);
    } else {
      p.shards += 1;
      say(ctx, `${verb} ${armor.name}, pero ya la tienes: la desmontas (+1 esquirla).`);
    }
    return;
  }
  const fit = roomFor(p, itemId, count);
  if (fit > 0) {
    p.inventory[itemId] = (p.inventory[itemId] ?? 0) + fit;
    say(ctx, `${verb} ${fit > 1 ? `${fit}× ` : ''}${itemName(itemId, ctx.state)}.`);
  }
  if (fit < count) {
    // No cabe: lo que sobra se queda en el suelo, a tus pies.
    const rest = count - fit;
    const here = ctx.state.drops.find((d) => d.itemId === itemId && equals(d.pos, p.pos) && !d.owner);
    if (here) here.count += rest;
    else ctx.state.drops.push({ pos: { ...p.pos }, itemId, count: rest, ...(fixed ? { known: true as const } : {}), left: true });
    say(ctx, `Tu mochila está llena: ${rest > 1 ? `${rest}× ` : ''}${itemName(itemId, ctx.state)} se queda en el suelo (libera sitio, o compra una bolsa en la aldea, y vuelve a pisar la casilla).`);
  }
}

/** Recoge lo que haya en el suelo bajo el jugador. */
function pickUp(ctx: Ctx, arrived = true): void {
  const s = ctx.state;
  for (const sc of s.scrolls.filter((c) => equals(c.pos, s.player.pos))) {
    if (!s.player.notes.includes(sc.noteId)) s.player.notes.push(sc.noteId);
    ctx.events.push({ type: 'NoteFound', noteId: sc.noteId });
    say(ctx, `Encuentras un pergamino: «${getNote(sc.noteId)?.title ?? sc.noteId}» (Tab → Notas).`);
  }
  s.scrolls = s.scrolls.filter((c) => !equals(c.pos, s.player.pos));
  // Lo que no te cupo solo se vuelve a intentar al llegar de nuevo a la casilla (así no se repite el aviso cada ronda).
  const take = (d: Drop): boolean => equals(d.pos, s.player.pos) && (arrived || !d.left);
  const here = s.drops.filter(take);
  if (here.length === 0) return;
  s.drops = s.drops.filter((d) => !take(d));
  for (const d of here) {
    // Lo que lanzó tu compañero vuelve a su carcaj (si ya no lo lleva, a ti).
    if (d.owner === 'companion' && s.companion) {
      s.companion.quiver[d.itemId] = (s.companion.quiver[d.itemId] ?? 0) + d.count;
      ctx.events.push({ type: 'ItemPickedUp', itemId: d.itemId, count: d.count });
      say(ctx, `Recoges ${d.count > 1 ? `${d.count} × ` : ''}${getThrowable(d.itemId)?.name ?? d.itemId} y se lo devuelves a ${heroFor(s.companion.hero).name}.`);
      continue;
    }
    if (d.known && isArcana(d.itemId) && !s.player.known.includes(d.itemId)) s.player.known.push(d.itemId);
    collect(ctx, d.itemId, d.count, 'Recoges', d.known);
  }
}


// ---------- Terreno dinámico: precipicios, fuego, agua, rayo, muros ----------

const isLevitating = (p: Player): boolean => p.statuses.some((st) => st.id === 'levitando');

/** Sitio donde caes: una casilla de suelo del sector de abajo, lejos (≥6) de cualquier enemigo. */
function landingSpot(ctx: Ctx, level: GeneratedLevel): Vec {
  const pool: Vec[] = [];
  for (let y = 0; y < level.map.height; y++) {
    for (let x = 0; x < level.map.width; x++) {
      const c = { x, y };
      if (level.map.tiles[y * level.map.width + x] !== 'floor') continue;
      if (level.enemies.some((e) => manhattan(e.pos, c) < 6)) continue;
      if (level.chests.some((ch) => equals(ch.pos, c)) || level.npcs.some((n) => equals(n.pos, c))) continue;
      pool.push(c);
    }
  }
  if (pool.length === 0) return level.playerStart;
  return pool[Math.floor(rand(ctx) * pool.length)];
}

/** Caes por un precipicio al sector de abajo: te cuesta la mitad de tu vida máxima (nunca la última) y aterrizas en un sitio al azar. */
function fallDown(ctx: Ctx): void {
  const s = ctx.state;
  const p = s.player;
  if (s.floor >= s.maxFloor) return;
  const damage = Math.max(0, Math.min(Math.ceil(p.maxHp * BALANCE.fallDamageFraction), p.hp - 1));
  p.hp -= damage;
  s.stats.damageTaken += damage;
  ctx.events.push({ type: 'DamageApplied', targetId: 'player', amount: damage, source: 'caida' });
  ctx.events.push({ type: 'PlayerFell', damage });
  say(ctx, `¡Caes por el precipicio! El golpe te cuesta ${damage} de vida.`);
  descend(ctx, true);
  ctx.fell = true;
}

/** Prende una casilla: el terreno que arde se consume (queda suelo) y deja llamas; el suelo desnudo arde un instante; el agua apaga. */
function igniteCell(ctx: Ctx, pos: Vec): void {
  const s = ctx.state;
  if (!inBounds(s.map, pos)) return;
  const fuel = FLAMMABLE.has(terrainAt(s.map, pos)); // un zarzal es sólido y aun así arde
  if (!fuel && (!isWalkable(s.map, pos) || terrainAt(s.map, pos) === 'chasm')) return;
  if (hazardAt(s, pos, 'water')) {
    removeHazard(s, pos, 'water');
    return;
  }
  if (fuel) {
    s.map.tiles[idx(s.map, pos)] = 'floor';
    ctx.events.push({ type: 'TerrainChanged', cells: [{ ...pos }], to: 'floor' });
    addHazard(s, pos, 'fire', BALANCE.hazard.fireOnFuel);
  } else {
    addHazard(s, pos, 'fire', BALANCE.hazard.fireOnFloor);
  }
  ctx.events.push({ type: 'HazardsChanged' });
}

/** Prende toda una zona (poción lanzada). */
function igniteArea(ctx: Ctx, cells: Vec[]): void {
  for (const c of cells) igniteCell(ctx, c);
}

/** Moja una zona: los charcos duran un rato, apagan el fuego y conducen el rayo. */
function soakArea(ctx: Ctx, cells: Vec[]): void {
  let any = false;
  for (const c of cells) {
    if (terrainAt(ctx.state.map, c) === 'chasm') continue;
    addHazard(ctx.state, c, 'water', BALANCE.hazard.water);
    any = true;
  }
  if (any) ctx.events.push({ type: 'HazardsChanged' });
}

/** Una descarga sobre un charco recorre TODO el charco conectado: hiere (y aturde) a quien esté dentro, tú incluido si no levitas. */
function electrifyWater(ctx: Ctx, cells: readonly Vec[]): void {
  const s = ctx.state;
  const body = new Map<number, Vec>();
  for (const c of cells) for (const w of connectedWater(s, c)) body.set(idx(s.map, w), w);
  if (body.size === 0) return;
  const wet = [...body.values()];
  for (const w of wet) {
    removeHazard(s, w, 'shock');
    s.hazards.push({ pos: { ...w }, kind: 'shock', turns: 2 }); // dura una ronda de más: así la presentación llega a ver el fogonazo
  }
  ctx.events.push({ type: 'HazardsChanged' });
  say(ctx, '¡La descarga corre por el agua!');
  for (const e of s.enemies) {
    if (e.hp <= 0 || !wet.some((w) => equals(w, e.pos))) continue;
    damageEnemy(ctx, e, BALANCE.shock.enemy, 'descarga');
    say(ctx, `${enemyName(e)} se convulsiona en el agua (${BALANCE.shock.enemy} de daño).`);
    if (e.hp > 0 && !isBoss(e)) {
      applyStatus(e, 'aturdido', BALANCE.shock.stunTurns);
      ctx.events.push({ type: 'StatusApplied', targetId: e.id, status: 'aturdido', turns: BALANCE.shock.stunTurns });
    }
  }
  if (wet.some((w) => equals(w, s.player.pos)) && !isLevitating(s.player)) {
    damagePlayer(ctx, BALANCE.shock.player, 'descarga');
    say(ctx, `La corriente también te alcanza (${BALANCE.shock.player} de daño): ¡no pelees con rayos metido en el agua!`);
  }
}

/** Derriba los muros agrietados pegados a la zona. Devuelve cuántos cayeron. */
function shatterWalls(ctx: Ctx, cells: readonly Vec[]): number {
  const s = ctx.state;
  const walls = crackedNear(s, cells);
  if (walls.length === 0) return 0;
  for (const w of walls) s.map.tiles[idx(s.map, w)] = 'floor';
  ctx.events.push({ type: 'TerrainChanged', cells: walls, to: 'floor' });
  say(ctx, walls.length === 1 ? 'Un muro agrietado se derrumba en una nube de polvo.' : `${walls.length} muros agrietados se derrumban en una nube de polvo.`);
  return walls.length;
}

/** Efectos de una técnica sobre el terreno según su afinidad (el fuego prende lo que arde, el agua moja, el rayo recorre el agua...). */
function reactTerrain(ctx: Ctx, def: TechniqueDef, cells: readonly Vec[], target?: Vec): void {
  const s = ctx.state;
  const away = cells.filter((c) => !equals(c, s.player.pos));
  const families: readonly Affinity[] = def.fusion ?? (def.affinity ? [def.affinity] : []);
  if (def.breaksWalls) shatterWalls(ctx, [...cells, s.player.pos, ...(target ? [target] : [])]);
  if (families.includes('marea') && def.damage) soakArea(ctx, away);
  if (families.includes('ascua')) {
    for (const c of away) if (FLAMMABLE.has(terrainAt(s.map, c)) || hazardAt(s, c, 'fire')) igniteCell(ctx, c);
  }
  if (families.includes('vendaval')) {
    // El viento aviva las llamas: el fuego de la zona salta a las casillas de al lado.
    const burning = cells.filter((c) => hazardAt(s, c, 'fire'));
    for (const c of burning) for (const d of DIRS) igniteCell(ctx, { x: c.x + d.x, y: c.y + d.y });
  }
  if (families.includes('rayo')) electrifyWater(ctx, cells);
}

/** Fin de ronda: quien esté en las llamas arde, el fuego salta al terreno que arde y todo peligro se acorta. */
function tickHazards(ctx: Ctx): void {
  const s = ctx.state;
  if (s.hazards.length === 0) return;
  const current = [...s.hazards];
  for (const h of current) {
    if (h.kind !== 'fire') continue;
    const e = enemyAt(s, h.pos);
    if (e && e.hp > 0) {
      applyStatus(e, 'quemadura', BALANCE.hazard.burnTurns);
      ctx.events.push({ type: 'StatusApplied', targetId: e.id, status: 'quemadura', turns: BALANCE.hazard.burnTurns });
      alertEnemy(ctx, e);
    }
    if (equals(s.player.pos, h.pos) && !isLevitating(s.player)) {
      if (!s.player.statuses.some((st) => st.id === 'quemadura')) say(ctx, '¡Las llamas te prenden!');
      applyStatus(s.player, 'quemadura', BALANCE.hazard.burnTurns);
      ctx.events.push({ type: 'StatusApplied', targetId: 'player', status: 'quemadura', turns: BALANCE.hazard.burnTurns });
    }
    for (const d of DIRS) {
      const n = { x: h.pos.x + d.x, y: h.pos.y + d.y };
      if (inBounds(s.map, n) && FLAMMABLE.has(terrainAt(s.map, n)) && !hazardAt(s, n, 'water')) igniteCell(ctx, n);
    }
  }
  for (const h of current) if (h.turns < PERMANENT_HAZARD) h.turns -= 1;
  const before = s.hazards.length;
  s.hazards = s.hazards.filter((h) => h.turns > 0);
  if (s.hazards.length !== before) ctx.events.push({ type: 'HazardsChanged' });
}

/** Descubre paredes secretas cerca: siempre a ≤2, a 3 con probabilidad; devuelve cuántas. (Tiradas por hash: no gastan el generador.) */
function searchAround(ctx: Ctx): number {
  const s = ctx.state;
  const p = s.player;
  let found = 0;
  for (let y = p.pos.y - BALANCE.search.far; y <= p.pos.y + BALANCE.search.far; y++) {
    for (let x = p.pos.x - BALANCE.search.far; x <= p.pos.x + BALANCE.search.far; x++) {
      const c = { x, y };
      if (!inBounds(s.map, c) || terrainAt(s.map, c) !== 'secret') continue;
      const d = chebyshev(p.pos, c);
      const sure = d <= BALANCE.search.sure;
      if (!sure && hashRoll(s.seed, s.turn, idx(s.map, c), s.floor) >= BALANCE.search.farChance) continue;
      revealSecret(ctx, c);
      found += 1;
    }
  }
  return found;
}

function revealSecret(ctx: Ctx, c: Vec): void {
  const s = ctx.state;
  s.map.tiles[idx(s.map, c)] = 'door';
  ctx.events.push({ type: 'SecretFound', pos: { ...c } });
  ctx.events.push({ type: 'TerrainChanged', cells: [{ ...c }], to: 'door' });
  say(ctx, '¡Una puerta oculta! Había una cámara secreta tras la pared.');
}

/** A ≤3 casillas de una pared secreta, el instinto te avisa una vez (la puerta solo se descubre con Buscar). */
function passiveDiscovery(ctx: Ctx): void {
  const s = ctx.state;
  const p = s.player;
  for (let y = p.pos.y - BALANCE.search.hintRange; y <= p.pos.y + BALANCE.search.hintRange; y++) {
    for (let x = p.pos.x - BALANCE.search.hintRange; x <= p.pos.x + BALANCE.search.hintRange; x++) {
      const c = { x, y };
      if (!inBounds(s.map, c) || terrainAt(s.map, c) !== 'secret') continue;
      const i = idx(s.map, c);
      // La puerta nunca se descubre sola: solo con Buscar. Caminar cerca solo despierta el presentimiento (una vez).
      if (!s.hintedSecrets.includes(i)) {
        s.hintedSecrets.push(i);
        say(ctx, 'Algo no encaja en estas paredes... (usa Buscar)');
      }
    }
  }
}

/** Semilla de los sectores de la zona actual: la primera vez es la de la partida; cada repetición de una zona completada es otra. */
function levelSeed(s: GameState): number {
  const inc = s.world?.zone ? (s.world.incursions[s.world.zone] ?? 0) : 0;
  return inc > 0 ? mixSeed(s.seed, inc, 0x51ed) : s.seed;
}

/** Coloca un sector recién generado (o la aldea) como el sector actual. */
function loadLevel(ctx: Ctx, level: GeneratedLevel, floor: number, pos: Vec): void {
  const s = ctx.state;
  s.floor = floor;
  s.map = level.map;
  s.player.pos = pos;
  s.hazards = level.hazards.map((h) => ({ ...h, pos: { ...h.pos } }));
  s.challenge = level.challenge;
  s.hintedSecrets = [];
  s.enemies = level.enemies;
  const mate = s.allies.find((a) => a.companion);
  if (mate && s.companion) s.companion.hp = mate.hp;
  s.allies = [];
  s.chests = level.chests;
  s.barriers = [];
  s.drops = level.drops;
  s.telegraphs = [];
  s.npcs = level.npcs;
  s.scrolls = level.scrolls;
  s.explored = new Array<boolean>(level.map.width * level.map.height).fill(false);
  s.floorEnemies = level.enemies.length;
  s.floorKilled = 0;
  s.floorCleared = false;
  carryCompanion(ctx);
  if (s.player.keys.length > 0) {
    s.player.keys = [];
    say(ctx, 'Las llaves que no usaste se deshacen en polvo al cruzar.');
  }
  ctx.events.push({ type: 'FloorChanged', floor });
}

function descend(ctx: Ctx, fall = false): void {
  const s = ctx.state;
  const next = s.floor + 1;
  const w = s.world;
  const zone = w?.zone ? getZone(w.zone) : undefined;
  // Repetir una zona ya completada: sin jefe, sin compañero ni eco, sin los objetos garantizados de la primera vez.
  const revisit = !!(w && zone && w.cleared.includes(zone.id));
  const bossFloor = w ? !!zone && next === zone.last && !revisit : isBossFloor(next) || next >= s.maxFloor;
  // El prisionero del sector 2 es de la afinidad que cubre tu debilidad (solo en el modo lineal: con mundo, el compañero se elige en la aldea).
  const companion = !w && !revisit && next === BALANCE.companion.floor && !s.companion ? companionAffinityFor(s.player.affinity) : undefined;
  const echo = !revisit && s.echo && next === echoFloorOf(s.seed) ? s.echo : undefined;
  // Los shinobi que esperan en este sector (también al repetir una zona: así no se pierde ninguno).
  const waiting = w && !bossFloor ? recruitsOnFloor(next, w.heroes, s.player.hero) : [];
  const recruits = waiting.length > 0 ? waiting : undefined;
  // Con mundo, el jefe tiene un piso propio (una arena) y las «fases» de los objetos garantizados son las zonas.
  const level = generateLevel({ seed: levelSeed(s), floor: next, boss: bossFloor, companion, echo, recruits, revisit, arena: w ? bossFloor : false, bossId: zone?.bossId, bossFloors: w ? ZONE_BOSS_FLOORS : undefined, wallExit: w ? hasWallExit(zone) : false });
  loadLevel(ctx, level, next, fall && !bossFloor ? landingSpot(ctx, level) : level.playerStart);
  say(ctx, fall ? `Aterrizas en el sector ${s.floor}.` : `Desciendes al sector ${s.floor}.`);
  placeQuestTargets(ctx);
  if (bossFloor && zone?.final) finaleAid(ctx);
  if (!w && s.bossesDefeated > 0 && isBossFloor(s.floor - 1)) say(ctx, `El aire cambia: has entrado en ${zoneName(s.bossesDefeated)}.`);
  for (const h of [...floorHints(s), ...terrainHints(s)]) say(ctx, h);
}

// ---------- Mundo: aldea, zonas y checkpoint (Hito 7) ----------

/** Estado inicial del mundo: abierta solo la primera zona. */
export function initialWorld(): WorldState {
  return { zone: null, unlocked: ['umbral'], cleared: [], incursions: {}, defeats: 0, heroes: [], chest: emptyChest(), quests: {}, perks: [] };
}

/** La posada ofrece a quien ya conoces (y rumores del resto) y, si toca, aparece en la plaza el shinobi que se contrata. Solo en la aldea. */
function refreshInn(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world;
  if (!w || s.floor !== 0) return;
  const inn = s.npcs.find((n) => n.kind === VILLAGE_NPCS.posada);
  if (inn) {
    // Los que ya conoces, ir sin nadie y, para los que aún no, un rumor de dónde se les ha visto.
    const rumors = HERO_IDS.filter((a) => a !== s.player.hero && !w.heroes.includes(a)).map(rumorOptionId);
    inn.offer = [...companionCandidates(w.heroes, s.player.hero).map(companionOptionId), COMPANION_NONE, ...rumors];
  }
  // Un shinobi que se contrata en la plaza aparece cuando se completa la zona que lo abre (y se marcha al unirse).
  {
    const waiting = recruitsInVillage(w.cleared, w.heroes, s.player.hero);
    s.npcs = s.npcs.filter((n) => !isRecruitKind(n.kind) || waiting.includes(recruitHeroOf(n.kind) as HeroId));
    for (const a of waiting) {
      if (!s.npcs.some((n) => n.kind === recruitKind(a))) s.npcs.push({ id: `npc-recluta-${a}`, kind: recruitKind(a), pos: { ...VISITOR_SPOT }, used: false });
    }
  }
}

/** Deja la aldea al día: el cartel ofrece las zonas abiertas y el mercader repone su género según lo lejos que hayas llegado. */
function refreshVillage(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world;
  if (!w) return;
  const cartel = s.npcs.find((n) => n.kind === VILLAGE_NPCS.cartel);
  // Una cámara de Eco ya resuelta desaparece del cartel.
  if (cartel) cartel.offer = w.unlocked.filter((id) => !(getZone(id)?.optional && w.cleared.includes(id))).map(travelOptionId);
  refreshInn(ctx);
  refreshBoard(ctx);
  const merchant = s.npcs.find((n) => n.kind === MERCHANT_KIND);
  if (merchant) merchant.stock = makeStock(ctx, Math.max(1, ...w.unlocked.map((id) => (getZone(id)?.optional ? 1 : (getZone(id)?.first ?? 1)))));
}

/** Prepara la aldea de una partida nueva con mundo (cartel y mercader). */
export function initVillage(state: GameState): void {
  refreshVillage({ state, events: [] });
}

/** Pone el juego en la aldea (la primera vez, al volver de una zona o al despertar tras caer). */
function returnToVillage(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world as WorldState;
  const level = villageLevel();
  w.zone = null;
  s.maxFloor = 0;
  loadLevel(ctx, level, 0, level.playerStart);
  s.explored.fill(true);
  refreshVillage(ctx);
  ctx.events.push({ type: 'CheckpointSaved' });
  say(ctx, `Llegas a la ${VILLAGE_NAME}. La partida queda guardada.`);
  if (hasPerk(w, 'ofrenda_del_pueblo') && (s.player.inventory['pocion:sanacion'] ?? 0) < 3) {
    collect(ctx, 'pocion:sanacion', 1, 'El pueblo te deja', true);
    if (!s.player.known.includes('pocion:sanacion')) s.player.known.push('pocion:sanacion');
  }
}

/** Viaja desde el cartel a una zona: empiezas en su primer sector. */
function enterZone(ctx: Ctx, zoneId: string): void {
  const s = ctx.state;
  const w = s.world as WorldState;
  const z = getZone(zoneId);
  if (!z) return;
  if (w.cleared.includes(z.id)) w.incursions[z.id] = (w.incursions[z.id] ?? 0) + 1;
  w.zone = z.id;
  s.maxFloor = z.last;
  s.floor = z.first - 1;
  ctx.events.push({ type: 'ZoneEntered', zone: z.id });
  say(ctx, `Partes hacia ${z.name}.`);
  descend(ctx);
  dialogueOnce(ctx, `zona_${z.id}_intro`);
}

/** Cruzas la salida del sector del jefe: la zona queda completada, se abren las siguientes y vuelves a la aldea. */
function completeZone(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world as WorldState;
  const z = w.zone ? getZone(w.zone) : undefined;
  // Una cámara de Eco no se da por completada hasta decidir su destino: si te marchas, el Eco despertará de nuevo cuando vuelvas.
  if (z?.eco && !s.player.ecos?.[z.eco]) {
    say(ctx, `Te marchas sin decidir qué hacer con el Eco de ${z.bossName.split(',')[0]}: despertará de nuevo cuando vuelvas.`);
    returnToVillage(ctx);
    return;
  }
  // Ōkane ha caído pero aún no has decidido qué hacer con la Campana Mayor: la historia no acaba hasta entonces.
  if (z?.final && !w.ending && !w.cleared.includes(z.id)) {
    say(ctx, 'La Campana Mayor aguarda tu decisión. No puedes marcharte sin responderle.');
    return;
  }
  if (z && !w.cleared.includes(z.id)) {
    w.cleared.push(z.id);
    const opened = zonesUnlockedBy(z.id).filter((n) => !w.unlocked.includes(n.id));
    for (const n of opened) w.unlocked.push(n.id);
    ctx.events.push({ type: 'ZoneCleared', zone: z.id, unlocked: opened.map((n) => n.id) });
    say(ctx, `Has completado ${z.name}.`);
    if (opened.length > 0) say(ctx, `Se abre en el cartel del mundo: ${opened.map((n) => n.name).join(', ')}.`);
    else if (!z.optional) dialogueOnce(ctx, z.final ? 'fin_campana' : 'fin_primera_parte');
  }
  returnToVillage(ctx);
}

/** Caer en una zona no acaba la partida: despiertas en la aldea con la mitad de las monedas menos y sin llaves. */
function wakeInVillage(ctx: Ctx): void {
  const s = ctx.state;
  const w = s.world as WorldState;
  const p = s.player;
  const where = w.zone ? getZone(w.zone)?.name : undefined;
  ctx.events = ctx.events.filter((e) => e.type !== 'PlayerDefeated');
  ctx.events.push({ type: 'PlayerFell' });
  s.status = 'playing';
  w.defeats += 1;
  const lost = Math.floor(p.coins / 2);
  p.coins -= lost;
  p.keys = [];
  p.hp = p.maxHp;
  p.kiro = p.maxKiro;
  p.statuses = [];
  say(ctx, `Caes${where ? ` en ${where}` : ''} y todo se apaga... Despiertas en la aldea${lost > 0 ? `; has perdido ${lost} monedas` : ''}.`);
  returnToVillage(ctx);
  ctx.events.push({ type: 'Dialogue', id: 'despertar_aldea' });
}

const ownsGear = (p: Player, base: string): boolean => p.weapons.some((w) => baseGearId(w) === base) || p.armors.some((a) => baseGearId(a) === base) || baseGearId(p.equipment.armor ?? '') === base || baseGearId(p.equipment.weapon ?? '') === base;

function resolvePlayerAction(ctx: Ctx, cmd: Command): void {
  const s = ctx.state;
  const p = s.player;
  // Con la orden «solo si atacas», el compañero actúa en las rondas en que tú atacas (cuerpo a cuerpo, lanzando o con técnicas de daño).
  if (cmd.type === 'BasicAttack' || cmd.type === 'Throw') ctx.strike = cmd.target;
  else if (cmd.type === 'UseTechnique' && getTechnique(cmd.techniqueId)?.damage) ctx.strike = cmd.target;
  switch (cmd.type) {
    case 'CompanionOrder':
    case 'CompanionGive':
    case 'CompanionTake':
    case 'ChestPut':
    case 'ChestTake':
      resolveCompanionCommand(ctx, cmd);
      return;
    case 'Move': {
      const from = p.pos;
      p.pos = { x: from.x + cmd.dx, y: from.y + cmd.dy };
      const friend = allyAt(s, p.pos);
      if (friend) {
        // Cambias de sitio con tu aliado en vez de bloquearle el paso.
        friend.pos = { ...from };
        ctx.events.push({ type: 'AllyMoved', allyId: friend.id, from: p.pos, to: from });
      }
      ctx.events.push({ type: 'PlayerMoved', from, to: p.pos });
      if (terrainAt(s.map, p.pos) === 'chasm' && !isLevitating(p)) fallDown(ctx);
      return;
    }
    case 'Search': {
      const gained = Math.min(BALANCE.waitKiro, p.maxKiro - p.kiro);
      p.kiro += gained;
      ctx.events.push({ type: 'PlayerWaited', kiroRecovered: gained });
      const found = searchAround(ctx);
      ctx.events.push({ type: 'PlayerSearched', found });
      if (found === 0) say(ctx, 'Tanteas las paredes cercanas: no encuentras nada.');
      return;
    }
    case 'Wait': {
      const gained = Math.min(BALANCE.waitKiro, p.maxKiro - p.kiro);
      p.kiro += gained;
      ctx.events.push({ type: 'PlayerWaited', kiroRecovered: gained });
      say(ctx, gained > 0 ? `Respiras hondo y recuperas ${gained} de kiro.` : 'Esperas.');
      return;
    }
    case 'BasicAttack': {
      const plan = attackPlan(s, cmd.target);
      ctx.events.push({ type: 'PlayerAttacked', weaponId: plan.weapon.id, cells: plan.cells, targets: plan.hits.map((e) => e.pos) });
      for (const enemy of plan.hits) {
        const factor = affinityFactor([weaponFx(p.equipment.weapon)?.mod.affinity], enemy.affinity);
        const mult = passiveMult(p, enemy, 'basic');
        const normal = boosted(scaleDamage(calcDamage(effectivePower(p), 0, defenseOf(enemy)), factor), mult);
        let dmg = normal;
        if (caughtOffGuard(enemy)) {
          dmg *= hasPassive(p, 'relampago_blanco') ? BALANCE.sneakMultiplier + 1 : BALANCE.sneakMultiplier;
          ctx.state.stats.sneakAttacks += 1;
          ctx.events.push({ type: 'SneakAttack', enemyId: enemy.id });
          say(ctx, `¡Golpe furtivo a ${enemyName(enemy)}! (${dmg} de daño).${factorNote(factor, 'enemy')}`);
        } else {
          say(ctx, `Golpeas a ${enemyName(enemy)} (${dmg} de daño).${factorNote(factor, 'enemy')}`);
        }
        damageEnemy(ctx, enemy, dmg, 'ataque_basico', factor);
        applyWeaponMod(ctx, enemy, normal, factor);
        // Sed de Marea (Kaien): cada golpe cuerpo a cuerpo te cura 1 de vida y te devuelve 1 de kiro.
        if (hasPassive(p, 'sed_de_marea') && chebyshev(p.pos, enemy.pos) <= 1) {
          if (p.hp < p.maxHp) {
            p.hp += 1;
            ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
          }
          if (p.kiro < p.maxKiro) {
            p.kiro += 1;
            ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'kiro' });
          }
        }
        // Hojas gemelas: un segundo golpe (no es furtivo: el primero ya alertó al enemigo).
        if (plan.weapon.kind === 'twin' && enemy.hp > 0) {
          const second = boosted(scaleDamage(calcDamage(effectivePower(p), 0, defenseOf(enemy)), factor), mult);
          say(ctx, `Y otra vez (${second} de daño).`);
          damageEnemy(ctx, enemy, second, 'ataque_basico', factor);
          applyWeaponMod(ctx, enemy, second, factor);
        }
        // Martillo: empuja una casilla al enemigo (los jefes no se mueven).
        if (plan.weapon.kind === 'hammer' && enemy.hp > 0 && !isBoss(enemy)) pushEnemy(ctx, enemy, 1);
      }
      return;
    }
    case 'Throw': {
      if (isPotion(cmd.itemId)) {
        throwPotion(ctx, cmd.itemId, cmd.target);
        return;
      }
      const def = getThrowable(cmd.itemId) as NonNullable<ReturnType<typeof getThrowable>>;
      const left = (p.inventory[def.id] ?? 0) - 1;
      if (left > 0) p.inventory[def.id] = left;
      else delete p.inventory[def.id];
      const { landing, victim } = throwPath(s, cmd.target);
      ctx.events.push({ type: 'ItemThrown', itemId: def.id, from: p.pos, to: landing, hit: Boolean(victim) });
      if (victim) {
        const bonus = Math.floor((p.level - 1) / 2);
        let dmg = boosted(calcDamage(def.damage, bonus, def.ignoreDefense ? 0 : defenseOf(victim)), passiveMult(p, victim, 'basic'));
        if (caughtOffGuard(victim)) {
          dmg *= hasPassive(p, 'relampago_blanco') ? BALANCE.sneakMultiplier + 1 : BALANCE.sneakMultiplier;
          ctx.state.stats.sneakAttacks += 1;
          ctx.events.push({ type: 'SneakAttack', enemyId: victim.id });
          say(ctx, `¡Lanzamiento furtivo! ${def.name} hiere a ${enemyName(victim)} (${dmg} de daño).`);
        } else {
          say(ctx, `${def.name} hiere a ${enemyName(victim)} (${dmg} de daño).`);
        }
        damageEnemy(ctx, victim, dmg, def.id);
        if (def.fx) runHitFx(ctx, def.fx, victim, calcDamage(def.damage, bonus, def.ignoreDefense ? 0 : defenseOf(victim)), 0);
      } else {
        say(ctx, `Lanzas ${def.name}.`);
      }
      if (def.warp) warpNextTo(ctx, landing, victim);
      const roll = nextRandom(s.rngState);
      s.rngState = roll.state;
      if (roll.value < def.breakChance) {
        say(ctx, `${def.name} se pierde.`);
      } else if (victim && victim.hp > 0) {
        // Clavada en el enemigo: la recuperarás cuando caiga.
        victim.stuck[def.id] = (victim.stuck[def.id] ?? 0) + 1;
        ctx.events.push({ type: 'ItemStuck', enemyId: victim.id, itemId: def.id });
        say(ctx, `${def.name} queda clavada en ${enemyName(victim)}.`);
      } else {
        placeDrop(s, landing, def.id);
      }
      return;
    }
    case 'EquipWeapon': {
      ctx.events.push({ type: 'WeaponEquipped', weaponId: cmd.weaponId });
      if (cmd.weaponId === FISTS_ID) {
        p.equipment.weapon = null;
        say(ctx, 'Guardas el arma: peleas a puños.');
        return;
      }
      p.equipment.weapon = cmd.weaponId;
      say(ctx, `Equipas: ${itemName(cmd.weaponId, s)}.`);
      wearGear(ctx, cmd.weaponId);
      return;
    }
    case 'EquipTrinket': {
      const slot = trinketSlotOf(cmd.trinketId) as 'ring' | 'pendant';
      const before = wornEffects(p.equipment);
      p.equipment[slot] = cmd.trinketId;
      shiftMax(p, before, wornEffects(p.equipment));
      ctx.events.push({ type: 'EquipmentEquipped', slot, itemId: cmd.trinketId });
      say(ctx, `Te pones: ${itemName(cmd.trinketId, s)}.`);
      if (!p.identified.includes(cmd.trinketId)) {
        // Una joya maldita se delata al ponértela; las demás tardan en reconocerse, como el resto del equipo.
        if (isCursedTrinket(cmd.trinketId)) identifyTrinket(ctx, cmd.trinketId);
        else say(ctx, `Aún no sabes qué esconde: lo notarás tras unas ${BALANCE.identifyTurns} rondas con ella puesta (usarla acorta la espera).`);
      }
      return;
    }
    case 'UnequipTrinket': {
      const before = wornEffects(p.equipment);
      const was = p.equipment[cmd.slot];
      p.equipment[cmd.slot] = null;
      shiftMax(p, before, wornEffects(p.equipment));
      ctx.events.push({ type: 'EquipmentEquipped', slot: cmd.slot, itemId: '' });
      say(ctx, `Te quitas: ${was ? itemName(was, s) : 'la joya'}.`);
      return;
    }
    case 'EquipArmor': {
      p.equipment.armor = cmd.armorId;
      ctx.events.push({ type: 'EquipmentEquipped', slot: 'armor', itemId: cmd.armorId });
      say(ctx, `Te pones: ${itemName(cmd.armorId, s)}.`);
      wearGear(ctx, cmd.armorId);
      return;
    }
    case 'Buy': {
      const npc = s.npcs.find((n) => n.id === cmd.npcId) as Npc;
      const offer = (npc.stock as Offer[]).find((o) => o.id === cmd.offerId) as Offer;
      p.coins -= offer.price;
      offer.sold = true;
      ctx.events.push({ type: 'ItemBought', itemId: offer.itemId, price: offer.price });
      collect(ctx, offer.itemId, offer.count, 'Compras', true);
      if (isArcana(offer.itemId) && !p.known.includes(offer.itemId)) p.known.push(offer.itemId);
      return;
    }
    case 'Sell': {
      const gear = isGear(cmd.itemId);
      const n = gear ? 1 : Math.max(1, Math.min(cmd.count ?? 1, p.inventory[cmd.itemId] ?? 0));
      const gold = sellValueOf(cmd.itemId) * n;
      const name = itemName(cmd.itemId, s);
      if (gear) takeFrom(s, 'player', cmd.itemId, 1);
      else dec(p.inventory, cmd.itemId, n);
      p.coins += gold;
      ctx.events.push({ type: 'ItemSold', itemId: cmd.itemId, count: n, price: gold });
      say(ctx, `Vendes ${n > 1 ? `${n} × ` : ''}${name} por ${gold} ${gold === 1 ? 'moneda' : 'monedas'}.`);
      return;
    }
    case 'Drop': {
      const gear = isGear(cmd.itemId);
      const n = gear ? 1 : Math.max(1, Math.min(cmd.count ?? p.inventory[cmd.itemId] ?? 1, p.inventory[cmd.itemId] ?? 0));
      const name = itemName(cmd.itemId, s);
      if (gear) takeFrom(s, 'player', cmd.itemId, 1);
      else dec(p.inventory, cmd.itemId, n);
      // `left`: no se recoge al instante (estás encima); solo al volver a pisar la casilla. `known`: conserva el encantamiento del equipo tal cual.
      const here = s.drops.find((d) => d.itemId === cmd.itemId && equals(d.pos, p.pos) && !d.owner && Boolean(d.left));
      if (here) here.count += n;
      else s.drops.push({ pos: { ...p.pos }, itemId: cmd.itemId, count: n, left: true, ...(gear ? { known: true as const } : {}) });
      ctx.events.push({ type: 'ItemDropped', itemId: cmd.itemId, count: n, pos: { ...p.pos } });
      say(ctx, `Tiras ${n > 1 ? `${n} × ` : ''}${name} al suelo (se queda aquí; písalo de nuevo para recogerlo).`);
      return;
    }
    case 'CraftCrystal': {
      const r = getCrystalRecipe(cmd.crystalId) as NonNullable<ReturnType<typeof getCrystalRecipe>>;
      p.coins -= r.coins;
      for (const [id, n] of Object.entries(r.needs)) spendStock(s, id, n);
      inc(p.inventory, r.crystal, 1);
      ctx.events.push({ type: 'CrystalCrafted', crystalId: r.crystal });
      say(ctx, `Kohaku talla ${itemName(r.crystal, s)} (${r.coins} monedas).`);
      return;
    }
    case 'Enchant': {
      const mod = modOfCrystal(cmd.crystalId) as string;
      const cost = enchantCost(cmd.weaponId);
      p.coins -= cost;
      spendStock(s, cmd.crystalId, 1);
      const next = rekeyWeapon(p, cmd.weaponId, makeGearId(baseGearId(cmd.weaponId), mod));
      ctx.events.push({ type: 'WeaponEnchanted', weaponId: cmd.weaponId, itemId: next });
      say(ctx, `Kohaku encanta el arma: ${itemName(next, s)}.`);
      return;
    }
    case 'Imbue': {
      const r = getImbue(cmd.resultId) as NonNullable<ReturnType<typeof getImbue>>;
      const n = Math.min(IMBUE_BATCH, workshopInventory(s)[r.from] ?? 0);
      p.coins -= IMBUE_COINS;
      spendStock(s, r.from, n);
      spendStock(s, r.crystal, 1);
      inc(p.inventory, r.result, n);
      ctx.events.push({ type: 'ThrowablesImbued', itemId: r.result, count: n });
      say(ctx, `Kohaku imbuye ${n} ${n === 1 ? 'arrojadiza' : 'arrojadizas'}: ${n}× ${itemName(r.result, s)}.`);
      return;
    }
    case 'LearnRecipe': {
      const r = getAlchemyRecipe(cmd.recipeId) as NonNullable<ReturnType<typeof getAlchemyRecipe>>;
      const w = s.world as WorldState;
      for (const [id, n] of Object.entries(r.learn.deliver ?? {})) spendStock(s, id, n);
      p.coins -= r.learn.coins ?? 0;
      w.recipes = [...(w.recipes ?? []), r.id];
      if (!p.known.includes(r.result)) p.known.push(r.result);
      ctx.events.push({ type: 'RecipeLearned', recipeId: r.id });
      say(ctx, `Ginjirō te enseña a preparar ${getArcana(r.result)?.name ?? r.result}. ${r.line}`);
      return;
    }
    case 'Brew': {
      const r = getAlchemyRecipe(cmd.recipeId) as NonNullable<ReturnType<typeof getAlchemyRecipe>>;
      const n = Math.max(1, Math.min(BATCH_MAX, Math.floor(cmd.count ?? 1)));
      p.coins -= r.coins * n;
      for (const [id, k] of Object.entries(r.needs)) spendStock(s, id, k * n);
      inc(p.inventory, r.result, n);
      if (!p.known.includes(r.result)) p.known.push(r.result);
      ctx.events.push({ type: 'Brewed', itemId: r.result, count: n });
      say(ctx, `Preparas ${n > 1 ? `${n} × ` : ''}${getArcana(r.result)?.name ?? r.result}${r.coins > 0 ? ` (${r.coins * n} monedas)` : ''}.`);
      return;
    }
    case 'BuyIngredient': {
      const it = getShopItem(cmd.itemId) as NonNullable<ReturnType<typeof getShopItem>>;
      const n = Math.max(1, Math.min(BATCH_MAX * 2, Math.floor(cmd.count ?? 1)));
      p.coins -= it.price * n;
      inc(p.inventory, it.itemId, n);
      ctx.events.push({ type: 'IngredientBought', itemId: it.itemId, count: n, price: it.price * n });
      say(ctx, `Compras ${n > 1 ? `${n} × ` : ''}${itemName(it.itemId, s)} (${it.price * n} monedas).`);
      return;
    }
    case 'BuyBag': {
      const next = nextBagLevel(p, cmd.bagId as BagId) as NonNullable<ReturnType<typeof nextBagLevel>>;
      const def = BAGS[cmd.bagId as BagId];
      p.coins -= next.price;
      p.bags = { ...(p.bags ?? {}), [def.id]: next.level };
      ctx.events.push({ type: 'BagBought', bagId: def.id, level: next.level, price: next.price });
      say(ctx, `Compras: ${def.name} ${'I'.repeat(next.level)} (+${next.slots} ${next.slots === 1 ? 'hueco' : 'huecos'}${def.kind === 'general' ? '' : ` de ${SLOT_KIND_NAMES[def.kind].toLowerCase()}`}).`);
      return;
    }
    case 'Craft': {
      const r = getRecipe(cmd.recipeId) as RecipeDef;
      p.coins -= r.coins;
      for (const [id, n] of Object.entries(r.needs)) spendStock(s, id, n);
      // Lo fabricado ya se conoce (nace identificado y nunca maldito).
      if (r.kind === 'weapon') p.weapons.push(r.result);
      else p.armors.push(r.result);
      if (!p.identified.includes(r.result)) p.identified.push(r.result);
      s.stats.upgrades += 1;
      ctx.events.push({ type: 'ItemPickedUp', itemId: r.result, count: 1 });
      say(ctx, `El herrero trabaja los materiales y te entrega: ${itemName(r.result, s)}.`);
      return;
    }
    case 'Purify': {
      p.coins -= BALANCE.purifyCost;
      const clean = purifyGear(ctx, cmd.itemId);
      say(ctx, `El herrero rompe el sello (−${BALANCE.purifyCost} monedas): ${itemName(clean, s)}.`);
      return;
    }
    case 'ChooseAffinity':
      learnAffinity(ctx, cmd.affinity);
      return;
    case 'Pick': {
      const pending = s.pick;
      s.pick = null;
      if (pending?.kind === 'recruit') resolveRecruitPick(ctx, pending.hero, cmd.choice);
      else revealChoice(ctx, cmd.choice);
      return;
    }
    case 'UseTechnique':
      castTechnique(ctx, getTechnique(cmd.techniqueId) as TechniqueDef, cmd.target);
      return;
    case 'EquipTechnique': {
      p.grimoire = p.grimoire.filter((id) => id !== cmd.techniqueId);
      let replaced: string | null = null;
      if (p.techniques.length < BALANCE.techniqueSlots) {
        p.techniques.push(cmd.techniqueId);
      } else {
        const i = p.techniques.indexOf(cmd.replace as string);
        replaced = p.techniques[i];
        p.techniques[i] = cmd.techniqueId;
        p.grimoire.push(replaced);
      }
      ctx.events.push({ type: 'TechniqueEquipped', techniqueId: cmd.techniqueId, replaced });
      say(ctx, replaced ? `Cambias ${getTechnique(replaced)?.name} por ${getTechnique(cmd.techniqueId)?.name}.` : `Equipas ${getTechnique(cmd.techniqueId)?.name}.`);
      return;
    }
    case 'UseItem': {
      if (cmd.itemId.startsWith(MANUAL_PREFIX)) {
        consume(p, cmd.itemId);
        ctx.state.stats.itemsUsed += 1;
        ctx.events.push({ type: 'ItemUsed', itemId: cmd.itemId });
        learnTechnique(ctx, cmd.itemId.slice(MANUAL_PREFIX.length));
        return;
      }
      if (isArcana(cmd.itemId)) useArcana(ctx, cmd.itemId);
      return;
    }
    case 'Interact': {
      const chest = chestAt(s, cmd.target);
      if (chest) {
        openChest(ctx, chest);
        return;
      }
      if (npcAt(s, cmd.target)) return; // hablar es una acción libre (ver applyCommand)
      if (terrainAt(s.map, cmd.target) === 'locked') {
        s.map.tiles[cmd.target.y * s.map.width + cmd.target.x] = 'door';
        p.keys = p.keys.filter((k) => k !== 'llave_hierro');
        ctx.events.push({ type: 'DoorUnlocked', pos: { ...cmd.target } });
        say(ctx, 'La llave de hierro gira: el candado cae y la puerta se abre.');
        return;
      }
      if (s.world) {
        if (s.floor >= s.maxFloor) completeZone(ctx);
        else descend(ctx);
      } else if (s.floor >= s.maxFloor) {
        s.status = 'won';
        ctx.events.push({ type: 'RunWon' });
        say(ctx, 'Cruzas la salida. ¡Has sobrevivido a la cripta!');
      } else {
        descend(ctx);
      }
      return;
    }
    case 'Choose': {
      const npc = s.npcs.find((n) => n.id === cmd.npcId) as Npc;
      const opt = npcOptions(npc).find((o) => o.id === cmd.optionId) as NpcOption;
      applyOption(ctx, npc, opt);
      return;
    }
    case 'Upgrade': {
      const q = upgradeQuote(s, cmd.weaponId);
      if (cmd.pay === 'coins') p.coins -= q.coins;
      else p.shards -= q.shards;
      const level = q.level + 1;
      p.weaponLevels[cmd.weaponId] = level;
      s.stats.upgrades += 1;
      ctx.events.push({ type: 'WeaponUpgraded', weaponId: cmd.weaponId, level });
      say(ctx, `El herrero de la mesa afila tu arma: ${weaponLabel(cmd.weaponId, level)} (+${forgeStep(cmd.weaponId)} de poder).`);
      return;
    }
    case 'Extract':
      return; // Inalcanzable: la validación lo rechaza.
  }
}

/** Paga el coste y aplica las ganancias de una opción de maestro o evento. */
function applyOption(ctx: Ctx, npc: Npc, opt: NpcOption): void {
  const p = ctx.state.player;
  const c = opt.cost;
  if (c?.hp !== undefined) {
    p.hp -= c.hp;
    ctx.state.stats.damageTaken += c.hp;
  }
  if (c?.coins !== undefined) p.coins -= c.coins;
  if (c?.shards !== undefined) p.shards -= c.shards;
  if (c?.kiro === 'all') p.kiro = 0;
  if (c?.item) {
    const left = (p.inventory[c.item.id] ?? 0) - c.item.count;
    if (left > 0) p.inventory[c.item.id] = left;
    else delete p.inventory[c.item.id];
  }
  for (const g of opt.gains) {
    switch (g.kind) {
      case 'power':
        p.power += g.amount;
        break;
      case 'defense':
        p.defense += g.amount;
        break;
      case 'maxKiro':
        p.maxKiro += g.amount;
        p.kiro += g.amount;
        break;
      case 'maxHp':
        p.maxHp += g.amount;
        p.hp += g.amount;
        break;
      case 'healFull':
        p.hp = p.maxHp;
        break;
      case 'advancedTechnique': {
        const id = nextLearnable(p);
        if (id) learnTechnique(ctx, id);
        break;
      }
      case 'companion':
        rescueCompanion(ctx, npc);
        break;
      case 'companionPick':
        chooseCompanion(ctx, g.hero);
        break;
      case 'recruit':
        recruitHero(ctx, g.hero, npc);
        break;
      case 'duel':
        startDuel(ctx, g.hero, npc);
        break;
      case 'identify':
        identifyEverything(ctx);
        break;
      case 'item':
        if (isArcana(g.id) && !p.known.includes(g.id)) p.known.push(g.id);
        collect(ctx, g.id, g.count, 'Recibes', true);
        break;
      case 'checkpoint':
        p.hp = p.maxHp;
        p.kiro = p.maxKiro;
        p.statuses = [];
        healMate(ctx);
        ctx.events.push({ type: 'CheckpointSaved' });
        say(ctx, 'Rezas ante el santuario: te sientes completo y la partida queda guardada.');
        break;
      case 'dialogue':
        ctx.events.push({ type: 'Dialogue', id: g.id });
        break;
      case 'travel':
        enterZone(ctx, g.zone);
        break;
      case 'ecoFate':
        sealEco(ctx, npc, g.fate);
        break;
      case 'questAccept':
        acceptQuest(ctx, g.id);
        break;
      case 'questClaim':
        claimQuest(ctx, g.id);
        break;
      case 'questStatus':
        say(ctx, questProgressText(ctx.state, g.id));
        break;
      case 'ending':
        chooseEnding(ctx, npc, g.id as EndingId);
        break;
    }
  }
  const def = getNpc(npc.kind);
  if (def?.reusable) {
    // Los PNJ de la aldea no se «gastan»; solo se recuerda que ya se oyó su presentación.
    if (!ctx.state.seenDialogues.includes(def.introId)) ctx.state.seenDialogues.push(def.introId);
    ctx.events.push({ type: 'NpcChoice', npcId: npc.id, optionId: opt.id });
    if (!opt.gains.some((g) => g.kind === 'travel' || g.kind === 'companionPick' || g.kind === 'recruit' || g.kind === 'duel')) say(ctx, `${def.name}: ${opt.label}.`);
    return;
  }
  npc.used = true;
  ctx.state.stats.decisions += 1;
  ctx.events.push({ type: 'NpcChoice', npcId: npc.id, optionId: opt.id });
  say(ctx, `${getNpc(npc.kind)?.name ?? npc.kind}: ${opt.label}.`);
}

// ---------- Enemigos ----------

type StepResult = 'moved' | 'attacked' | 'none';

/** Casilla por la que un enemigo puede pasar: libre de otros enemigos, cofres, barreras y del jugador. */
function enemyCanEnter(s: GameState, self: Enemy, p: Vec): boolean {
  return (
    inBounds(s.map, p) &&
    isStandable(s.map, p) &&
    !hazardAt(s, p, 'fire') &&
    !s.enemies.some((o) => o !== self && equals(o.pos, p)) &&
    !allyAt(s, p) &&
    !chestAt(s, p) &&
    !barrierAt(s, p) &&
    !equals(s.player.pos, p)
  );
}

// ---------- Compañero ----------

const mateName = (rec: { hero: HeroId }): string => heroFor(rec.hero).name;
const atBase = (s: GameState): boolean => !!s.world && s.floor === 0;

/** Pone al día las estadísticas del compañero (nivel, equipo): su vida máxima sube o baja con lo que lleva. */
function refreshMate(s: GameState): void {
  const rec = s.companion;
  if (!rec) return;
  const st = companionStatsOf(s.player.level, rec, s.player);
  rec.kiro = Math.min(rec.kiro, st.maxKiro);
  const ally = s.allies.find((a) => a.companion);
  if (!ally) {
    rec.hp = Math.min(rec.hp, st.maxHp);
    return;
  }
  const gain = st.maxHp - ally.maxHp;
  ally.maxHp = st.maxHp;
  ally.power = st.power;
  ally.defense = st.defense + ((ally.guard ?? 0) > 0 ? pctBonus(st.defense, BALANCE.protectedDef) : 0);
  ally.hp = gain > 0 ? ally.hp + gain : Math.min(ally.hp, ally.maxHp);
}

// ----- Reclutamiento (Hito 7.4): los otros shinobi se ganan por el camino -----

/** El shinobi queda disponible en la posada. Si lo conocías por un PNJ del mapa, ese PNJ se marcha hacia la aldea. */
function unlockHero(ctx: Ctx, hero: HeroId): void {
  const w = ctx.state.world;
  if (!w || w.heroes.includes(hero)) return;
  w.heroes.push(hero);
  ctx.events.push({ type: 'HeroUnlocked', hero });
  refreshInn(ctx);
  const s = ctx.state;
  // En plena misión no hay que esperar a la posada: sin compañero, se une al momento; con compañero, se te pregunta si lo sustituye.
  if (s.floor > 0 && s.status === 'playing') {
    if (!s.companion) {
      joinOnTheRoad(ctx, hero);
      return;
    }
    s.pick = { kind: 'recruit', hero, options: ['replace', 'wait'] };
    say(ctx, `${heroFor(hero).name} quiere acompañarte. ¿Sustituye a ${mateName(s.companion)}?`);
    return;
  }
  say(ctx, `${heroFor(hero).name} puede acompañarte: búscalo en la posada de Hotaru.`);
}

/** El recién reclutado se une como compañero en plena misión (si no cabe a tu lado, esperará en la posada). */
function joinOnTheRoad(ctx: Ctx, hero: HeroId): void {
  const s = ctx.state;
  s.companion = newCompanion(hero, s.player.level, s.companion?.orders);
  if (!placeCompanion(ctx, s.companion.hp)) {
    s.companion = null;
    say(ctx, `${heroFor(hero).name} no encuentra sitio a tu lado: te esperará en la posada de Hotaru.`);
    return;
  }
  say(ctx, `${heroFor(hero).name} se une a ti como compañero: ${heroFor(hero).epithet}. (Cámbiale el equipo en la aldea.)`);
}

/** Respuesta a «¿sustituye a tu compañero?»: el actual se despide y deja lo que llevaba en el baúl de la aldea, o el nuevo espera en la posada. */
function resolveRecruitPick(ctx: Ctx, hero: HeroId, choice: string): void {
  const s = ctx.state;
  if (choice !== 'replace' || !s.companion) {
    say(ctx, `${heroFor(hero).name} te esperará en la posada de Hotaru.`);
    return;
  }
  const prev = s.companion;
  const { gear, stacks } = mateLoad(prev);
  stashMate(s, prev);
  s.allies = s.allies.filter((a) => !a.companion);
  say(ctx, `${mateName(prev)} vuelve a la aldea${gear.length + stacks.length > 0 ? ' y deja todo lo que llevaba en el baúl' : ''}.`);
  const orders = prev.orders;
  s.companion = null;
  s.companion = newCompanion(hero, s.player.level, orders);
  if (!placeCompanion(ctx, s.companion.hp)) {
    s.companion = null;
    say(ctx, `${heroFor(hero).name} no encuentra sitio a tu lado: te esperará en la posada de Hotaru.`);
    return;
  }
  say(ctx, `${heroFor(hero).name} se une a ti como compañero: ${heroFor(hero).epithet}.`);
}

/** Convences, liberas o pagas a un shinobi: se une a tu causa y su PNJ desaparece del sector. */
function recruitHero(ctx: Ctx, hero: HeroId, npc: Npc): void {
  ctx.state.npcs = ctx.state.npcs.filter((n) => n.id !== npc.id);
  ctx.events.push({ type: 'Dialogue', id: `${recruitKind(hero)}_ok` });
  unlockHero(ctx, hero);
}

/** Aceptas el duelo: el shinobi ocupa su sitio como rival (con la fuerza que toca a este piso) y te ataca. */
function startDuel(ctx: Ctx, hero: HeroId, npc: Npc): void {
  const s = ctx.state;
  const def = getEnemy(rivalKind(hero));
  if (!def) return;
  s.npcs = s.npcs.filter((n) => n.id !== npc.id);
  const st = rivalStats(s.floor);
  const rival: Enemy = { ...createEnemy(def, `enemy-rival-${hero}`, { ...npc.pos }, s.floor), maxHp: st.maxHp, hp: st.maxHp, power: st.power, defense: st.defense };
  s.enemies.push(rival);
  alertEnemy(ctx, rival);
  ctx.events.push({ type: 'DuelStarted', hero, enemyId: rival.id });
  say(ctx, `${heroFor(hero).name} desenvaina: ¡el duelo ha empezado!`);
}

/** Cae el rival: reconoce tu fuerza, te deja un obsequio y se une a ti. */
function winDuel(ctx: Ctx, e: Enemy): void {
  const hero = rivalHeroOf(e.kind);
  if (!hero) return;
  placeDrop(ctx.state, e.pos, 'moneda', BALANCE.echoLoot.coins);
  placeDrop(ctx.state, e.pos, 'esquirla', BALANCE.echoLoot.shards);
  ctx.events.push({ type: 'Dialogue', id: `${recruitKind(hero)}_ok` });
  unlockHero(ctx, hero);
}

/** Pone al compañero junto al jugador (si hay sitio) con la vida indicada. */
function placeCompanion(ctx: Ctx, hp: number): boolean {
  const s = ctx.state;
  const rec = s.companion;
  if (!rec) return false;
  const cells = freeCellsAround(s, s.player.pos, 2);
  if (cells.length === 0) return false;
  const st = companionStatsOf(s.player.level, rec, s.player);
  const ally: Ally = {
    id: `ally-companion`,
    kind: companionKind(rec.hero),
    pos: cells[0],
    hp: Math.max(1, Math.min(st.maxHp, hp)),
    maxHp: st.maxHp,
    power: st.power,
    defense: st.defense,
    turns: 999999,
    companion: true,
  };
  s.allies.push(ally);
  rec.downed = false;
  rec.kiro = Math.min(rec.kiro, st.maxKiro);
  ctx.events.push({ type: 'CompanionJoined', allyId: ally.id, affinity: rec.hero });
  return true;
}

/** Libera al prisionero (modo lineal): pasa a ser tu compañero y su PNJ desaparece de la sala. */
function rescueCompanion(ctx: Ctx, npc: Npc): void {
  const s = ctx.state;
  const a = npc.kind.slice('cautivo_'.length) as Affinity;
  s.companion = newCompanion(a, s.player.level);
  s.npcs = s.npcs.filter((n) => n.id !== npc.id);
  const name = mateName(s.companion);
  if (placeCompanion(ctx, s.companion.hp)) say(ctx, `${name} se une a ti. Lucha con ${AFFINITY_NAMES[a]} y te seguirá de sector en sector.`);
  else say(ctx, `${name} se une a ti, pero aquí no hay sitio: te alcanzará en el siguiente sector.`);
}

/** Al cambiar de sector: guarda cómo estaba el compañero y lo hace reaparecer a tu lado (recuperado en parte; del todo en la aldea). */
function carryCompanion(ctx: Ctx): void {
  const s = ctx.state;
  const rec = s.companion;
  if (!rec) return;
  const c = BALANCE.companion;
  const st = companionStatsOf(s.player.level, rec, s.player);
  s.allies = s.allies.filter((a) => !a.companion);
  if (atBase(s)) {
    rec.kiro = st.maxKiro;
    if (placeCompanion(ctx, st.maxHp)) say(ctx, `${mateName(rec)} está a tu lado, descansado.`);
    return;
  }
  const base = rec.downed ? Math.ceil(st.maxHp * c.reviveFraction) : Math.max(rec.hp, 1);
  const hp = Math.min(st.maxHp, base + (rec.downed ? 0 : Math.ceil(st.maxHp * c.nextFloorHeal)));
  if (placeCompanion(ctx, hp)) say(ctx, rec.downed ? `${mateName(rec)} se ha recuperado y vuelve a tu lado.` : `${mateName(rec)} sigue contigo.`);
}

// ----- Equipo, pociones y baúl -----

type Holder = 'player' | 'chest' | 'mate';

/** Cuántas unidades de un objeto hay en cada sitio (el equipo cuenta 1). */
function heldBy(s: GameState, where: Holder, itemId: string): number {
  const slot = mateSlotOf(itemId);
  if (where === 'player') {
    const p = s.player;
    if (slot === 'weapon') return p.weapons.includes(itemId) ? 1 : 0;
    if (slot === 'armor') return p.armors.includes(itemId) ? 1 : 0;
    if (slot === 'ring' || slot === 'pendant') return p.trinkets.includes(itemId) ? 1 : 0;
    return p.inventory[itemId] ?? 0;
  }
  if (where === 'chest') {
    const c = s.world?.chest;
    if (!c) return 0;
    if (slot === 'weapon') return c.weapons.includes(itemId) ? 1 : 0;
    if (slot === 'armor') return c.armors.includes(itemId) ? 1 : 0;
    if (slot === 'ring' || slot === 'pendant') return c.trinkets.includes(itemId) ? 1 : 0;
    return c.items[itemId] ?? 0;
  }
  const m = s.companion;
  if (!m) return 0;
  if (slot === 'quiver') return m.quiver[itemId] ?? 0;
  if (slot === 'bag') return m.bag[itemId] ?? 0;
  return Object.values(m.equipment).includes(itemId) ? 1 : 0;
}

const dec = (rec: Record<string, number>, id: string, n: number): void => {
  const left = (rec[id] ?? 0) - n;
  if (left > 0) rec[id] = left;
  else delete rec[id];
};
const inc = (rec: Record<string, number>, id: string, n: number): void => {
  rec[id] = (rec[id] ?? 0) + n;
};
const without = (list: string[], id: string): string[] => list.filter((x) => x !== id);

/** Quita `n` unidades de un sitio (el equipo puesto se quita antes). Las comprobaciones ya se hicieron. */
function takeFrom(s: GameState, where: Holder, itemId: string, n: number): void {
  const slot = mateSlotOf(itemId);
  if (where === 'player') {
    const p = s.player;
    if (slot === 'weapon') {
      p.weapons = without(p.weapons, itemId);
      if (p.equipment.weapon === itemId) p.equipment.weapon = null;
    } else if (slot === 'armor') {
      p.armors = without(p.armors, itemId);
      if (p.equipment.armor === itemId) p.equipment.armor = null;
    } else if (slot === 'ring' || slot === 'pendant') {
      p.trinkets = without(p.trinkets, itemId);
      if (p.equipment[slot] === itemId) {
        const before = wornEffects(p.equipment);
        p.equipment[slot] = null;
        shiftMax(p, before, wornEffects(p.equipment));
      }
    } else dec(p.inventory, itemId, n);
    return;
  }
  if (where === 'chest') {
    const c = (s.world as WorldState).chest;
    if (slot === 'weapon') c.weapons = without(c.weapons, itemId);
    else if (slot === 'armor') c.armors = without(c.armors, itemId);
    else if (slot === 'ring' || slot === 'pendant') c.trinkets = without(c.trinkets, itemId);
    else dec(c.items, itemId, n);
    return;
  }
  const m = s.companion as CompanionRecord;
  if (slot === 'quiver') dec(m.quiver, itemId, n);
  else if (slot === 'bag') dec(m.bag, itemId, n);
  else for (const k of Object.keys(m.equipment) as EquipSlot[]) if (m.equipment[k] === itemId) m.equipment[k] = null;
}

/** Deja objetos en un sitio. Con el compañero, el equipo se pone y devuelve la pieza que había en ese hueco (o null). */
function putInto(s: GameState, where: Holder, itemId: string, n: number): string | null {
  const slot = mateSlotOf(itemId);
  if (where === 'mate') {
    const m = s.companion as CompanionRecord;
    if (slot === 'quiver') inc(m.quiver, itemId, n);
    else if (slot === 'bag') inc(m.bag, itemId, n);
    else if (slot) {
      const old = m.equipment[slot];
      m.equipment[slot] = itemId;
      return old;
    }
    return null;
  }
  const lists = where === 'player' ? s.player : (s.world as WorldState).chest;
  const add = (list: string[]): string[] => (list.includes(itemId) ? list : [...list, itemId]);
  if (slot === 'weapon') lists.weapons = add(lists.weapons);
  else if (slot === 'armor') lists.armors = add(lists.armors);
  else if (slot === 'ring' || slot === 'pendant') lists.trinkets = add(lists.trinkets);
  else inc(where === 'player' ? s.player.inventory : (s.world as WorldState).chest.items, itemId, n);
  return null;
}

/** Lo que haría falta para darle este objeto al compañero (null = se puede). */
function giveBlocker(s: GameState, itemId: string): InvalidReason | null {
  const p = s.player;
  if (!s.companion) return 'no_companion';
  const slot = mateSlotOf(itemId);
  if (!slot) return 'cannot_give';
  const fromPlayer = heldBy(s, 'player', itemId) > 0;
  const fromChest = atBase(s) && heldBy(s, 'chest', itemId) > 0;
  if (!fromPlayer && !fromChest) return 'no_item';
  if (isGear(itemId)) {
    if (!p.identified.includes(itemId)) return 'not_identified';
    if (isCursedGear(itemId) || isCursedTrinket(itemId)) return 'cursed';
  } else if (slot === 'bag' && !p.known.includes(itemId)) return 'not_identified';
  return null;
}

/** El compañero devuelve todo lo que lleva al baúl (al cambiar de compañero o despedirlo). */
function stashMate(s: GameState, rec: CompanionRecord): void {
  const { gear, stacks } = mateLoad(rec);
  for (const id of gear) putInto(s, 'chest', id, 1);
  for (const [id, n] of stacks) putInto(s, 'chest', id, n);
  rec.equipment = { weapon: null, armor: null, ring: null, pendant: null };
  rec.bag = {};
  rec.quiver = {};
}

/** Rezar en el santuario también cura al compañero (vida y kiro). */
function healMate(ctx: Ctx): void {
  const s = ctx.state;
  const rec = s.companion;
  if (!rec) return;
  const st = companionStatsOf(s.player.level, rec, s.player);
  rec.kiro = st.maxKiro;
  rec.downed = false;
  const ally = s.allies.find((a) => a.companion);
  if (ally) ally.hp = ally.maxHp;
  else rec.hp = st.maxHp;
}

/** Elige (o despide, con null) al compañero en la posada: lo que llevaba el anterior queda en el baúl. */
function chooseCompanion(ctx: Ctx, hero: HeroId | null): void {
  const s = ctx.state;
  const prev = s.companion;
  if (prev) {
    const { gear, stacks } = mateLoad(prev);
    stashMate(s, prev);
    s.allies = s.allies.filter((a) => !a.companion);
    say(ctx, `${mateName(prev)} se despide${gear.length + stacks.length > 0 ? ' y deja todo lo que llevaba en el baúl de la aldea' : ''}.`);
  }
  s.companion = hero ? newCompanion(hero, s.player.level, prev?.orders) : null;
  if (s.companion) {
    placeCompanion(ctx, s.companion.hp);
    say(ctx, `${mateName(s.companion)} será tu compañero: ${heroFor(hero as HeroId).epithet}. Equípalo antes de partir (botón Compañero o tecla K).`);
  } else say(ctx, 'Partirás sin compañero.');
  ctx.events.push({ type: 'CompanionChosen', affinity: hero });
}

function resolveCompanionCommand(ctx: Ctx, cmd: Extract<Command, { type: 'CompanionOrder' | 'CompanionGive' | 'CompanionTake' | 'ChestPut' | 'ChestTake' }>): void {
  const s = ctx.state;
  switch (cmd.type) {
    case 'CompanionOrder': {
      const rec = s.companion as CompanionRecord;
      if (cmd.engage) rec.orders.engage = cmd.engage;
      if (cmd.style) rec.orders.style = cmd.style;
      say(ctx, `${mateName(rec)}: ${ordersSummary(rec.orders)}.`);
      return;
    }
    case 'CompanionGive': {
      const rec = s.companion as CompanionRecord;
      const from: Holder = heldBy(s, 'player', cmd.itemId) > 0 ? 'player' : 'chest';
      const n = isGear(cmd.itemId) ? 1 : Math.max(1, Math.min(cmd.count ?? 1, heldBy(s, from, cmd.itemId)));
      takeFrom(s, from, cmd.itemId, n);
      const displaced = putInto(s, 'mate', cmd.itemId, n);
      if (displaced) putInto(s, from, displaced, 1);
      refreshMate(s);
      say(ctx, `Le das ${n > 1 ? `${n} × ` : ''}${itemName(cmd.itemId, s)} a ${mateName(rec)}${displaced ? ` (te devuelve ${itemName(displaced, s)})` : ''}.`);
      return;
    }
    case 'CompanionTake': {
      const rec = s.companion as CompanionRecord;
      const asked = isGear(cmd.itemId) ? 1 : Math.max(1, Math.min(cmd.count ?? 1, heldBy(s, 'mate', cmd.itemId)));
      const n = goesToPack(cmd.itemId) ? Math.max(1, roomFor(s.player, cmd.itemId, asked)) : asked;
      takeFrom(s, 'mate', cmd.itemId, n);
      putInto(s, 'player', cmd.itemId, n);
      refreshMate(s);
      say(ctx, `${mateName(rec)} te devuelve ${n > 1 ? `${n} × ` : ''}${itemName(cmd.itemId, s)}.`);
      return;
    }
    case 'ChestPut': {
      const n = isGear(cmd.itemId) ? 1 : Math.max(1, Math.min(cmd.count ?? 1, heldBy(s, 'player', cmd.itemId)));
      takeFrom(s, 'player', cmd.itemId, n);
      putInto(s, 'chest', cmd.itemId, n);
      say(ctx, `Guardas ${n > 1 ? `${n} × ` : ''}${itemName(cmd.itemId, s)} en el baúl.`);
      return;
    }
    case 'ChestTake': {
      const asked = isGear(cmd.itemId) ? 1 : Math.max(1, Math.min(cmd.count ?? 1, heldBy(s, 'chest', cmd.itemId)));
      const n = goesToPack(cmd.itemId) ? Math.max(1, roomFor(s.player, cmd.itemId, asked)) : asked;
      takeFrom(s, 'chest', cmd.itemId, n);
      putInto(s, 'player', cmd.itemId, n);
      say(ctx, `Sacas ${n > 1 ? `${n} × ` : ''}${itemName(cmd.itemId, s)} del baúl.`);
      return;
    }
  }
}

// ---------- Aliados invocados ----------

/** Invoca aliados en casillas libres junto al jugador. */
function summonAllies(ctx: Ctx, kind: string, count: number, turns: number, at?: Vec): void {
  const s = ctx.state;
  const def = getAllyDef(kind);
  if (!def) return;
  // Con casilla elegida, el primero aparece justo ahí y el resto a su alrededor.
  const cells = at ? [at, ...freeCellsAround(s, at, 2).filter((c) => !equals(c, at))] : freeCellsAround(s, s.player.pos, 2);
  for (let i = 0; i < count && i < cells.length; i++) {
    const ally = {
      id: `ally-${s.turn}-${s.allies.length}`,
      kind,
      pos: cells[i],
      hp: def.maxHp,
      maxHp: def.maxHp,
      power: def.power + Math.floor((s.player.level - 1) / 2) + (hasPassive(s.player, 'mil_sombras') ? 1 : 0),
      turns: hasPassive(s.player, 'mil_sombras') || hasPassive(s.player, 'modo_ermitano') ? Math.ceil(turns * 1.5) : turns,
    };
    s.allies.push(ally);
    ctx.events.push({ type: 'AllySummoned', allyId: ally.id, pos: cells[i] });
    say(ctx, at ? `${def.name} aparece donde lo has llamado.` : `${def.name} aparece a tu lado.`);
  }
  if (cells.length === 0) say(ctx, 'No hay sitio para invocar nada aquí.');
}

/** Deja un tronco señuelo en `pos` (la casilla que acabas de abandonar). */
function placeDecoy(ctx: Ctx, pos: Vec, turns: number): void {
  const s = ctx.state;
  const def = getAllyDef('tronco_senuelo');
  if (!def || !inBounds(s.map, pos) || s.allies.some((a) => equals(a.pos, pos)) || enemyAt(s, pos)) return;
  const decoy = { id: `ally-${s.turn}-${s.allies.length}-tronco`, kind: def.id, pos: { ...pos }, hp: def.maxHp, maxHp: def.maxHp, power: 0, turns: hasPassive(s.player, 'mil_sombras') || hasPassive(s.player, 'modo_ermitano') ? Math.ceil(turns * 1.5) : turns };
  s.allies.push(decoy);
  ctx.events.push({ type: 'AllySummoned', allyId: decoy.id, pos: decoy.pos });
  say(ctx, 'Un tronco ocupa tu lugar: los que te persiguen se ensañarán con él.');
}

/** Un enemigo alertado y lejos de ti se ensaña con el tronco señuelo más cercano. Devuelve true si gastó su acción en eso. */
function lureStep(ctx: Ctx, enemy: Enemy, def: EnemyDef): boolean {
  const s = ctx.state;
  if (def.behavior === 'boss' || enemy.alert === 0) return false;
  if (adjacent(s.map, enemy.pos, s.player.pos)) return false; // ya está pegado a ti: te sigue golpeando a ti
  const decoys = s.allies.filter((a) => a.hp > 0 && isDecoy(a.kind)).sort((a, b) => manhattan(a.pos, enemy.pos) - manhattan(b.pos, enemy.pos));
  const decoy = decoys[0];
  if (!decoy || manhattan(decoy.pos, enemy.pos) > BALANCE.chaseLimit) return false;
  enemy.alert = BALANCE.alertTurns;
  enemy.lastSeen = { ...decoy.pos };
  enemy.tracking = false;
  const strike = (verb: string): true => {
    const dmg = calcDamage(Math.max(1, enemy.power), 0, 0);
    decoy.hp -= dmg;
    ctx.events.push({ type: 'DamageApplied', targetId: decoy.id, amount: dmg, source: enemy.id });
    say(ctx, `${enemyName(enemy)} ${verb} el tronco (${dmg} de daño).`);
    return true;
  };
  if (adjacent(s.map, enemy.pos, decoy.pos)) return strike('golpea');
  if (def.behavior === 'ranged' && manhattan(enemy.pos, decoy.pos) <= (def.range ?? 5) && mutualSight(s.map, enemy.pos, decoy.pos, openDoors(s))) return strike('dispara contra');
  const path = findPath(s.map, enemy.pos, decoy.pos, (q) => !enemyCanEnter(s, enemy, q));
  if (!path || path.length === 0 || path.length > BALANCE.chaseLimit) return false;
  const next = path[0];
  if (!enemyCanEnter(s, enemy, next)) return false;
  const from = enemy.pos;
  enemy.pos = next;
  ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: next });
  return true;
}

/** Turno de los aliados: golpean al enemigo más cercano a su alcance o se acercan; sin enemigos, siguen al jugador. */
function runAllies(ctx: Ctx): void {
  const s = ctx.state;
  for (const ally of [...s.allies]) {
    const def = getAllyDef(ally.kind);
    if (!def || ally.hp <= 0) continue;
    if (ally.companion && s.companion) {
      runCompanion(ctx, ally, s.companion);
      continue;
    }
    for (let a = 0; a < def.actions; a++) {
      const foes = s.enemies.filter((e) => e.hp > 0 && chebyshev(e.pos, ally.pos) <= 8).sort((x, y) => chebyshev(x.pos, ally.pos) - chebyshev(y.pos, ally.pos));
      const foe = foes[0];
      if (foe && adjacent(s.map, ally.pos, foe.pos)) {
        const dmg = calcDamage(ally.power, 0, defenseOf(foe));
        damageEnemy(ctx, foe, dmg, 'aliado');
        say(ctx, `${def.name} golpea a ${enemyName(foe)} (${dmg} de daño).`);
        break;
      }
      const goal = foe ? foe.pos : chebyshev(ally.pos, s.player.pos) > 2 ? s.player.pos : null;
      if (!goal) break;
      const blocked = (q: Vec): boolean => !cellFree(s, q) || equals(q, ally.pos);
      const path = findPath(s.map, ally.pos, goal, blocked);
      if (!path || path.length === 0) break;
      const next = path[0];
      if (!cellFree(s, next)) break;
      const from = ally.pos;
      ally.pos = next;
      ctx.events.push({ type: 'AllyMoved', allyId: ally.id, from, to: next });
    }
  }
}

// ----- La IA del compañero -----

/** Hasta dónde ve enemigos el compañero para atacarlos (no persigue más lejos: va siempre pegado a ti). */
const MATE_SIGHT = 6;

/** Una acción por ronda: beber, curar/proteger, atacar (técnica, arma o arrojadiza) y, si hace falta, volver a tu lado. */
function runCompanion(ctx: Ctx, ally: Ally, rec: CompanionRecord): void {
  const s = ctx.state;
  refreshMate(s);
  const st = companionStatsOf(s.player.level, rec, s.player);
  if (ally.hp < ally.maxHp && s.turn % BALANCE.companion.regenEvery === 0) ally.hp += 1;
  if (rec.kiro < st.maxKiro && s.turn % BALANCE.kiroRegenEvery === 0) rec.kiro += 1;
  if ((ally.guard ?? 0) > 0) {
    ally.guard = (ally.guard ?? 0) - 1;
    if (ally.guard === 0) ally.defense = st.defense;
  }
  const foes = mateFoes(ctx, ally, rec);
  let acted = mateDrink(ctx, ally, rec) || mateSupport(ctx, ally, rec, foes);
  const mayAttack = rec.orders.engage === 'auto' || (rec.orders.engage === 'assist' && !!ctx.strike);
  if (!acted && mayAttack && foes.length > 0) {
    acted = mateAttack(ctx, ally, rec, st, foes);
    if (!acted && mateReposition(ctx, ally, rec, foes)) acted = mateAttack(ctx, ally, rec, st, mateFoes(ctx, ally, rec));
  }
  mateFollow(ctx, ally);
}

/** Enemigos que el compañero tiene a la vista, el más cercano (a ti, con «solo si atacas») primero. */
function mateFoes(ctx: Ctx, ally: Ally, rec: CompanionRecord): Enemy[] {
  const s = ctx.state;
  const ref = rec.orders.engage === 'assist' && ctx.strike ? ctx.strike : ally.pos;
  return s.enemies
    .filter((e) => e.hp > 0 && !getEnemy(e.kind)?.passive && chebyshev(e.pos, ally.pos) <= MATE_SIGHT && hasLineOfSight(s.map, ally.pos, e.pos, openDoors(s)))
    .sort((x, y) => chebyshev(x.pos, ref) - chebyshev(y.pos, ref));
}

/** Se bebe una poción de sanación (o kiro) cuando la necesita; si él está bien y tú estás muy mal, te la da a ti. */
function mateDrink(ctx: Ctx, ally: Ally, rec: CompanionRecord): boolean {
  const s = ctx.state;
  const p = s.player;
  const potion = (kind: 'heal' | 'kiro'): { id: string; amount: number; cleanse: boolean } | null => {
    for (const [id, n] of Object.entries(rec.bag)) {
      const fx = n > 0 ? getPotion(id)?.effect : undefined;
      if (fx && fx.kind === kind) return { id, amount: fx.amount, cleanse: kind === 'heal' && 'cleanse' in fx && Boolean(fx.cleanse) };
    }
    return null;
  };
  const heal = potion('heal');
  if (heal && ally.hp / ally.maxHp <= BALANCE.companion.drinkBelow) {
    dec(rec.bag, heal.id, 1);
    const gained = Math.min(heal.amount, ally.maxHp - ally.hp);
    ally.hp += gained;
    say(ctx, `${mateName(rec)} bebe ${itemName(heal.id, s)}: recupera ${gained} de vida.`);
    return true;
  }
  if (heal && p.hp / p.maxHp <= BALANCE.companion.giveBelow && chebyshev(ally.pos, p.pos) <= 1) {
    dec(rec.bag, heal.id, 1);
    const gained = Math.min(boostHeal(p, heal.amount), p.maxHp - p.hp);
    p.hp += gained;
    if (heal.cleanse) p.statuses = p.statuses.filter((st) => st.id !== 'quemadura' && st.id !== 'veneno' && st.id !== 'ceguera');
    ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'hp' });
    say(ctx, `${mateName(rec)} te da ${itemName(heal.id, s)}: recuperas ${gained} de vida.`);
    return true;
  }
  const kiro = potion('kiro');
  const cheapest = Math.min(Infinity, ...companionTechniques(rec.hero, p.level).map((id) => getTechnique(id)?.kiroCost ?? Infinity));
  if (kiro && rec.orders.style !== 'fisico' && cheapest < Infinity && rec.kiro < cheapest && mateFoes(ctx, ally, rec).length > 0) {
    dec(rec.bag, kiro.id, 1);
    const max = companionStatsOf(p.level, rec, p).maxKiro;
    const gained = Math.min(kiro.amount, max - rec.kiro);
    rec.kiro += gained;
    say(ctx, `${mateName(rec)} bebe ${itemName(kiro.id, s)}: recupera ${gained} de kiro.`);
    return true;
  }
  return false;
}

/** Técnicas que ve útiles ahora: curar a quien lo necesita, protegerte y proteger, potenciar o invocar un clon. No son «ataques». */
function mateSupport(ctx: Ctx, ally: Ally, rec: CompanionRecord, foes: Enemy[]): boolean {
  const s = ctx.state;
  const p = s.player;
  const danger = foes.some((e) => chebyshev(e.pos, ally.pos) <= 3 || chebyshev(e.pos, p.pos) <= 3);
  for (const id of companionTechniques(rec.hero, p.level)) {
    const def = getTechnique(id);
    if (!def || rec.kiro < def.kiroCost) continue;
    if (def.heal) {
      const mine = ally.hp / ally.maxHp;
      const yours = p.hp / p.maxHp;
      if (Math.min(mine, yours) > 0.6 || (yours <= mine && chebyshev(ally.pos, p.pos) > 1)) continue;
      mateCast(ctx, ally, rec, def, ally.pos, []);
      return true;
    }
    if (def.selfStatus && !def.damage) {
      const status = def.selfStatus.status;
      if (!danger || (status === 'protegido' ? p.statuses.some((x) => x.id === status) && (ally.guard ?? 0) > 0 : p.statuses.some((x) => x.id === status))) continue;
      mateCast(ctx, ally, rec, def, ally.pos, []);
      return true;
    }
    if (def.summon && foes.length > 0 && s.allies.filter((a) => a.kind === def.summon?.kind).length < 2) {
      const range = def.target.kind === 'place' ? def.target.range : 3;
      const foe = foes[0];
      const spot = freeCellsAround(s, foe.pos, 1).find((c) => manhattan(c, ally.pos) <= range && hasLineOfSight(s.map, ally.pos, c, openDoors(s)) && chebyshev(c, p.pos) <= 4);
      if (!spot) continue;
      mateCast(ctx, ally, rec, def, spot, []);
      return true;
    }
  }
  return false;
}

/** Elige cómo atacar según el estilo (técnicas, físico o mixto) y lo hace. Devuelve true si gastó la acción. */
function mateAttack(ctx: Ctx, ally: Ally, rec: CompanionRecord, st: CompanionStats, foes: Enemy[]): boolean {
  if (foes.length === 0) return false;
  const style = rec.orders.style;
  const tech = style === 'fisico' ? null : mateBestTechnique(ctx, ally, rec, foes);
  const strongFoe = (e: Enemy): boolean => isBoss(e) || e.hp > (st.power + st.weaponPower) * 2;
  if (tech && (style === 'tecnicas' || tech.hits.length >= 2 || strongFoe(tech.hits[0]))) {
    mateCast(ctx, ally, rec, tech.def, tech.target, tech.hits);
    return true;
  }
  if (mateMelee(ctx, ally, rec, st, foes)) return true;
  if (mateThrow(ctx, ally, rec, foes)) return true;
  if (tech) {
    mateCast(ctx, ally, rec, tech.def, tech.target, tech.hits);
    return true;
  }
  return false;
}

interface TechPlan {
  def: TechniqueDef;
  target: Vec;
  cells: Vec[];
  hits: Enemy[];
}

/** La técnica de daño que más enemigos alcanza ahora mismo desde donde está (con kiro suficiente). */
function mateBestTechnique(ctx: Ctx, ally: Ally, rec: CompanionRecord, foes: Enemy[]): TechPlan | null {
  const s = ctx.state;
  let best: TechPlan | null = null;
  for (const id of companionTechniques(rec.hero, s.player.level)) {
    const def = getTechnique(id);
    if (!def?.damage || rec.kiro < def.kiroCost) continue;
    const t = def.target;
    // Una carrera (dash) la usa como un golpe en línea que alcanza al primero.
    const shape: TechniqueDef = t.kind === 'dash' ? { ...def, target: { kind: 'line', length: t.length } } : def;
    const targets: Vec[] = t.kind === 'burst' ? [ally.pos] : foes.map((e) => e.pos);
    for (const target of targets) {
      if (t.kind === 'area' && (manhattan(ally.pos, target) > t.range || (t.lineOfSight && !hasLineOfSight(s.map, ally.pos, target, openDoors(s))))) continue;
      if ((shape.target.kind === 'line') && !alignedDir(ally.pos, target)) continue;
      let cells = techniqueCells(s, shape, target, ally.pos);
      let hits = foes.filter((e) => cells.some((c) => equals(c, e.pos)));
      if (t.kind === 'dash' && hits.length > 1) {
        hits = hits.sort((x, y) => manhattan(x.pos, ally.pos) - manhattan(y.pos, ally.pos)).slice(0, 1);
        cells = cells.filter((c) => manhattan(c, ally.pos) <= manhattan(hits[0].pos, ally.pos));
      }
      if (hits.length === 0) continue;
      const score = hits.length * 10 + (def.damage.power + (def.inflict ? 2 : 0));
      const bestScore = best ? best.hits.length * 10 + ((best.def.damage?.power ?? 0) + (best.def.inflict ? 2 : 0)) : -1;
      if (score > bestScore) best = { def, target, cells, hits };
    }
  }
  return best;
}

/** Lanza una técnica del compañero: gasta su kiro y aplica daño, estados, curas, protección o invocaciones. */
function mateCast(ctx: Ctx, ally: Ally, rec: CompanionRecord, def: TechniqueDef, target: Vec, hits: Enemy[]): void {
  const s = ctx.state;
  const p = s.player;
  rec.kiro -= def.kiroCost;
  const cells = def.damage ? techniqueCells(s, def.target.kind === 'dash' ? { ...def, target: { kind: 'line', length: def.target.length } } : def, target, ally.pos) : [];
  ctx.events.push({ type: 'MateCast', techniqueId: def.id, from: { ...ally.pos }, target, cells });
  say(ctx, `${mateName(rec)} usa ${def.name}.`);
  if (def.selfStatus) {
    applyStatus(p, def.selfStatus.status, def.selfStatus.turns);
    ctx.events.push({ type: 'StatusApplied', targetId: 'player', status: def.selfStatus.status, turns: def.selfStatus.turns });
    if (def.selfStatus.status === 'protegido') {
      ally.guard = def.selfStatus.turns;
      ally.defense = (ally.defense ?? 0) + pctBonus(ally.defense ?? 0, BALANCE.protectedDef);
    }
  }
  if (def.heal) {
    // Cura a quien peor está (en proporción).
    const toPlayer = p.hp / p.maxHp <= ally.hp / ally.maxHp;
    if (toPlayer) {
      const gained = Math.min(boostHeal(p, def.heal), p.maxHp - p.hp);
      p.hp += gained;
      ctx.events.push({ type: 'HealApplied', amount: gained, resource: 'hp' });
      say(ctx, `Recuperas ${gained} de vida.`);
    } else {
      const gained = Math.min(def.heal, ally.maxHp - ally.hp);
      ally.hp += gained;
      say(ctx, `${mateName(rec)} recupera ${gained} de vida.`);
    }
  }
  if (def.summon) summonAllies(ctx, def.summon.kind, def.summon.count, def.summon.turns, def.target.kind === 'place' ? target : undefined);
  const levelBonus = Math.floor((p.level - 1) / 2);
  for (const enemy of hits) {
    if (enemy.hp <= 0) continue;
    if (def.damage) {
      const factor = affinityFactor(def.fusion ?? [def.affinity], enemy.affinity);
      const dmg = scaleDamage(calcDamage(def.damage.power, levelBonus, def.damage.ignoreDefense ? 0 : defenseOf(enemy)), factor);
      damageEnemy(ctx, enemy, dmg, def.id, factor);
      say(ctx, `${enemyName(enemy)} recibe ${dmg} de daño.${factorNote(factor, 'enemy')}`);
    }
    if (def.inflict && enemy.hp > 0 && !(isBoss(enemy) && BOSS_IMMUNE.includes(def.inflict.status))) {
      applyStatus(enemy, def.inflict.status, def.inflict.turns);
      ctx.events.push({ type: 'StatusApplied', targetId: enemy.id, status: def.inflict.status, turns: def.inflict.turns });
    }
    if (def.push && enemy.hp > 0 && !isBoss(enemy)) pushEnemy(ctx, enemy, def.push);
    if (def.pull && enemy.hp > 0 && !isBoss(enemy)) pullEnemy(ctx, enemy, def.pull);
  }
  if (cells.length > 0) reactTerrain(ctx, def, cells, target);
}

/** Casillas que alcanza un golpe cuerpo a cuerpo del compañero desde su sitio, según el arma (puños, hoja, látigo o lanza). */
function mateMeleeTargets(s: GameState, from: Vec, weapon: WeaponDef, foes: Enemy[]): Enemy[] {
  const adjacentFoe = foes.find((e) => adjacent(s.map, from, e.pos));
  if (isMeleeKind(weapon.kind) || weapon.reach <= 1) return adjacentFoe ? [adjacentFoe] : [];
  for (const foe of foes) {
    const dir = alignedDir(from, foe.pos);
    if (!dir) continue;
    const hits: Enemy[] = [];
    for (let i = 1; i <= weapon.reach; i++) {
      const c = { x: from.x + dir.x * i, y: from.y + dir.y * i };
      if (!inBounds(s.map, c) || !isWalkable(s.map, c) || barrierAt(s, c)) break;
      const e = enemyAt(s, c);
      if (e && e.hp > 0) {
        hits.push(e);
        if (FIRST_HIT_KINDS.includes(weapon.kind)) break;
      }
    }
    if (hits.length > 0) return hits;
  }
  return adjacentFoe ? [adjacentFoe] : [];
}

function mateMelee(ctx: Ctx, ally: Ally, rec: CompanionRecord, st: CompanionStats, foes: Enemy[]): boolean {
  const s = ctx.state;
  const weapon = weaponOrFists(rec.equipment.weapon);
  const hits = mateMeleeTargets(s, ally.pos, weapon, foes);
  if (hits.length === 0) return false;
  const dir = { x: Math.sign(hits[0].pos.x - ally.pos.x), y: Math.sign(hits[0].pos.y - ally.pos.y) };
  ctx.events.push({ type: 'MateStruck', allyId: ally.id, dir });
  for (const foe of hits) {
    const factor = affinityFactor([heroFor(rec.hero).affinity], foe.affinity);
    const dmg = scaleDamage(calcDamage(st.power + st.weaponPower, 0, defenseOf(foe)), factor);
    damageEnemy(ctx, foe, dmg, 'aliado', factor);
    say(ctx, `${mateName(rec)} golpea a ${enemyName(foe)} con ${rec.equipment.weapon ? itemName(rec.equipment.weapon, s) : 'los puños'} (${dmg} de daño${factor > 1 ? ', ¡su punto débil!' : factor < 1 ? ', resiste' : ''}).`);
  }
  return true;
}

/** Lanza una arrojadiza de su carcaj al enemigo más cercano que alcance (la mejor que tenga). */
function mateThrow(ctx: Ctx, ally: Ally, rec: CompanionRecord, foes: Enemy[]): boolean {
  const s = ctx.state;
  const ids = Object.keys(rec.quiver)
    .filter((id) => (rec.quiver[id] ?? 0) > 0 && getThrowable(id))
    .sort((x, y) => (getThrowable(y)?.damage ?? 0) - (getThrowable(x)?.damage ?? 0));
  for (const id of ids) {
    const def = getThrowable(id) as NonNullable<ReturnType<typeof getThrowable>>;
    const foe = foes.find((e) => manhattan(ally.pos, e.pos) <= def.range && !equals(e.pos, ally.pos));
    if (!foe) continue;
    const { landing, victim } = throwPath(s, foe.pos, ally.pos);
    if (equals(landing, ally.pos)) continue;
    dec(rec.quiver, id, 1);
    ctx.events.push({ type: 'MateThrew', itemId: id, from: { ...ally.pos }, to: landing, hit: Boolean(victim) });
    if (victim) {
      const dmg = calcDamage(def.damage, Math.floor((s.player.level - 1) / 2), def.ignoreDefense ? 0 : defenseOf(victim));
      damageEnemy(ctx, victim, dmg, def.id);
      say(ctx, `${mateName(rec)} lanza ${def.name} a ${enemyName(victim)} (${dmg} de daño).`);
    } else say(ctx, `${mateName(rec)} lanza ${def.name}.`);
    const roll = nextRandom(s.rngState);
    s.rngState = roll.state;
    if (roll.value < def.breakChance) say(ctx, `${def.name} se pierde.`);
    else if (victim && victim.hp > 0) {
      victim.stuckMate = victim.stuckMate ?? {};
      inc(victim.stuckMate, id, 1);
      ctx.events.push({ type: 'ItemStuck', enemyId: victim.id, itemId: id });
    } else placeDrop(s, landing, id, 1, 'companion');
    return true;
  }
  return false;
}

/** Si desde donde está no alcanza a nadie con el arma, da un paso (sin separarse de ti) a una casilla desde la que sí. */
function mateReposition(ctx: Ctx, ally: Ally, rec: CompanionRecord, foes: Enemy[]): boolean {
  const s = ctx.state;
  const weapon = weaponOrFists(rec.equipment.weapon);
  const options = DIRS8.map((d) => ({ x: ally.pos.x + d.x, y: ally.pos.y + d.y }))
    .filter((c) => inBounds(s.map, c) && cellFree(s, c) && stepOk(s.map, ally.pos, c) && chebyshev(c, s.player.pos) <= 1)
    .filter((c) => mateMeleeTargets(s, c, weapon, foes).length > 0)
    .sort((a, b) => Math.min(...foes.map((e) => chebyshev(a, e.pos))) - Math.min(...foes.map((e) => chebyshev(b, e.pos))));
  const next = options[0];
  if (!next) return false;
  const from = ally.pos;
  ally.pos = next;
  ctx.events.push({ type: 'AllyMoved', allyId: ally.id, from, to: next });
  return true;
}

/** Siempre pegado a ti: si se ha quedado a más de una casilla, vuelve (hasta dos pasos); si no hay camino, reaparece a tu lado. */
function mateFollow(ctx: Ctx, ally: Ally): void {
  const s = ctx.state;
  for (let step = 0; step < 2 && chebyshev(ally.pos, s.player.pos) > 1; step++) {
    const blocked = (q: Vec): boolean => !cellFree(s, q) || equals(q, ally.pos);
    const path = findPath(s.map, ally.pos, s.player.pos, blocked);
    const next = path?.[0];
    if (!next || !cellFree(s, next)) break;
    const from = ally.pos;
    ally.pos = next;
    ctx.events.push({ type: 'AllyMoved', allyId: ally.id, from, to: next });
  }
  if (chebyshev(ally.pos, s.player.pos) > 6) {
    const spot = freeCellsAround(s, s.player.pos, 2)[0];
    if (spot) {
      const from = ally.pos;
      ally.pos = spot;
      ctx.events.push({ type: 'AllyMoved', allyId: ally.id, from, to: spot });
    }
  }
}

/** Cuando el señuelo desaparece, los enemigos que lo rodeaban y no te ven pierden tu rastro. */
function loseTrack(ctx: Ctx, near: Vec): void {
  const s = ctx.state;
  for (const e of s.enemies) {
    if (e.alert === 0 || isBoss(e) || chebyshev(e.pos, near) > 10 || enemySees(s, e)) continue;
    e.alert = 0;
    e.lastSeen = null;
    e.tracking = false;
    ctx.events.push({ type: 'EnemyLostTrack', enemyId: e.id });
  }
}

/** Retira a los aliados caídos o que se agotan (tras contar la ronda). */
function reapAllies(ctx: Ctx, countDown: boolean): void {
  const s = ctx.state;
  const keep = [];
  for (const a of s.allies) {
    if (countDown && !a.companion) a.turns -= 1;
    if (a.hp > 0 && a.turns > 0) keep.push(a);
    else if (a.companion && s.companion) {
      // Tu compañero no muere: queda fuera de combate hasta que cruces la escalera.
      s.companion.hp = 0;
      s.companion.downed = true;
      ctx.events.push({ type: 'AllyDefeated', allyId: a.id });
      say(ctx, `${getAllyDef(a.kind)?.name ?? 'Tu compañero'} cae, pero no está muerto: se recuperará al cambiar de sector.`);
    } else {
      ctx.events.push({ type: 'AllyDefeated', allyId: a.id });
      say(ctx, a.hp > 0 ? `${getAllyDef(a.kind)?.name ?? 'Tu aliado'} se desvanece.` : `${getAllyDef(a.kind)?.name ?? 'Tu aliado'} cae.`);
      if (isDecoy(a.kind)) loseTrack(ctx, a.pos);
    }
  }
  s.allies = keep;
}

// ---------- Ataques anunciados ----------

/** Cruz centrada en `origin` (incluida): filas y columnas hasta `length`, deteniéndose en paredes. */
function crossCells(s: GameState, origin: Vec, length: number): Vec[] {
  const cells: Vec[] = [{ ...origin }];
  for (const d of DIRS) {
    for (let i = 1; i <= length; i++) {
      const c = { x: origin.x + d.x * i, y: origin.y + d.y * i };
      if (!inBounds(s.map, c) || !isWalkable(s.map, c)) break;
      cells.push(c);
    }
  }
  return cells;
}

// ---------- Habilidades de enemigos y jefes ----------

/** Dirección (8 vías) desde `a` hasta `b` si están alineados; null si no. */
function lineDir(a: Vec, b: Vec): Vec | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return null;
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return null;
  return { x: sign(dx), y: sign(dy) };
}

/** Casillas de una línea desde `origin` (sin incluirlo), hasta `length`, deteniéndose en paredes. */
function beamCells(s: GameState, origin: Vec, dir: Vec, length: number): Vec[] {
  const out: Vec[] = [];
  for (let i = 1; i <= length; i++) {
    const c = { x: origin.x + dir.x * i, y: origin.y + dir.y * i };
    if (!inBounds(s.map, c) || !isWalkable(s.map, c)) break;
    out.push(c);
  }
  return out;
}

/** Casilla libre junto al jugador a la que puede saltar el enemigo (la más cercana a él). */
function dashLanding(s: GameState, enemy: Enemy, range: number): Vec | null {
  let best: Vec | null = null;
  let bestD = Infinity;
  for (const d of DIRS8) {
    const c = { x: s.player.pos.x + d.x, y: s.player.pos.y + d.y };
    if (!cellFree(s, c) || !stepOk(s.map, s.player.pos, c)) continue;
    const dist = manhattan(c, enemy.pos);
    if (dist > range || dist >= bestD) continue;
    best = c;
    bestD = dist;
  }
  return best;
}

function skillReady(ctx: Ctx, enemy: Enemy, sk: SkillDef): boolean {
  const s = ctx.state;
  const p = s.player.pos;
  const dist = manhattan(enemy.pos, p);
  const los = (): boolean => mutualSight(s.map, enemy.pos, p, openDoors(s));
  const sh = sk.shape;
  switch (sh.kind) {
    case 'burst':
      return dist <= sh.radius && los(); // no golpea a través de las paredes
    case 'zone':
    case 'cross':
      return dist <= sh.range && los();
    case 'beam': {
      const d = lineDir(enemy.pos, p);
      return d !== null && chebyshev(enemy.pos, p) <= sh.length && los();
    }
    case 'shot':
      return chebyshev(enemy.pos, p) >= (sk.minDist ?? 1) && dist <= sh.range && los();
    case 'dash':
      return dist >= (sk.minDist ?? 2) && dist <= sh.range + 1 && dashLanding(s, enemy, sh.range) !== null;
    case 'summon': {
      const alive = s.enemies.filter((e) => e.kind === sh.enemy && e.hp > 0).length;
      return dist >= (sk.minDist ?? 1) && alive < sh.count;
    }
  }
}

/** Primera habilidad disponible (cooldown, fase y geometría) en orden de prioridad. */
function pickSkill(ctx: Ctx, enemy: Enemy, def: EnemyDef): SkillDef | null {
  for (const sk of def.skills ?? []) {
    if ((enemy.cooldowns[sk.id] ?? 0) > 0) continue;
    if ((sk.minPhase ?? 1) > Math.max(1, enemy.phase)) continue;
    if (skillReady(ctx, enemy, sk)) return sk;
  }
  return null;
}

/** ¿Está en la fase de furia de su jefe (si la tiene)? */
function isFrenzied(enemy: Enemy): boolean {
  const from = getEnemy(enemy.kind)?.boss?.frenzy;
  return from !== undefined && enemy.phase >= from;
}

function startTelegraph(ctx: Ctx, enemy: Enemy, sk: SkillDef, cells: Vec[], power: number): void {
  const tg: Telegraph = {
    id: `tg-${ctx.state.turn}-${enemy.id}`,
    ownerId: enemy.id,
    name: sk.name,
    cells,
    power,
    turns: isFrenzied(enemy) ? Math.max(1, sk.delay - 1) : sk.delay,
    inflict: sk.inflict ? { status: sk.inflict.status, turns: sk.inflict.turns } : undefined,
    fx: sk.pushPlayer || sk.pullPlayer || sk.drainKiro || sk.selfDestruct || sk.lifesteal || sk.fire ? { push: sk.pushPlayer, pull: sk.pullPlayer, drainKiro: sk.drainKiro, selfDestruct: sk.selfDestruct, lifesteal: sk.lifesteal, fire: sk.fire } : undefined,
  };
  ctx.state.telegraphs.push(tg);
  ctx.events.push({ type: 'TelegraphStarted', ownerId: enemy.id, cells, turns: sk.delay });
  say(ctx, `${enemyName(enemy)} prepara ${sk.name}: ¡apártate de las casillas marcadas!`);
}

/** Daño de una habilidad y el estado que deja; lo usan los ataques anunciados al liberarse y los disparos inmediatos. */
function hitPlayerWithSkill(ctx: Ctx, enemy: Enemy, name: string, power: number, inflict?: { status: StatusId; turns: number }, fx?: Telegraph['fx']): void {
  const p = ctx.state.player;
  if (tryDodge(ctx, enemy)) return;
  const factor = incomingFactor(ctx.state, enemy);
  const dmg = scaleDamage(calcDamage(power, 0, effectiveDefense(p)), factor);
  damagePlayer(ctx, dmg, enemy.id, factor);
  say(ctx, `${name} te alcanza (${dmg} de daño).${factorNote(factor, 'you')}`);
  if (inflict && ctx.state.status === 'playing') {
    applyStatus(p, inflict.status, inflict.turns);
    ctx.events.push({ type: 'StatusApplied', targetId: 'player', status: inflict.status, turns: inflict.turns });
    say(ctx, `${STATUS_NAMES[inflict.status] ?? inflict.status} (${inflict.turns} rondas).`);
  }
  if (fx?.lifesteal && enemy.hp > 0 && dmg > 0) {
    const healed = Math.min(enemy.maxHp - enemy.hp, Math.max(1, Math.round(dmg * fx.lifesteal)));
    if (healed > 0) {
      enemy.hp += healed;
      say(ctx, `${enemyName(enemy)} se alimenta de tu golpe y recupera ${healed} de vida.`);
    }
  }
  if (!fx || ctx.state.status !== 'playing') return;
  if (fx.drainKiro && p.kiro > 0) {
    const lost = Math.min(fx.drainKiro, p.kiro);
    p.kiro -= lost;
    ctx.events.push({ type: 'KiroSpent', amount: lost });
    say(ctx, `Te roban ${lost} de kiro.`);
  }
  if (fx.push) shovePlayer(ctx, enemy, 'push', fx.push);
  if (fx.pull) shovePlayer(ctx, enemy, 'pull', fx.pull);
}

/** Empuja al jugador lejos del enemigo, o lo arrastra hasta quedar pegado a él. Chocar al ser empujado hace daño extra. */
function shovePlayer(ctx: Ctx, enemy: Enemy, mode: 'push' | 'pull', steps: number): void {
  const s = ctx.state;
  const p = s.player;
  const origin = p.pos;
  for (let i = 0; i < steps; i++) {
    const dir = mode === 'push' ? pushDir(enemy.pos, p.pos) : pushDir(p.pos, enemy.pos);
    const next = { x: p.pos.x + dir.x, y: p.pos.y + dir.y };
    if (mode === 'pull' && chebyshev(p.pos, enemy.pos) <= 1) break;
    if (!cellFree(s, next) || !stepOk(s.map, p.pos, next)) {
      if (mode === 'push') {
        damagePlayer(ctx, BALANCE.slamDamage, enemy.id);
        say(ctx, `Te estrellas contra el obstáculo (${BALANCE.slamDamage} de daño).`);
      }
      break;
    }
    p.pos = next;
  }
  if (!equals(origin, p.pos)) {
    ctx.events.push({ type: 'PlayerShoved', from: origin, to: p.pos });
    say(ctx, mode === 'push' ? 'Sales despedido.' : 'El hilo te arrastra hacia él.');
  }
}

/** Cuenta atrás de un ataque anunciado; al llegar a 0 se libera y daña a quien siga dentro. */
function processTelegraph(ctx: Ctx, enemy: Enemy, tg: Telegraph): void {
  tg.turns -= 1;
  if (tg.turns > 0) return;
  const s = ctx.state;
  s.telegraphs = s.telegraphs.filter((t) => t !== tg);
  const hit = tg.cells.some((c) => equals(c, s.player.pos));
  ctx.events.push({ type: 'TelegraphReleased', ownerId: enemy.id, cells: tg.cells, hit });
  // Tus aliados (clones, tronco...) que estén dentro también reciben el golpe.
  for (const ally of s.allies) {
    if (ally.hp <= 0 || !tg.cells.some((c) => equals(c, ally.pos))) continue;
    const dmg = calcDamage(tg.power, 0, ally.defense ?? 0);
    ally.hp -= dmg;
    ctx.events.push({ type: 'DamageApplied', targetId: ally.id, amount: dmg, source: enemy.id });
    say(ctx, `${tg.name} alcanza a ${getAllyDef(ally.kind)?.name ?? 'tu aliado'} (${dmg} de daño).`);
  }
  if (hit) hitPlayerWithSkill(ctx, enemy, tg.name, tg.power, tg.inflict, tg.fx);
  else say(ctx, `${tg.name} estalla en el vacío: lo esquivaste.`);
  if (tg.fx?.fire) igniteArea(ctx, tg.cells);
  if (tg.fx?.selfDestruct) enemy.hp = 0;
}

/** Usa una habilidad (la geometría ya se comprobó). Devuelve true si gastó la acción. */
function useSkill(ctx: Ctx, enemy: Enemy, def: EnemyDef, sk: SkillDef): void {
  const s = ctx.state;
  const p = s.player.pos;
  const power = sk.power + (enemy.power - def.power); // los enemigos de sectores hondos pegan algo más fuerte
  enemy.cooldowns[sk.id] = sk.cooldown;
  const sh = sk.shape;
  const announce = (cells: Vec[]): void => {
    if (sk.delay > 0) {
      startTelegraph(ctx, enemy, sk, cells, power);
    } else {
      ctx.events.push({ type: 'EnemySkill', enemyId: enemy.id, skillId: sk.id, from: enemy.pos, to: p });
      if (cells.some((c) => equals(c, p))) hitPlayerWithSkill(ctx, enemy, sk.name, power, sk.inflict);
    }
  };
  switch (sh.kind) {
    case 'burst':
      announce(diamond(s, enemy.pos, sh.radius, true).filter((c) => !equals(c, enemy.pos)));
      return;
    case 'zone':
      announce(diamond(s, p, sh.radius, false));
      return;
    case 'cross':
      announce(crossCells(s, p, sh.length));
      return;
    case 'beam': {
      const d = lineDir(enemy.pos, p) as Vec;
      announce(beamCells(s, enemy.pos, d, sh.length));
      return;
    }
    case 'shot':
      ctx.events.push({ type: 'EnemySkill', enemyId: enemy.id, skillId: sk.id, from: enemy.pos, to: p });
      say(ctx, `${enemyName(enemy)} ${sk.flavor ?? `usa ${sk.name}`}.`);
      hitPlayerWithSkill(ctx, enemy, sk.name, power, sk.inflict);
      return;
    case 'dash': {
      const dest = dashLanding(s, enemy, sh.range);
      if (!dest) return;
      const from = enemy.pos;
      enemy.pos = dest;
      ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: dest });
      ctx.events.push({ type: 'EnemySkill', enemyId: enemy.id, skillId: sk.id, from, to: dest });
      say(ctx, `${enemyName(enemy)} ${sk.flavor ?? `usa ${sk.name}`}.`);
      return;
    }
    case 'summon':
      summonEnemies(ctx, enemy, sh.enemy, sh.count, `${enemyName(enemy)} usa ${sk.name}: ${sh.count} ${ENEMIES[sh.enemy]?.name ?? 'aliados'} aparecen.`);
      return;
  }
}

function enemyStep(ctx: Ctx, enemy: Enemy, def: EnemyDef, sees: boolean): StepResult {
  const s = ctx.state;
  const p = s.player;
  const dist = manhattan(enemy.pos, p.pos);

  const hit = (verb: string): StepResult => {
    if (tryDodge(ctx, enemy)) return 'attacked';
    const factor = incomingFactor(s, enemy);
    const dmg = scaleDamage(calcDamage(enemy.power, 0, effectiveDefense(p)), factor);
    damagePlayer(ctx, dmg, enemy.id, factor);
    say(ctx, `${enemyName(enemy)} ${verb} (${dmg} de daño).${factorNote(factor, 'you')}`);
    // Armadura de Trueno (Raizō): una descarga contra quien te golpea cuerpo a cuerpo.
    if (hasPassive(p, 'armadura_de_trueno') && s.status === 'playing' && enemy.hp > 0 && chebyshev(enemy.pos, p.pos) <= 1) {
      const zap = 2 + Math.floor(p.level / 3);
      damageEnemy(ctx, enemy, zap, 'descarga');
      say(ctx, `Tu armadura descarga un trueno contra ${enemyName(enemy)} (${zap} de daño).`);
    }
    const thorns = getMod(p.equipment.armor)?.thorns;
    if (thorns && s.status === 'playing' && enemy.hp > 0 && chebyshev(enemy.pos, p.pos) <= 1) {
      damageEnemy(ctx, enemy, thorns, 'espinas');
      say(ctx, `Tus espinas hieren a ${enemyName(enemy)} (${thorns} de daño).`);
    }
    return 'attacked';
  };

  if (sees) {
    const skill = pickSkill(ctx, enemy, def);
    if (skill) {
      useSkill(ctx, enemy, def, skill);
      return skill.shape.kind === 'dash' ? 'moved' : 'attacked';
    }
    if (def.behavior === 'ranged') {
      const range = def.range ?? 5;
      const keepAway = def.keepAway ?? 2;
      if (dist <= keepAway) {
        // Retrocede a la vecina libre que más lo aleje (orden fijo de DIRS: desempate determinista).
        let best: Vec | null = null;
        let bestD = dist;
        for (const d of DIRS8) {
          const n = { x: enemy.pos.x + d.x, y: enemy.pos.y + d.y };
          if (!enemyCanEnter(s, enemy, n) || !stepOk(s.map, enemy.pos, n)) continue;
          const nd = manhattan(n, p.pos);
          if (nd > bestD) {
            best = n;
            bestD = nd;
          }
        }
        if (best) {
          const from = enemy.pos;
          enemy.pos = best;
          ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: best });
          return 'moved';
        }
      }
      if (dist <= range && mutualSight(s.map, enemy.pos, p.pos, openDoors(s))) return hit('te dispara');
    } else if (adjacent(s.map, enemy.pos, p.pos)) {
      return hit('te golpea');
    }
  }

  // Si no estás a su alcance pero un aliado tuyo sí, se ensaña con él.
  if ((def.behavior === 'melee' || def.behavior === 'boss') && !adjacent(s.map, enemy.pos, p.pos)) {
    const friend = s.allies.find((a) => adjacent(s.map, enemy.pos, a.pos));
    if (friend) {
      const dmg = calcDamage(enemy.power, 0, friend.defense ?? 0);
      friend.hp -= dmg;
      ctx.events.push({ type: 'DamageApplied', targetId: friend.id, amount: dmg, source: enemy.id });
      say(ctx, `${enemyName(enemy)} golpea a ${getAllyDef(friend.kind)?.name ?? 'tu aliado'} (${dmg} de daño).`);
      return 'attacked';
    }
  }

  if (enemy.aggroRange === 0) return 'none'; // centinela: ataca a quien tiene al lado pero no se mueve
  if (enemy.statuses.some((st) => st.id === 'atado')) return 'none'; // inmovilizado
  if (def.boss?.slowApproach && s.turn % 2 !== 0) return 'none'; // algunos jefes avanzan despacio
  // Sin verte, va a donde te vio por última vez; al llegar sigue tu rastro hasta donde estés, aunque sea tras una puerta.
  let goal = sees ? p.pos : enemy.lastSeen;
  if (!sees && goal !== null && equals(goal, enemy.pos)) enemy.tracking = true;
  const tracking = !sees && enemy.tracking;
  if (tracking) goal = p.pos;
  if (!goal || equals(goal, enemy.pos)) return 'none';
  const blocked = (q: Vec): boolean => !enemyCanEnter(s, enemy, q);
  const path = findPath(s.map, enemy.pos, goal, blocked);
  if (!path || path.length > (tracking ? BALANCE.scentRange : BALANCE.chaseLimit)) return 'none';
  const next = path[0];
  // La meta del camino no cuenta como bloqueada: si ahí hay otro enemigo, un aliado, un cofre o tú, no se entra (dos enemigos no comparten casilla).
  if (equals(next, p.pos) || !enemyCanEnter(s, enemy, next)) return 'none';
  const from = enemy.pos;
  enemy.pos = next;
  ctx.events.push({ type: 'EnemyMoved', enemyId: enemy.id, from, to: next });
  return 'moved';
}

function enemyAct(ctx: Ctx, enemy: Enemy, index: number): void {
  const def = getEnemy(enemy.kind);
  if (!def || def.passive) return;
  if (enemy.statuses.some((st) => st.id === 'aturdido') && !isBoss(enemy)) {
    if (cancelTelegraphs(ctx, enemy.id)) say(ctx, `${enemyName(enemy)} se interrumpe: su ataque se deshace.`);
    else say(ctx, `${enemyName(enemy)} está aturdido y pierde su acción.`);
    return;
  }
  const frenzy = isFrenzied(enemy);
  for (const k of Object.keys(enemy.cooldowns)) if (enemy.cooldowns[k] > 0) enemy.cooldowns[k] -= frenzy && k !== 'kawarimi' ? Math.min(2, enemy.cooldowns[k]) : 1;
  // Un ataque anunciado ocupa toda su acción hasta liberarse.
  const charging = ctx.state.telegraphs.find((t) => t.ownerId === enemy.id);
  if (charging) {
    processTelegraph(ctx, enemy, charging);
    return;
  }
  // Un tronco señuelo atrae a los enemigos alertados que no están pegados a ti.
  if (lureStep(ctx, enemy, def)) return;
  // Percepción: te nota si te ve (distancia, línea de visión, arbustos y puertas). Al perderte, sigue alerta unas rondas.
  const sees = enemySees(ctx.state, enemy);
  enemy.unseen = !sees;
  if (sees) {
    if (enemy.alert === 0) {
      noticePlayer(ctx, enemy);
      say(ctx, `${enemyName(enemy)} te ha visto.`);
    }
    enemy.alert = BALANCE.alertTurns;
    enemy.lastSeen = { ...ctx.state.player.pos };
    enemy.tracking = false;
  }
  if (enemy.alert === 0) return; // no sabe de ti: permanece quieto
  // Los lentos actúan una de cada N rondas; el índice escalona a los de la misma clase (determinista).
  if (def.actEvery > 1 && (ctx.state.turn + index) % def.actEvery !== 0) return;
  if (enemy.statuses.some((st) => st.id === 'ralentizado') && (ctx.state.turn + index) % 2 !== 0) return;
  let progressed = false;
  for (let n = 0; n < def.actionsPerTurn + (frenzy ? 1 : 0); n++) {
    const r = enemyStep(ctx, enemy, def, sees);
    if (r !== 'none') progressed = true;
    if (r !== 'moved') break;
  }
  // Sin verte, su alerta solo se agota cuando sigue tu rastro o ya no avanza hacia ti (no hay camino): así llegan de lejos.
  if (!sees && enemy.alert > 0 && (enemy.tracking || !progressed)) {
    enemy.alert -= 1;
    if (enemy.alert === 0) {
      enemy.lastSeen = null;
      enemy.tracking = false;
      ctx.events.push({ type: 'EnemyLostTrack', enemyId: enemy.id });
    }
  }
}

function updateExplored(state: GameState): void {
  for (const i of visibleCells(state)) state.explored[i] = true;
}

/** Las órdenes al compañero y el baúl no gastan turno (dar y quitar cosas solo es gratis en la aldea: fuera cuesta una ronda). */
function isFreeCompanionCommand(s: GameState, cmd: Command): boolean {
  switch (cmd.type) {
    case 'CompanionOrder':
    case 'ChestPut':
    case 'ChestTake':
      return true;
    case 'CompanionGive':
    case 'CompanionTake':
      return atBase(s);
    default:
      return false;
  }
}

/**
 * Punto de entrada del motor. Es puro: no modifica `state`; devuelve un estado nuevo.
 * Si la acción es inválida devuelve el mismo objeto `state`, sin eventos y sin consumir turno.
 */
export function applyCommand(state: GameState, cmd: Command): CommandResult {
  const reason = validateCommand(state, cmd);
  if (reason) return { ok: false, reason, message: REASON_TEXT[reason], state, events: [] };

  // Hablar con un maestro, un altar... es una acción libre: no gasta turno ni activa a los enemigos.
  if (cmd.type === 'Interact') {
    const npc = npcAt(state, cmd.target);
    const def = npc ? getNpc(npc.kind) : undefined;
    if (npc && def) {
      const id = npc.used ? def.afterId : def.introId;
      const events: GameEvent[] = [{ type: 'NpcTalked', npcId: npc.id }];
      // Los PNJ de la aldea se presentan una sola vez; después se abre directamente su menú.
      if (!(def.reusable && state.seenDialogues.includes(id))) events.push({ type: 'Dialogue', id });
      return { ok: true, state, events };
    }
    if (npc?.kind === FORGE_KIND || npc?.kind === MERCHANT_KIND || npc?.kind === ENCHANTER_KIND || npc?.kind === ALCHEMIST_KIND || npc?.kind === VILLAGE_NPCS.baul) return { ok: true, state, events: [{ type: 'NpcTalked', npcId: npc.id }] };
  }

  const ctx: Ctx = { state: structuredClone(state), events: [] };
  const s = ctx.state;

  // Elegir la afinidad de recompensa es una decisión libre: no gasta turno ni activa a los enemigos.
  if (cmd.type === 'ChooseAffinity' || cmd.type === 'Pick' || isFreeCompanionCommand(state, cmd)) {
    resolvePlayerAction(ctx, cmd);
    updateExplored(s);
    return { ok: true, state: s, events: ctx.events };
  }

  const startPos = s.player.pos;
  resolvePlayerAction(ctx, cmd); // pasos 4-5
  if (s.status === 'playing') pickUp(ctx, !equals(startPos, s.player.pos));
  reapDead(ctx);
  if (s.status === 'playing') {
    runAllies(ctx); // tus aliados actúan tras ti y antes que los enemigos
    reapDead(ctx);
  }

  if (s.status === 'playing') {
    // paso 6: estados del jugador
    tickStatuses(ctx, s.player, 'player');
    if (s.player.hp <= 0) {
      s.stats.defeatedBy = 'quemadura';
      defeatPlayer(ctx);
    }
    // Si la levitación se acaba sobre el vacío, caes.
    if (s.status === 'playing' && terrainAt(s.map, s.player.pos) === 'chasm' && !isLevitating(s.player)) {
      say(ctx, 'La levitación se disipa...');
      fallDown(ctx);
    }
    if (s.status === 'playing' && cmd.type !== 'Search') passiveDiscovery(ctx);
    // Regeneración natural lenta (la ronda que acaba es la número turn + 1).
    if (s.status === 'playing' && (s.turn + 1) % BALANCE.hpRegenEvery === 0 && s.player.hp < s.player.maxHp) {
      s.player.hp += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
    }
    if (s.status === 'playing' && hasPassive(s.player, 'marea_viva') && (s.turn + 1) % 4 === 0 && s.player.hp < s.player.maxHp) {
      s.player.hp += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
    }
    // Bosque Vivo (Sōjirō): 1 de vida cada 3 rondas. Modo Ermitaño (Kōzan): 1 de kiro cada 3 rondas.
    if (s.status === 'playing' && hasPassive(s.player, 'bosque_vivo') && (s.turn + 1) % 3 === 0 && s.player.hp < s.player.maxHp) {
      s.player.hp += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
    }
    if (s.status === 'playing' && hasPassive(s.player, 'modo_ermitano') && (s.turn + 1) % 3 === 0 && s.player.kiro < s.player.maxKiro) {
      s.player.kiro += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'kiro' });
    }
    const armorMod = getMod(s.player.equipment.armor);
    if (s.status === 'playing' && armorMod?.regenEvery && (s.turn + 1) % armorMod.regenEvery === 0 && s.player.hp < s.player.maxHp) {
      s.player.hp += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
    }
    const worn = wornEffects(s.player.equipment);
    if (s.status === 'playing' && worn.regenEvery && (s.turn + 1) % worn.regenEvery === 0 && s.player.hp < s.player.maxHp) {
      s.player.hp += 1;
      ctx.events.push({ type: 'HealApplied', amount: 1, resource: 'hp' });
    }
    if (s.status === 'playing' && worn.drainEvery && (s.turn + 1) % worn.drainEvery === 0 && s.player.hp > 1) {
      s.player.hp -= 1;
      s.stats.damageTaken += 1;
      ctx.events.push({ type: 'DamageApplied', targetId: 'player', amount: 1, source: 'maldicion' });
      say(ctx, 'La maldición de tu joya te drena 1 de vida.');
    }
    tickWear(ctx);
    // El kiro también vuelve solo, más deprisa que la vida.
    if (s.status === 'playing' && !armorMod?.noKiroRegen && (s.turn + 1) % BALANCE.kiroRegenEvery === 0 && s.player.kiro < s.player.maxKiro) {
      const gain = Math.min(1 + (armorMod?.kiroRegenBonus ?? 0) + (worn.kiroRegenBonus ?? 0), s.player.maxKiro - s.player.kiro);
      s.player.kiro += gain;
      ctx.events.push({ type: 'HealApplied', amount: gain, resource: 'kiro' });
    }
  }

  if (s.status === 'playing' && !ctx.fell) {
    // paso 7: enemigos vivos, en orden determinista (orden de la lista)
    s.enemies.forEach((enemy, index) => {
      if (s.status !== 'playing' || enemy.hp <= 0) return;
      enemyAct(ctx, enemy, index);
    });
  }

  if (s.status === 'playing') {
    // paso 8: estados de enemigos y duración de barreras
    for (const enemy of s.enemies) tickStatuses(ctx, enemy, enemy.id);
    s.barriers = s.barriers.map((b) => ({ ...b, turns: b.turns - 1 })).filter((b) => b.turns > 0);
    tickHazards(ctx);
    reapAllies(ctx, true);
    reapDead(ctx);
  }

  // Con mundo, caer no acaba la partida: despiertas en la aldea (el checkpoint).
  if (s.world && s.status === 'lost') wakeInVillage(ctx);
  s.turn += 1; // paso 9
  updateExplored(s);
  return { ok: true, state: s, events: ctx.events };
}

// ---------- Modo debug ----------

/**
 * Acciones del modo debug (`?debug`): atajos para probar el juego (saltar a cualquier sector, darte todo, ser invulnerable...).
 * Marcan la partida (`state.debug`) y, como `applyCommand`, no modifican el estado de entrada.
 */
export function applyDebug(state: GameState, action: DebugAction): { state: GameState; events: GameEvent[] } {
  const ctx: Ctx = { state: structuredClone(state), events: [] };
  const s = ctx.state;
  const p = s.player;
  s.debug ??= { god: false };
  switch (action.kind) {
    case 'enable':
      say(ctx, '[debug] Modo debug activado: esta partida ya no se guarda.');
      break;
    case 'heal':
      p.hp = p.maxHp;
      p.kiro = p.maxKiro;
      p.statuses = [];
      say(ctx, '[debug] Vida y kiro al máximo.');
      break;
    case 'god':
      s.debug.god = action.on;
      say(ctx, action.on ? '[debug] Invulnerable.' : '[debug] Vuelves a ser vulnerable.');
      break;
    case 'levels':
      for (let i = 0; i < action.amount; i++) levelUp(ctx);
      break;
    case 'riches':
      p.coins += 500;
      p.shards += 50;
      say(ctx, '[debug] +500 monedas y +50 esquirlas.');
      break;
    case 'strength':
      p.strength += 2;
      say(ctx, '[debug] +2 de Fuerza.');
      break;
    case 'keys':
      p.keys = ['llave_hierro', 'llave_laca'];
      say(ctx, '[debug] Llaves de hierro y de laca.');
      break;
    case 'giveAll': {
      const add = (list: string[], ids: readonly string[]): void => {
        for (const id of ids) if (!list.includes(id)) list.push(id);
      };
      add(p.weapons, Object.keys(WEAPONS));
      add(p.armors, Object.keys(EQUIPMENT).filter((id) => EQUIPMENT[id].slot === 'armor'));
      add(p.trinkets, ALL_TRINKET_IDS);
      add(p.identified, [...Object.keys(WEAPONS), ...Object.keys(EQUIPMENT), ...ALL_TRINKET_IDS]);
      for (const id of Object.keys(POTIONS)) {
        p.inventory[`pocion:${id}`] = Math.max(p.inventory[`pocion:${id}`] ?? 0, 3);
        add(p.known, [`pocion:${id}`]);
      }
      for (const id of Object.keys(SCROLLS)) {
        p.inventory[`pergamino:${id}`] = Math.max(p.inventory[`pergamino:${id}`] ?? 0, 3);
        add(p.known, [`pergamino:${id}`]);
      }
      for (const id of Object.keys(THROWABLES)) p.inventory[id] = Math.max(p.inventory[id] ?? 0, 15);
      say(ctx, '[debug] Todo el equipo, pociones, pergaminos y arrojadizas.');
      break;
    }
    case 'allTechniques': {
      if (!p.affinity2) p.affinity2 = AFFINITIES.find((a) => a !== p.affinity) ?? null;
      const mine = affinitiesOf(p);
      for (const def of Object.values(TECHNIQUES)) {
        const ok = def.fusion ? def.fusion.every((a) => mine.includes(a)) : def.affinity === null || mine.includes(def.affinity);
        if (ok && !p.techniques.includes(def.id) && !p.grimoire.includes(def.id)) p.grimoire.push(def.id);
      }
      say(ctx, '[debug] Todas las técnicas de tus dos afinidades, en el grimorio (Tab → Técnicas).');
      break;
    }
    case 'unlockZones': {
      const w = s.world;
      if (w) {
        w.unlocked = ZONES.map((z) => z.id);
        refreshVillage(ctx);
        say(ctx, '[debug] Todas las zonas abiertas en el cartel.');
      }
      break;
    }
    case 'unlockHeroes': {
      const w = s.world;
      if (w) {
        for (const a of HERO_IDS) if (a !== p.hero && !w.heroes.includes(a)) w.heroes.push(a);
        refreshInn(ctx);
        say(ctx, '[debug] Todos los shinobi esperan en la posada.');
      }
      break;
    }
    case 'goto': {
      const w = s.world;
      if (!w) break;
      if (action.zone === null) {
        returnToVillage(ctx);
        break;
      }
      const z = getZone(action.zone);
      if (!z) break;
      const floor = Math.min(z.last, Math.max(z.first, action.floor ?? z.first));
      if (!w.unlocked.includes(z.id)) w.unlocked.push(z.id);
      w.zone = z.id;
      s.maxFloor = z.last;
      s.floor = floor - 1;
      ctx.events.push({ type: 'ZoneEntered', zone: z.id });
      descend(ctx);
      break;
    }
    case 'clearEnemies':
      s.enemies = s.enemies.filter(isBoss);
      s.telegraphs = [];
      say(ctx, '[debug] Enemigos del sector retirados (el jefe se queda).');
      break;
    case 'killBoss': {
      const boss = s.enemies.find(isBoss);
      if (boss) {
        damageEnemy(ctx, boss, boss.maxHp * 10, 'debug');
        reapDead(ctx);
      }
      break;
    }
    case 'reveal':
      s.explored.fill(true);
      say(ctx, '[debug] Mapa revelado.');
      break;
  }
  updateExplored(s);
  return { state: s, events: ctx.events };
}
