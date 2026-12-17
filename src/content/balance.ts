// Números provisionales: se ajustarán con pruebas de juego.
export const BALANCE = {
  player: { maxHp: 20, maxKiro: 10, power: 4, defense: 1, strength: 3 },
  /** Alcance de las pociones lanzadas (distancia Manhattan) y radio de su efecto. */
  potionThrow: { range: 9, radius: 1 },
  /** Botín del eco de la expedición anterior (además de su equipo purificado). */
  echoLoot: { shards: 4, coins: 12 },
  /** Compañero rescatable (uno solo por expedición): sector donde espera, vida y poder según tu nivel, y cómo se recupera. */
  companion: {
    floor: 2,
    baseHp: 14,
    hpPerLevel: 2,
    basePower: 4,
    baseKiro: 6,
    kiroPerLevel: 1,
    regenEvery: 6,
    reviveFraction: 0.5,
    nextFloorHeal: 0.25,
    /** Se bebe una poción de sanación cuando le queda esta fracción de vida (o menos); a ti, la mitad de esa. */
    drinkBelow: 0.5,
    giveBelow: 0.3,
  },
  /** Caer por un precipicio: fracción de la vida máxima que cuesta (nunca mata: deja al menos 1 de vida). */
  fallDamageFraction: 0.5,
  /** Peligros del suelo: duración (rondas) del fuego sobre terreno que arde, sobre suelo desnudo y de un charco; y la descarga eléctrica. */
  hazard: { fireOnFuel: 3, fireOnFloor: 2, water: 10, burnTurns: 3 },
  shock: { enemy: 6, player: 3, stunTurns: 2 },
  /** Buscar: alcance seguro y alcance con probabilidad; probabilidad de dar con una puerta secreta pegada al caminar. */
  search: { sure: 2, far: 3, farChance: 0.5, passiveChance: 0.2, hintRange: 3, turns: 5 },
  /**
   * Cámara oculta: UNA por fase (el sector se sortea con la semilla, nunca el del jefe) y al entrar el registro avisa de que el
   * sector «se siente misterioso». Precipicios: parches en todos los sectores sin jefe salvo el de la Poción de Fuerza asegurada
   * (saltar allí te haría saltarte la poción). Charcos naturales: parches de agua que apagan el fuego y conducen el rayo.
   */
  chasmChance: 1,
  puddles: { patches: [1, 2], size: [3, 7] },
  /** Kiro que se recupera al esperar (el documento lo deja "si se aprueba en balance"). */
  waitKiro: 2,
  /** El kiro vuelve solo: 1 cada N rondas (la vida, más despacio). */
  kiroRegenEvery: 3,
  visionRadius: 7,
  /** Daño mínimo por ronda de quemadura/veneno (ignora defensa). */
  burnDamage: 1,
  /** Quemadura y veneno hacen un porcentaje de la vida máxima por ronda (mínimo `burnDamage`); contra jefes, menos. */
  dot: { pct: 0.04, bossPct: 0.012 },
  /** Regeneración natural: 1 de vida cada N rondas (sin ella, la expedición es una sangría sin remedio). */
  hpRegenEvery: 10,
  /**
   * Los potenciadores son un PORCENTAJE de la cifra a la que se aplican (con un mínimo para los primeros niveles): un +2 fijo no
   * significa nada con 80 de poder. `pct` es la fracción (0,3 = +30 %) y `min` el mínimo absoluto.
   */
  /** Estado "potenciado": poder extra. */
  potentiated: { pct: 0.3, min: 2 },
  /** Estado "despertar" (técnica de un Eco sellado): poder y defensa extra; y las rondas de agotamiento (ralentizado) al acabar. */
  awakenPower: { pct: 0.35, min: 3 },
  awakenDefense: { pct: 0.35, min: 3 },
  awakenExhaust: 3,
  /** Defensa que pierde un enemigo "vulnerable". */
  vulnerable: { pct: 0.3, min: 2 },
  /** Defensa extra mientras dura el estado "protegido". */
  protectedDef: { pct: 0.3, min: 2 },
  /** Daño extra al estrellar a un enemigo empujado contra un obstáculo (ignora defensa). */
  slamDamage: 2,
  logLimit: 60,
  /** Rondas que un enemigo sigue alerta tras perderte de vista. */
  alertTurns: 12,
  /** Un enemigo alertado te sigue desde hasta esta distancia de camino, y rastrea tu posición real hasta esta distancia tras perderte. */
  chaseLimit: 40,
  scentRange: 18,
  /** Radio de visión del jugador mientras está dentro de un arbusto (esconderse cuesta ver menos). */
  bushVision: 3,
  /** Multiplicador del golpe a un enemigo que no sabe de ti. */
  sneakMultiplier: 2,
  /** Sectores de una expedición (el último se completa cruzando su salida). */
  maxFloors: 6,
  /**
   * Experiencia: para pasar del nivel N al siguiente hacen falta `base + step * N`. Cada baja da el `xp` de su enemigo (+1 % por
   * sector de profundidad, ×3 si es un jefe) y despejar un sector entero da un bonus. Antes se subía un nivel por sector;
   * ahora el nivel depende de lo que combates y de las misiones, así que una campaña larga llega más lejos sin desbordarse.
   */
  xp: { base: 30, step: 20, depthBonus: 0.01, bossMult: 3, clearBase: 8, clearPerFloor: 3, maxLevel: 50 },
  levelUp: { hp: 5, kiro: 1, powerEvery: 2 },
  /** Técnicas que se pueden llevar equipadas a la vez (el resto queda en el grimorio). Hasta llenarlas no hay que sustituir ninguna. */
  techniqueSlots: 3,
  /** Rondas con una pieza de equipo o una joya puesta hasta descubrir qué esconde (las malditas se revelan al instante). */
  identifyTurns: 150,
  /** Lo que acorta el uso: cada golpe dado con el arma, cada golpe recibido con la vestimenta y cada combate con una joya suman estas rondas extra. */
  identifyUse: { weapon: 3, armor: 3, trinket: 2 },
  /** Mapas grandes al estilo Pixel Dungeon; el tamaño de casilla en pantalla es independiente. */
  level: {
    width: 64,
    height: 44,
    targetRooms: 12,
    minEnemies: 4,
    maxEnemies: 9,
    /** Tope de enemigos por sector (el primero es más suave: hay que despejarlo entero para subir de nivel). */
    maxEnemiesByFloor: [5, 7, 8, 9, 9, 9],
    /** Cofres de madera por sector (el cofre lacado de la llave de laca va aparte). */
    maxChests: 2,
    /** Grupos de arbustos por sector (+2 desde el sector 2). */
    bushClusters: 7,
    /** Arbustos sueltos en los pasillos rectos de cada sector. */
    corridorBushes: 7,
    maxDoors: 8,
    /** Objetos sueltos por el suelo (monedas, esquirlas, consumibles, arrojadizas). */
    groundItems: { min: 3, max: 5 },
    /** Probabilidad de cámara sellada (llave de hierro) y de cofre lacado (llave de laca) en cada sector. */
    vaultChance: 0.5,
    lacquerChance: 0.4,
  },
  /** Mesas de forja en la mazmorra: ninguna (Hito 9.6); la forja está en la aldea. */
  forgeFloors: [] as readonly number[],
  /** Probabilidad de que un arma o vestimenta nueva venga maldita o encantada (el resto, corriente). */
  gear: { curseChance: 0.2, enchantChance: 0.28 },
  /** Monedas que cuesta purificar una pieza maldita en la forja. */
  purifyCost: 10,
  /** Mejora de armas: +1 de poder por nivel. Cada nivel se paga con monedas O con esquirlas. */
  forge: { maxLevel: 6, bonusPerLevel: 1, pctPerLevel: 0.08, coins: [12, 20, 30, 44, 62, 85], shards: [2, 3, 4, 6, 8, 11] },
  /** Monedas que sueltan los enemigos al caer, y botín fijo del jefe. */
  enemyCoins: { chance: 0.35, min: 1, max: 2, perFloor: 0 },
  bossLoot: { coins: 15, shards: 3 },
  /** Materiales de fabricación: probabilidad de que un enemigo corriente suelte uno común de su tramo, y lo que deja un jefe. */
  materials: { chance: 0.16, bossCommons: 3, ecoCommons: 4 },
  /** Ingredientes de alquimia (Hito 9.3): probabilidad de que un enemigo corriente suelte uno. */
  ingredients: { chance: 0.22 },
  /** Los enemigos mejoran con el sector: +hp por sector y +poder cada N sectores. */
  enemyScale: { hpPerFloor: 2, powerEvery: 2 },
} as const;
