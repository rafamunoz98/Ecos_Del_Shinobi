// Tipos del núcleo. Todo el estado es serializable (JSON plano): sin Set, Map ni instancias de Phaser.

import type { PassiveId } from '../content/characters';
import type { EchoRecord } from '../content/echo';

export interface Vec {
  readonly x: number;
  readonly y: number;
}

/**
 * bush: arbusto (transitable, tapa la visión y esconde); door: puerta (transitable, tapa la visión salvo que alguien esté en ella);
 * locked: puerta con candado de una cámara sellada (no se puede cruzar ni ver a través; se abre con la llave de hierro y pasa a ser 'door').
 */
export type TerrainKind =
  | 'floor'
  | 'wall'
  | 'exit'
  | 'bush'
  | 'door'
  | 'locked'
  /** Precipicio: se puede pisar, pero sin levitar caes al sector de abajo (y te haces mucho daño). */
  | 'chasm'
  /** Zarzal reseco: intransitable, deja ver a través y arde con facilidad. */
  | 'thorns'
  /** Muro agrietado: como una pared, pero se derrumba con una explosión. */
  | 'cracked'
  /** Pared que esconde una puerta: se descubre buscando (acción «Buscar»). */
  | 'secret';

export interface GameMap {
  readonly width: number;
  readonly height: number;
  /** Fila a fila: índice = y * width + x */
  readonly tiles: TerrainKind[];
}

export type Affinity = 'ascua' | 'marea' | 'vendaval' | 'piedra' | 'rayo';
/** Los once personajes que se desbloquean durante la expedición (Hito 9.4). */
export type NewHeroId = 'gondai' | 'raizo' | 'hanae' | 'kozan' | 'haruki' | 'kagetora' | 'sojiro' | 'sota' | 'hisoka' | 'kaien' | 'senri';
/** Personajes jugables: los cinco originales (su id coincide con la afinidad con la que nacen) y los nuevos. La afinidad de cada uno está en `content/heroes`. */
export type HeroId = Affinity | NewHeroId;
export type StatusId =
  | 'quemadura'
  | 'aturdido'
  | 'protegido'
  | 'veneno'
  | 'ralentizado'
  | 'atado'
  | 'vulnerable'
  | 'regeneracion'
  | 'potenciado'
  | 'sigilo'
  | 'ceguera'
  | 'levitando'
  | 'despertar';
export type EquipSlot = 'weapon' | 'armor' | 'ring' | 'pendant';

export interface StatusEffect {
  id: StatusId;
  turns: number;
}

/** Destino de un Eco Primordial vencido (Hito 8.4): sellado en el protagonista, en un compañero o liberado. */
export type EcoFate = { fate: 'self' } | { fate: 'mate'; hero: HeroId } | { fate: 'freed' };

export interface Player {
  pos: Vec;
  hp: number;
  maxHp: number;
  kiro: number;
  maxKiro: number;
  /** Poder base; el arma suma su bonificación (ver combat.effectivePower). */
  power: number;
  /** Defensa base; la vestimenta y el estado "protegido" suman (ver combat.effectiveDefense). */
  defense: number;
  /** Fuerza: cada arma exige un mínimo para poder empuñarla (ver content/weapons). Sube con la Poción de Fuerza (una por jefe). */
  strength: number;
  level: number;
  xp: number;
  /** Afinidad de nacimiento (el elemento): la del personaje elegido, ver `hero`. */
  affinity: Affinity;
  /** Personaje elegido (ver content/heroes): decide aspecto, estadísticas, pasiva y kit. Los cinco originales usan su afinidad como id. */
  hero: HeroId;
  /** Pasiva del personaje elegido (ver content/characters). Las pruebas la dejan en null para medir las reglas base. */
  passive: PassiveId | null;
  /** Sello de Vida (Hanae): el sector en que ya se usó su rescate (una vez por sector). */
  lifeSealFloor?: number;
  /** Segunda afinidad: se aprende como recompensa del primer jefe (null hasta entonces). */
  affinity2: Affinity | null;
  /** Nivel de maestría de la segunda afinidad: empieza en 1 (su técnica más básica) y sube con cada nivel del jugador. */
  tier2: number;
  /** Técnicas equipadas (hasta BALANCE.techniqueSlots). */
  techniques: string[];
  /** Técnicas conocidas que no están equipadas (cambiar una por otra gasta un turno). */
  grimoire: string[];
  /** Ecos Primordiales vencidos y qué se hizo con cada uno (id de `content/ecos`). Ausente = ninguno. */
  ecos?: Record<string, EcoFate>;
  /** Armas cuerpo a cuerpo que posee (la equipada es equipment.weapon). Un id puede llevar modificador: «hoja_afilada~llama». */
  weapons: string[];
  /** Vestimentas que posee (la puesta es equipment.armor). */
  armors: string[];
  /** Joyas (anillos y colgantes) que posee, puestas o no. Una maldita purificada lleva el sufijo «~limpio». */
  trinkets: string[];
  /** Ids de equipo ya identificados (se equiparon alguna vez, o los reveló un pergamino). Los demás se ven como «(?)». */
  identified: string[];
  /** Rondas que llevas puesta cada pieza de equipo sin identificar (al llegar a BALANCE.identifyTurns se descubre). */
  wear: Record<string, number>;
  /** Pociones y pergaminos cuyo efecto conoces: «pocion:sanacion», «pergamino:mapa». */
  known: string[];
  /** Notas de lore encontradas (ids de content/story). */
  notes: string[];
  /** Reliquias ganadas en la expedición (p. ej. el sello antiguo de Sōkan). */
  relics: string[];
  /** Consumibles, arrojadizas y materiales: id → cantidad. Ocupan huecos (ver core/inventory). */
  inventory: Record<string, number>;
  /** Mejoras de bolsas compradas (id de content/bags → nivel). Ausente = ninguna. */
  bags?: Record<string, number>;
  /** Monedas y esquirlas de campana (pagan las mejoras de la forja). */
  coins: number;
  shards: number;
  /** Llaves que lleva (ids de content/items KEYS). Se deshacen al cambiar de sector. */
  keys: string[];
  /** Nivel de mejora de cada arma (forja): id de arma → nivel. Ausente = 0. */
  weaponLevels: Record<string, number>;
  equipment: Record<EquipSlot, string | null>;
  statuses: StatusEffect[];
}

/** Aliado invocado (clon de sombra, sapo...): lucha contra los enemigos unas rondas y desaparece. */
export interface Ally {
  id: string;
  kind: string;
  pos: Vec;
  hp: number;
  maxHp: number;
  power: number;
  /** Rondas que le quedan. */
  turns: number;
  /** Tu compañero: no se agota con las rondas, y al caer solo queda fuera de combate hasta el siguiente sector. */
  companion?: boolean;
  /** Defensa que resta a cada golpe que recibe (el compañero la saca de su equipo). */
  defense?: number;
  /** Rondas que le quedan de «protegido» (+defensa): solo el compañero. */
  guard?: number;
}

/** Cuándo ataca el compañero: siempre que haya enemigos cerca, nunca, o solo cuando tú atacas. */
export type CompanionEngage = 'auto' | 'passive' | 'assist';
/** Con qué ataca: técnicas mientras tenga kiro, solo cuerpo a cuerpo y arrojadizas, o lo que convenga. */
export type CompanionStyle = 'tecnicas' | 'fisico' | 'mixto';

/** Las órdenes que le das al compañero (valen para todos los sectores hasta que las cambies). */
export interface CompanionOrders {
  engage: CompanionEngage;
  style: CompanionStyle;
}

/** El compañero de la expedición: quién es y su estado, sus órdenes y todo lo que lleva encima. */
export interface CompanionRecord {
  /** Personaje compañero (ver `Player.hero`). */
  hero: HeroId;
  /** Vida con la que dejó el último sector (la de reaparecer se calcula con tu nivel). */
  hp: number;
  /** Kiro actual. */
  kiro: number;
  /** Cayó en combate: vuelve al siguiente sector con la mitad de su vida. */
  downed: boolean;
  orders: CompanionOrders;
  /** Arma, vestimenta, anillo y colgante que lleva puestos. */
  equipment: Record<EquipSlot, string | null>;
  /** Pociones de sanación y de kiro que se bebe solo (id → cantidad). */
  bag: Record<string, number>;
  /** Arrojadizas que lanza (id → cantidad); las que caen al suelo vuelven aquí si las recoges tú. */
  quiver: Record<string, number>;
}

/** El baúl de la aldea: guarda equipo y objetos entre expediciones. */
export interface VillageChest {
  weapons: string[];
  armors: string[];
  trinkets: string[];
  /** Pociones, pergaminos y arrojadizas (id → cantidad). */
  items: Record<string, number>;
}

export interface Enemy {
  id: string;
  kind: string;
  pos: Vec;
  hp: number;
  maxHp: number;
  power: number;
  defense: number;
  /** Distancia máxima a la que puede notar al jugador (con línea de visión). */
  aggroRange: number;
  /** Rondas de alerta que le quedan (0 = no sabe de ti). Mientras sea >0 te persigue. */
  alert: number;
  /** Estaba alerta pero, la última vez que actuó, no te veía (iba tras tu rastro): el primer golpe que recibe es furtivo. Se borra al recibir daño o verte. */
  unseen?: boolean;
  /** Última posición donde te vio. */
  lastSeen: Vec | null;
  /** Ya llegó a ese punto sin verte: ahora sigue tu rastro (tu posición real) mientras le dure la alerta. */
  tracking: boolean;
  statuses: StatusEffect[];
  /** Afinidad del enemigo (null = neutral): decide si tus técnicas le hacen más o menos daño y cuánto daño te hace a ti. */
  affinity: Affinity | null;
  /** Fase de combate de un jefe (1-3); 0 en enemigos normales. */
  phase: number;
  /** Armas arrojadizas clavadas en él (id → cantidad); caen al suelo cuando muere. */
  stuck: Record<string, number>;
  /** Las que clavó tu compañero: al caer vuelven al suelo marcadas como suyas (si las recoges, regresan a su carcaj). */
  stuckMate?: Record<string, number>;
  /** Rondas que le faltan para volver a usar cada habilidad (id de habilidad → rondas). */
  cooldowns: Record<string, number>;
}

/** Ataque anunciado: las casillas se marcan y se liberan cuando `turns` llega a 0 (hay tiempo de apartarse o interrumpirlo). */
export interface Telegraph {
  id: string;
  ownerId: string;
  /** Nombre del ataque (para el registro). */
  name: string;
  cells: Vec[];
  power: number;
  /** Rondas que faltan para liberarse. */
  turns: number;
  /** Estado que deja en el jugador si lo alcanza. */
  inflict?: { status: StatusId; turns: number };
  /** Efectos extra de la habilidad: empujar o atraer al jugador, robarle kiro, o que su dueño muera al liberarla. */
  fx?: { push?: number; pull?: number; drainKiro?: number; selfDestruct?: boolean; lifesteal?: number; fire?: boolean };
}

/** Personaje no jugador o evento fijo en el mapa (maestra, altar...). Bloquea el paso como un cofre. */
export interface Npc {
  id: string;
  kind: string;
  pos: Vec;
  /** Ya se eligió una opción: no ofrece más. */
  used: boolean;
  /** Solo el mercader: lo que vende. */
  stock?: Offer[];
  /** Solo los altares: ids de las opciones que ofrece (un subconjunto sorteado de su lista). */
  offer?: string[];
}

/** Artículo de la tienda. El equipo y los objetos de la tienda se entregan ya identificados. */
export interface Offer {
  id: string;
  itemId: string;
  count: number;
  price: number;
  sold: boolean;
}

/** Pergamino de lore en el suelo; se recoge al pisarlo. */
export interface Scroll {
  id: string;
  pos: Vec;
  noteId: string;
}

/** Contadores de la expedición para el resumen final. */
export interface RunStats {
  kills: number;
  chestsOpened: number;
  damageDealt: number;
  damageTaken: number;
  techniquesUsed: number;
  itemsUsed: number;
  sneakAttacks: number;
  decisions: number;
  bossDefeated: boolean;
  /** Monedas reunidas y mejoras hechas en la forja. */
  coinsFound: number;
  upgrades: number;
  /** Qué te derrotó: tipo de enemigo o 'quemadura' (null si sigues en pie o ganaste). */
  defeatedBy: string | null;
}

export interface Chest {
  id: string;
  pos: Vec;
  opened: boolean;
  /** Cofre lacado: exige la llave de laca y guarda equipo mejor. */
  locked?: boolean;
}

/** Obstáculo temporal creado por una técnica: bloquea el paso de todos, no la visión. */
export interface Barrier {
  pos: Vec;
  turns: number;
}

/** Objeto en el suelo (monedas, llaves, consumibles, arrojadizas, equipo...). Se recoge al pisarlo. */
export interface Drop {
  pos: Vec;
  itemId: string;
  count: number;
  /** Objeto asegurado de un minidesafío: al recogerlo ya sabes qué es (aunque sea una poción sin identificar). */
  known?: boolean;
  /** Arrojadiza lanzada por tu compañero: si la recoges tú, vuelve a su carcaj. */
  owner?: 'companion';
  /** No te cabía en la mochila: se queda aquí y solo se vuelve a intentar al pisar la casilla de nuevo. */
  left?: true;
}

export type RunStatus = 'playing' | 'won' | 'lost';

/** Minidesafío de un sector: una recompensa tras un obstáculo que se resuelve con un objeto asegurado del propio sector. */
export type ChallengeKind = 'zarzal' | 'grieta' | 'isla';

/** Peligro temporal sobre una casilla: fuego (quema), agua (charco) o descarga (rayo que recorre el agua). */
export interface Hazard {
  pos: Vec;
  kind: 'fire' | 'water' | 'shock';
  turns: number;
}

export interface GameState {
  schemaVersion: number;
  seed: number;
  /** Estado del generador pseudoaleatorio (se avanza dentro del core). */
  rngState: number;
  turn: number;
  /** Sector actual (1 = el primero). */
  floor: number;
  /** Sector final: su salida (sellada mientras viva el jefe) gana la expedición. */
  maxFloor: number;
  map: GameMap;
  player: Player;
  enemies: Enemy[];
  allies: Ally[];
  /** Compañero rescatado (solo uno por expedición), o null. */
  companion: CompanionRecord | null;
  /** Eco de la expedición anterior que te espera en un sector sin jefe (null si no hay o ya lo venciste). */
  echo: EchoRecord | null;
  chests: Chest[];
  barriers: Barrier[];
  /** Fuego, charcos y descargas sobre el suelo. */
  hazards: Hazard[];
  /** Minidesafío del sector actual (null si no hay). */
  challenge: ChallengeKind | null;
  /** Índices de paredes secretas de las que ya te avisó el instinto («aquí hay algo»). */
  hintedSecrets: number[];
  drops: Drop[];
  telegraphs: Telegraph[];
  npcs: Npc[];
  scrolls: Scroll[];
  stats: RunStats;
  /** Enemigos con los que empezó el sector (sin convocados), cuántos has abatido y si ya subiste de nivel por despejarlo. */
  floorEnemies: number;
  floorKilled: number;
  floorCleared: boolean;
  /** Jefes derrotados: decide la estética de la zona (cambia al caer cada jefe). */
  bossesDefeated: number;
  /** Dos afinidades entre las que hay que elegir una nueva (recompensa del primer jefe). Mientras haya oferta, solo se puede elegir. */
  affinityOffer: Affinity[] | null;
  /** Capa de mundo (Hito 7): aldea y zonas. Null en el modo lineal (pruebas y `?linear`). */
  world: WorldState | null;
  /** Modo debug (`?debug`): null en una partida normal. `god` = invulnerable. */
  debug: DebugFlags | null;
  /** Decisión pendiente con varias opciones (hoy: a qué objeto aplica el Pergamino de Revelación). Mientras exista, solo se puede elegir. */
  pick: PendingPick | null;
  /** Diálogos que ya se mostraron y no deben repetirse solos (introducción del jefe, etc.). */
  seenDialogues: string[];
  /** Apariencia de cada poción y pergamino en esta partida: «pocion:sanacion» → «Poción ámbar». */
  appearance: Record<string, string>;
  /** Casillas ya vistas (niebla de guerra). Mismo índice que map.tiles. */
  explored: boolean[];
  status: RunStatus;
  log: string[];
}

// ---------- Comandos ----------

export type Command =
  | { type: 'Move'; dx: number; dy: number }
  | { type: 'Wait' }
  /** Como esperar, pero rastreando las paredes cercanas en busca de puertas ocultas. */
  | { type: 'Search' }
  | { type: 'BasicAttack'; target: Vec }
  | { type: 'UseTechnique'; techniqueId: string; target: Vec }
  | { type: 'UseItem'; itemId: string }
  | { type: 'Throw'; itemId: string; target: Vec }
  | { type: 'EquipWeapon'; weaponId: string }
  | { type: 'EquipArmor'; armorId: string }
  /** Se pone un anillo o un colgante en su hueco (si el hueco tiene una joya maldita, no se puede). */
  | { type: 'EquipTrinket'; trinketId: string }
  | { type: 'UnequipTrinket'; slot: 'ring' | 'pendant' }
  /** Rompe la maldición de una pieza en una mesa de forja adyacente (cuesta monedas). */
  | { type: 'Purify'; npcId: string; itemId: string }
  /** Fabrica una pieza de equipo en una mesa de forja adyacente con materiales (ver content/crafting). */
  | { type: 'Craft'; npcId: string; recipeId: string }
  /** Equipa una técnica del grimorio; si no hay ranura libre sustituye a `replace`. Gasta un turno. */
  | { type: 'EquipTechnique'; techniqueId: string; replace?: string }
  | { type: 'Interact'; target: Vec }
  /** Elige una de las dos afinidades que ofrece el primer jefe. No gasta turno. */
  | { type: 'ChooseAffinity'; affinity: Affinity }
  /** Resuelve la decisión pendiente (`state.pick`) eligiendo una de sus opciones. No gasta turno. */
  | { type: 'Pick'; choice: string }
  /** Elige una opción de un maestro o altar (ver content/story). */
  | { type: 'Choose'; npcId: string; optionId: string }
  /** Mejora un arma en una mesa de forja adyacente, pagando con monedas o con esquirlas. */
  | { type: 'Upgrade'; npcId: string; weaponId: string; pay: 'coins' | 'shards' }
  /** Compra un artículo a un mercader adyacente. */
  | { type: 'Buy'; npcId: string; offerId: string }
  /** Vende a un mercader adyacente `count` unidades de un objeto de la mochila, o una pieza de equipo que no lleves puesta. */
  | { type: 'Sell'; npcId: string; itemId: string; count?: number }
  /** Tira al suelo, bajo tus pies, objetos de la mochila (o una pieza de equipo que no lleves puesta). Gasta un turno. */
  | { type: 'Drop'; itemId: string; count?: number }
  /** Compra la siguiente mejora de una bolsa en el mercader de la aldea. */
  | { type: 'BuyBag'; npcId: string; bagId: string }
  /** Talla un cristal de encantamiento con materiales (en el taller de la aldea). */
  | { type: 'CraftCrystal'; npcId: string; crystalId: string }
  /** Encanta un arma con un cristal: su efecto sustituye al que tenía. */
  | { type: 'Enchant'; npcId: string; weaponId: string; crystalId: string }
  /** Imbuye un lote de arrojadizas corrientes con un cristal para que ganen un efecto. */
  | { type: 'Imbue'; npcId: string; resultId: string }
  /** Aprende una receta de Ginjirō, el boticario (paga lo que pide: dinero, ingredientes, un encargo o una zona). */
  | { type: 'LearnRecipe'; npcId: string; recipeId: string }
  /** Prepara una poción o un pergamino que ya sabes hacer (de 1 a BATCH_MAX unidades). */
  | { type: 'Brew'; npcId: string; recipeId: string; count?: number }
  /** Compra frascos, papiro o tinta en la botica. */
  | { type: 'BuyIngredient'; npcId: string; itemId: string; count?: number }
  /** Órdenes al compañero (no gastan turno): cuándo ataca y con qué. */
  | { type: 'CompanionOrder'; engage?: CompanionEngage; style?: CompanionStyle }
  /** Le das un objeto (de tu equipaje o, en la aldea, del baúl): equipo que se pone, pociones a su mochila, arrojadizas a su carcaj. */
  | { type: 'CompanionGive'; itemId: string; count?: number }
  /** Le quitas un objeto y vuelve a tu equipaje. */
  | { type: 'CompanionTake'; itemId: string; count?: number }
  /** Guardas algo en el baúl de la aldea (junto a él). No gasta turno. */
  | { type: 'ChestPut'; npcId: string; itemId: string; count?: number }
  /** Sacas algo del baúl de la aldea. No gasta turno. */
  | { type: 'ChestTake'; npcId: string; itemId: string; count?: number }
  | { type: 'Extract' };

export type InvalidReason =
  | 'run_over'
  | 'bad_direction'
  | 'corner'
  | 'out_of_bounds'
  | 'blocked'
  | 'occupied'
  | 'no_target'
  | 'not_adjacent'
  | 'unknown_technique'
  | 'not_known'
  | 'wrong_affinity'
  | 'not_enough_kiro'
  | 'out_of_range'
  | 'no_line_of_sight'
  | 'not_aligned'
  | 'unknown_item'
  | 'no_item'
  | 'not_throwable'
  | 'already_equipped'
  | 'too_weak'
  | 'cursed'
  | 'already_known'
  | 'not_in_grimoire'
  | 'bad_slot'
  | 'nothing_to_interact'
  | 'already_opened'
  | 'exit_sealed'
  | 'tied'
  | 'affinity_pending'
  | 'pick_pending'
  | 'not_offered'
  | 'locked_door'
  | 'locked_chest'
  | 'not_at_forge'
  | 'max_upgrade'
  | 'cannot_afford'
  | 'unknown_recipe'
  | 'missing_materials'
  | 'missing_relic'
  | 'already_owned'
  | 'sold_out'
  | 'unknown_option'
  | 'option_unavailable'
  | 'already_used'
  | 'no_companion'
  | 'cannot_give'
  | 'not_identified'
  | 'not_at_chest'
  | 'inventory_full'
  | 'not_sellable'
  | 'cannot_drop'
  | 'bag_maxed'
  | 'not_at_enchanter'
  | 'not_enchantable'
  | 'already_enchanted'
  | 'not_at_alchemist'
  | 'recipe_not_learned'
  | 'learn_unmet'
  | 'extraction_unavailable';

// ---------- Eventos (la presentación los escucha) ----------

export type GameEvent =
  | { type: 'PlayerMoved'; from: Vec; to: Vec }
  | { type: 'PlayerWaited'; kiroRecovered: number }
  /** Buscar: una ronda tanteando las paredes cercanas; `found` = paredes secretas descubiertas en ella. */
  | { type: 'PlayerSearched'; found: number }
  | { type: 'TechniqueCast'; techniqueId: string; target: Vec; cells: Vec[] }
  | { type: 'KiroSpent'; amount: number }
  /** `mult` solo aparece cuando la afinidad cambia el daño (1,5 = débil a ello; 0,75 = lo resiste). */
  | { type: 'DamageApplied'; targetId: string; amount: number; source: string; mult?: number }
  | { type: 'StatusApplied'; targetId: string; status: StatusId; turns: number }
  | { type: 'BarrierRaised'; cells: Vec[] }
  | { type: 'ItemUsed'; itemId: string }
  | { type: 'PlayerAttacked'; weaponId: string; cells: Vec[]; targets: Vec[] }
  | { type: 'ItemThrown'; itemId: string; from: Vec; to: Vec; hit: boolean }
  | { type: 'ItemPickedUp'; itemId: string; count: number }
  | { type: 'ItemStuck'; enemyId: string; itemId: string }
  | { type: 'DoorUnlocked'; pos: Vec }
  | { type: 'WeaponUpgraded'; weaponId: string; level: number }
  | { type: 'WeaponEquipped'; weaponId: string }
  | { type: 'GearIdentified'; itemId: string }
  | { type: 'ArcanaIdentified'; itemId: string }
  | { type: 'GearPurified'; itemId: string }
  | { type: 'TechniqueLearned'; techniqueId: string; equipped: boolean }
  | { type: 'TechniqueEquipped'; techniqueId: string; replaced: string | null }
  | { type: 'AllySummoned'; allyId: string; pos: Vec }
  | { type: 'CompanionJoined'; allyId: string; affinity: HeroId }
  /** Eliges (o despides) al compañero en la posada: la interfaz pregunta qué equipo darle. */
  | { type: 'CompanionChosen'; affinity: HeroId | null }
  /** Un shinobi queda disponible como compañero en la posada (lo has convencido, liberado, vencido o pagado). */
  | { type: 'HeroUnlocked'; hero: HeroId }
  /** Aceptas el duelo: el shinobi se planta delante de ti como rival. */
  | { type: 'DuelStarted'; hero: HeroId; enemyId: string }
  /** Tu compañero lanza una arrojadiza. */
  | { type: 'MateThrew'; itemId: string; from: Vec; to: Vec; hit: boolean }
  /** Tu compañero usa una técnica (`from` es donde está; `cells` las casillas que alcanza). */
  | { type: 'MateCast'; techniqueId: string; from: Vec; target: Vec; cells: Vec[] }
  /** Tu compañero golpea cuerpo a cuerpo hacia `dir`. */
  | { type: 'MateStruck'; allyId: string; dir: Vec }
  | { type: 'EchoDefeated' }
  | { type: 'AllyDefeated'; allyId: string }
  | { type: 'AllyMoved'; allyId: string; from: Vec; to: Vec }
  | { type: 'EnemyAlerted'; enemyId: string }
  | { type: 'EnemyLostTrack'; enemyId: string }
  | { type: 'SneakAttack'; enemyId: string }
  | { type: 'HealApplied'; amount: number; resource: 'hp' | 'kiro' }
  | { type: 'ChestOpened'; chestId: string; itemId: string }
  | { type: 'EquipmentEquipped'; slot: EquipSlot; itemId: string }
  | { type: 'XpGained'; amount: number }
  | { type: 'LevelUp'; level: number; learned: string[] }
  | { type: 'FloorCleared'; floor: number }
  | { type: 'EnemyMoved'; enemyId: string; from: Vec; to: Vec }
  | { type: 'TelegraphStarted'; ownerId: string; cells: Vec[]; turns: number }
  | { type: 'TelegraphReleased'; ownerId: string; cells: Vec[]; hit: boolean }
  | { type: 'TelegraphCancelled'; ownerId: string }
  | { type: 'BossPhase'; enemyId: string; phase: number }
  /** El jefe alza (o rompe) su escudo de tablillas; un golpe contra él lo hace vibrar. */
  | { type: 'ShieldRaised'; enemyId: string }
  | { type: 'ShieldHit'; enemyId: string }
  | { type: 'ShieldBroken'; enemyId: string }
  /** El jefe se sustituye por una marioneta y reaparece lejos. */
  | { type: 'Substitution'; enemyId: string; from: Vec; to: Vec }
  /** Un ataque enemigo te desplaza (empuje o hilo que te atrae). */
  | { type: 'PlayerShoved'; from: Vec; to: Vec }
  | { type: 'AffinityOffered'; options: Affinity[] }
  | { type: 'AffinityLearned'; affinity: Affinity }
  | { type: 'EnemySummoned'; enemyId: string; pos: Vec }
  | { type: 'EnemySkill'; enemyId: string; skillId: string; from: Vec; to: Vec }
  | { type: 'MerchantAppeared'; npcId: string; pos: Vec }
  | { type: 'ItemBought'; itemId: string; price: number }
  | { type: 'ItemSold'; itemId: string; count: number; price: number }
  | { type: 'ItemDropped'; itemId: string; count: number; pos: Vec }
  | { type: 'BagBought'; bagId: string; level: number; price: number }
  | { type: 'CrystalCrafted'; crystalId: string }
  | { type: 'WeaponEnchanted'; weaponId: string; itemId: string }
  | { type: 'ThrowablesImbued'; itemId: string; count: number }
  | { type: 'RecipeLearned'; recipeId: string }
  | { type: 'Brewed'; itemId: string; count: number }
  | { type: 'IngredientBought'; itemId: string; count: number; price: number }
  | { type: 'Dialogue'; id: string }
  | { type: 'NpcTalked'; npcId: string }
  | { type: 'NpcChoice'; npcId: string; optionId: string }
  /** Encargos del tablón: aceptado, cumplido (a falta de cobrarlo) y cobrado. */
  | { type: 'QuestAccepted'; questId: string }
  | { type: 'QuestReady'; questId: string }
  | { type: 'QuestDone'; questId: string }
  /** Se ha alcanzado un desenlace de la historia. */
  | { type: 'EndingReached'; ending: string }
  | { type: 'NoteFound'; noteId: string }
  | { type: 'BossDefeated'; enemyId: string }
  | { type: 'EnemyDefeated'; enemyId: string }
  | { type: 'FloorChanged'; floor: number }
  /** Entras en una zona del mundo (desde el cartel de la aldea). */
  | { type: 'ZoneEntered'; zone: string }
  /** Cruzas la salida del sector del jefe: la zona queda completada. */
  | { type: 'ZoneCleared'; zone: string; unlocked: string[] }
  /** Llegas a la aldea o rezas en el santuario: la partida debe guardarse. */
  | { type: 'CheckpointSaved' }
  /** Caes en una zona y despiertas en la aldea (en el modo con mundo). */
  | { type: 'PlayerFell' }
  | { type: 'PlayerFell'; damage: number }
  | { type: 'TerrainChanged'; cells: Vec[]; to: TerrainKind }
  | { type: 'HazardsChanged' }
  | { type: 'SecretFound'; pos: Vec }
  | { type: 'PlayerDefeated' }
  | { type: 'RunWon' };

export interface CommandResult {
  ok: boolean;
  reason?: InvalidReason;
  /** Texto en español para mostrar al jugador cuando la acción es inválida. */
  message?: string;
  /** Si la acción es inválida, es EXACTAMENTE el mismo objeto de entrada (no se consume turno). */
  state: GameState;
  events: GameEvent[];
}

/** Estado del mundo: dónde estás y qué has abierto. */
export interface WorldState {
  /** Zona en la que estás; null = en la aldea. */
  zone: string | null;
  /** Zonas que ya se pueden visitar. */
  unlocked: string[];
  /** Zonas cuyo jefe ya cayó. */
  cleared: string[];
  /** Veces que has repetido cada zona ya completada (cambia el sector generado). */
  incursions: Record<string, number>;
  /** Veces que has despertado en la aldea tras caer. */
  defeats: number;
  /** Personajes desbloqueados: los que pueden acompañarte (menos el que juegas). */
  heroes: HeroId[];
  /** El baúl de la aldea. */
  chest: VillageChest;
  /** Encargos del tablón: aceptados y cobrados (ver content/quests). */
  quests?: Record<string, { status: 'active' | 'ready' | 'done'; progress: number }>;
  /** Mejoras de la aldea ganadas con encargos. */
  perks?: string[];
  /** Recetas de alquimia aprendidas con Ginjirō (ids de content/alchemy). */
  recipes?: string[];
  /** Desenlace elegido en la Campana Mayor (ver content/endings) y todos los que se han visto en esta partida. */
  ending?: string;
  endings?: string[];
}

/** Banderas del modo debug (la partida queda marcada: no se guarda ni cuenta). */
export interface DebugFlags {
  god: boolean;
}

/** Acciones del modo debug: cambian el estado a conveniencia (ver `applyDebug` en el motor). */
export type DebugAction =
  /** Solo marca la partida como debug (la secuencia secreta de toques sobre la semilla). */
  | { kind: 'enable' }
  | { kind: 'heal' }
  | { kind: 'god'; on: boolean }
  | { kind: 'levels'; amount: number }
  | { kind: 'riches' }
  | { kind: 'strength' }
  | { kind: 'giveAll' }
  | { kind: 'allTechniques' }
  | { kind: 'unlockZones' }
  /** Todos los shinobi quedan disponibles como compañeros en la posada. */
  | { kind: 'unlockHeroes' }
  /** Salta a una zona y sector (`floor` es el número global del sector); `zone: null` = la aldea. */
  | { kind: 'goto'; zone: string | null; floor?: number }
  | { kind: 'clearEnemies' }
  | { kind: 'killBoss' }
  | { kind: 'reveal' }
  | { kind: 'keys' };

/** Decisión que el jugador debe tomar antes de seguir: `options` son ids de objetos de su mochila o equipo. */
export type PendingPick =
  | { kind: 'identify'; options: string[] }
  /** Un shinobi recién reclutado en plena misión quiere acompañarte y ya tienes compañero: sustituirlo (`replace`) o dejar que espere en la posada (`wait`). */
  | { kind: 'recruit'; hero: HeroId; options: string[] };

export interface NewGameOptions {
  seed: number;
  /** Personaje con el que se empieza (los cinco originales se identifican por su afinidad). Si se omite, se sortea uno de los cinco con la semilla. */
  affinity?: HeroId;
  /** Igual que `affinity`, con un nombre menos confuso para los personajes nuevos. */
  hero?: HeroId;
  /** Modo debug: la partida empieza marcada y con las acciones de `applyDebug` disponibles. */
  debug?: boolean;
  /** Sala en ASCII (pruebas y prototipos). Sin ella, se genera el sector 1 proceduralmente. */
  room?: readonly string[];
  /** Empieza en la aldea con el mundo por zonas (el juego real). Sin esto es el modo lineal de siempre. */
  world?: boolean;
  /** Número de sectores. Por defecto BALANCE.maxFloors (o 1 si se usa `room`). */
  floors?: number;
  /** El eco de la expedición anterior (lo guarda el navegador al caer): aparece como mini-jefe en un sector sin jefe. */
  echo?: EchoRecord | null;
}
