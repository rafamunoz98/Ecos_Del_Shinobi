# Arquitectura técnica

## 1. Stack recomendado
TypeScript, Phaser 3, Vite y Vitest. Git para control de versiones. IndexedDB para guardado web cuando sea necesario. Capacitor como posible empaquetador móvil tras validar la versión web. Comprobar versiones y compatibilidad vigentes al crear el repositorio.

## 2. Regla principal: core independiente
Las reglas de turnos, movimiento, combate, técnicas, generación y progresión no importan Phaser ni acceden al DOM. Phaser representa el estado y envía comandos. Esto facilita pruebas y futura adaptación.

## 3. Estructura sugerida
```text
src/
  core/          # estado, acciones, turnos, combate, recursos
  content/       # definiciones de técnicas, clanes, enemigos, objetos
  dungeon/       # mapas, salas, generación, pathfinding
  progression/   # experiencia, árboles, despertares, meta-progreso
  entities/      # jugador, enemigos, invocaciones, drops
  platform/      # guardado, audio, dispositivos
  presentation/  # escenas Phaser, cámara, animaciones
  ui/            # HUD, menús, inventario, árboles de técnicas
  tests/
public/
  assets/
    tiles/
    characters/
    enemies/
    effects/
    ui/
    audio/
```

### 3.1 Módulos añadidos en el Hito 6.9
- `core/terrain.ts`: peligros del suelo, combustibles, agua conectada, muros agrietados y tirada por hash de las búsquedas (sin consumir el generador).
- `content/trinkets.ts`: joyas (anillos y colgantes), efectos pasivos, aspectos por semilla y tirada de botín.
- `content/echo.ts`: registro del eco, validación (`parseEcho`), estadísticas y sector del eco. `presentation/echoStore.ts` lo guarda en `localStorage` con `try/catch` (el core no toca el navegador: la escena lo pasa a `createGame({ echo })`).
- `content/allies.ts` (compañeros por afinidad), `content/story.ts` (prisioneros: un `NpcDef` y un diálogo por afinidad), `presentation/art/companions.ts`.
- El generador añade lo nuevo **después**, con semillas propias (`attempt + 9001` extras del sector, `+ 9101` prisionero, `+ 9201` eco): una semilla produce los mismos mapas, enemigos y botín que antes y solo se le suma lo nuevo.
- `SCHEMA_VERSION` = 11 (`GameState` incorpora `hazards`, `hintedSecrets`, `companion` y `echo`; `Player` incorpora `trinkets`, `strength` e `identified`).

### 3.2 Módulos añadidos en el Hito 6.10
- `presentation/audio/`: **sonido sin archivos** sobre Web Audio, separado en piezas que se pueden probar por separado.
  - `soundMap.ts` (puro): traduce eventos del núcleo en efectos (`cuesFor`) y el estado de la partida en un ánimo de música (`moodFor`: explorar / tensión / jefe / apagada) con una tónica por sector.
  - `synth.ts`: tonos con envolvente y ruido filtrado sobre cualquier `BaseAudioContext` (sirve igual con `OfflineAudioContext`, que se usa para medir niveles sin altavoces). Ruido reproducible, sin `Math.random`.
  - `cues.ts`: los 48 efectos. `music.ts`: compositor generativo con su propio generador (`Composer`, jamás el del juego) y la síntesis de cada capa (koto, bajo, shakuhachi, taiko).
  - `engine.ts`: `AudioEngine` (singleton `audio`): crea el contexto con el primer gesto, mezcla con compresor y una reverberación barata, programa la música por adelantado, se suspende con la pestaña oculta y guarda `{music, sfx}` en `localStorage` (`ecos.audio.v1`, con `try/catch`).
  - `GameScene.dispatch` llama a `audio.play(cuesFor(eventos))` y `audio.setMusic(moodFor(estado))`; si una orden es inválida suena `error`. El núcleo no sabe que existe el audio.
- `presentation/art/motion.ts` (`isTeleport`) decide si un cambio de casilla se anima o se dibuja al instante; `art/fx.ts` añade `searchFx` y `secretFx`.
- Núcleo: evento `PlayerSearched { found }` (en `CALM_EVENTS` de `travel.ts`), `Npc.offer`, `Cost.coins/shards`, `Gain.identify/item`, `Hazard` permanente (`PERMANENT_HAZARD`), `Player.wear` ampliado a joyas, `GameState.challenge`.
- El generador sigue sumando lo nuevo con semillas propias (`attempt + 9301` para las ofrendas del altar), de modo que no cambia el resto del mapa.
- `SCHEMA_VERSION` = 12.

### 3.3 Módulos añadidos en el Hito 7.1 (mundo)
- `content/world.ts`: `ZONES` (datos), `getZone`, `zonesUnlockedBy`, `travelOptionId`. `content/story.ts`: PNJ de la aldea (`santuario_aldea`, `cartel_mundo`, `peregrina_aldea`, con `reusable`), ganancias `checkpoint` / `travel` / `dialogue` y sus diálogos.
- `dungeon/village.ts`: mapa fijo de la aldea (ASCII, con los caracteres nuevos V W P m de `ascii.ts`). `LevelParams.revisit` apaga los objetos garantizados al repetir una zona.
- Motor: `GameState.world: WorldState | null`; `loadLevel` (común a bajar, entrar en una zona y volver a la aldea), `enterZone`, `completeZone`, `returnToVillage`, `wakeInVillage`, `initVillage`. Eventos nuevos: `ZoneEntered`, `ZoneCleared`, `CheckpointSaved`, `PlayerFell`.
- Presentación: `presentation/saveStore.ts` (guardado y resumen), `ui/characterSelect.ts` con «Continuar», `themeForState` (estética por zona y aldea), sprites del santuario, el cartel y la Peregrina en `art/bosses.ts`.
- `SCHEMA_VERSION` = 14.

## 4. Modelo de datos
Separar definiciones estáticas de instancias de partida. Estado serializable: runId, seed, floor, turn, map, player, enemies, summons, drops, effects y metaProgress. No guardar instancias Phaser.

## 5. Acciones y eventos
El motor procesa comandos y emite eventos como `PlayerMoved`, `TechniqueCast`, `KiroSpent`, `DamageApplied`, `EnemyDefeated`, `AwakeningUnlocked` y `FloorChanged`. La presentación escucha eventos y reproduce animaciones.

## 6. Aleatoriedad
Usar generador pseudoaleatorio con semilla inyectada. Evitar llamadas dispersas a `Math.random()`. Misma semilla y versión de generador deben producir resultados reproducibles.

## 7. Guardado y portabilidad
Definir interfaz `SaveRepository` con save/load/delete/list. La implementación web usa IndexedDB. El core no conoce IndexedDB ni Capacitor. En móvil, reutilizar la misma interfaz con almacenamiento compatible.

## 8. Pruebas y calidad
TypeScript estricto, lint, formato, pruebas unitarias del core y pruebas de conectividad procedural. Mantener cambios pequeños y ejecutables. Registrar procedencia/licencia de cada recurso.

### 3.4 Módulos añadidos en el Hito 7.2 y 7.3
- `dungeon/arena.ts`: arena fija de jefe (`arenaLevel(bossId)`); `LevelParams.arena` la pide al generador. `content/world.ts`: `levels` normales + piso del jefe, `ZONE_BOSS_FLOORS`.
- `dungeon/village.ts` pasa a un plano de 40×26 con letras nuevas (`K` baúl, `I` posada); arte propio en `presentation/art/village.ts` (casas, caminos, estanque, árboles, farolillos, puesto) y sprites del baúl y la posadera en `art/bosses.ts`.
- Modo debug: `DebugCommand` / `applyDebug` en el núcleo (opt-in) y `ui/debugPanel.ts`; la escena no guarda partidas debug.
- **Compañeros**: `content/companions.ts` (órdenes, estadísticas, técnicas admitidas, carga del equipo, candidatos), `content/story.ts` (`baul_aldea`, `posada_aldea`, ganancia `companionPick`), y en `core/engine.ts` la sección «Compañero» (`refreshMate`, `chooseCompanion`, `resolveCompanionCommand`) y la IA (`runCompanion`, `mateDrink`, `mateSupport`, `mateAttack`, `mateThrow`, `mateReposition`, `mateFollow`). Comandos nuevos: `CompanionOrder`, `CompanionGive`, `CompanionTake`, `ChestPut`, `ChestTake`; eventos `CompanionChosen`, `MateThrew`, `MateCast`, `MateStruck`.
- Interfaz: `ui/companionBox.ts` (ventana del compañero, tecla K), `ui/chestBox.ts` (baúl), `ui/gearRows.ts` (filas de objeto compartidas). `renderer.ts` anima lanzamientos, técnicas y golpes del compañero.
- `SCHEMA_VERSION` = 16 (`world.heroes`, `world.chest`, `CompanionRecord` ampliado).
- **Reclutamiento (7.4)**: `content/recruits.ts` (datos puros: `RECRUITS`, `recruitsOnFloor`, `recruitsInVillage`, `rivalStats`, `recruitKind`/`rivalKind`; no importa `story` para evitar ciclos); `story.ts` genera el PNJ `recluta_<héroe>` y sus diálogos en un bucle; `enemies.ts` los rivales `rival_<héroe>`; `dungeon/generator.ts` (`LevelParams.recruits`, `placeNpcInRoom` con semilla propia `9401 + i` para no alterar el resto del sector); `core/engine.ts` (ganancias `recruit` y `duel`, `unlockHero`, `startDuel`, `winDuel`, `refreshInn`; `initialWorld().heroes = []`); `presentation/art/companions.ts` (`drawRecruit` con globo) y `actors.ts` (halo del rival). La escena guarda al reclutar en la aldea y avisa del héroe nuevo. Sin cambio de esquema (campos opcionales).

## 9. Módulos añadidos en el Hito 8
- `content/world.ts` (zonas y cámaras de Ecos), `content/ecos.ts`, `content/quests.ts`, `content/quest_enemies.ts`, `content/gear_quests.ts`, `content/endings.ts`, `content/finale.ts`.
- `core/engine.ts`: `refreshBoard`/`acceptQuest`/`claimQuest` (encargos), `placeBell`/`chooseEnding`/`finishEnding`/`finaleAid` (final). Comandos nuevos: `Craft`. Eventos nuevos: `EndingReached`. Estado: `WorldState.quests`, `perks`, `ending`, `endings`; `Player.ecos`.
- `ui/ending.ts`: pantalla de desenlace (`EndingScreen`).
- **Ciclos de importación:** `story.ts` importa datos de contenido que a su vez importan `story.ts`. Los módulos de contenido no deben leer constantes de otros módulos al cargar (acceso temporal a una constante aún sin inicializar): por eso la Campana Mayor se registra en `story.ts` y no en `finale.ts`.

## 10. Módulos añadidos en el Hito 9
- **Inventario:** `content/bags.ts` (huecos, pilas, bolsas, precio de venta) y `core/inventory.ts` (reglas puras: caben/no caben, añadir, quitar, comprar bolsas, vender). `ui/slots.ts` pinta la barra de huecos. Todo objeto entra por `collect()`.
- **Armas y encantamientos:** `content/enchants.ts` (`MODS`, `NATIVE_FX`, `weaponFx`), `content/enchanting.ts` (cristales, encantar, imbuir), `content/gear_legends.ts` (siete legendarias). El motor aplica el efecto en un único punto de golpe (resonancia incluida).
- **Alquimia:** `content/ingredients.ts` (12 ingredientes, prefijo `ing:`), `content/alchemy.ts` (21 recetas, aprender, botica). Comandos `LearnRecipe`, `Brew`, `BuyIngredient`. `WorldState.recipes`.
- **Arte:** `presentation/art/auras.ts` (auras elementales), `presentation/art/zonewalls.ts` (paredes y salidas por zona).
- **Personajes:** `content/heroes.ts` (16 héroes: aspecto y estadísticas), `content/characters.ts` (pasiva y kit), `content/hero_techniques.ts` (22 técnicas `heroOnly`), `content/recruits.ts` (cómo se consigue cada uno). `presentation/heroStore.ts` guarda los héroes desbloqueados (clave `ecos_del_shinobi.unlocked.v1`) y el último elegido.
- **Modelo:** `HeroId = Affinity | NewHeroId`; `Player.hero`, `CompanionRecord.hero`, `EchoRecord.hero`, `world.heroes`, `NewGameOptions.hero`. **`SCHEMA_VERSION = 17`**: `presentation/saveStore.ts` migra las partidas de la versión 16 (`hero = affinity`).
- **Pasivas:** helpers en `core/engine.ts` (`boostHeal`, `passiveMult`, `tryDodge`, `statusBonusTurns`, `lifeSeal`). `tryDodge` solo consume números aleatorios si el héroe tiene la pasiva, así que las partidas ya grabadas no cambian.
