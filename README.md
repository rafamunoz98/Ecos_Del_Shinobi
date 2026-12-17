# Ecos del Shinobi — documentación del proyecto
**Versión 0.2 · Rediseño conceptual · 14 de noviembre de 2026**

## Dirección aprobada
- Universo ninja original inspirado en la fantasía de clanes, técnicas y energía espiritual de los shonen.
- Mazmorras y exploración procedural como estructura principal.
- Progresión profunda: técnicas, afinidades, linajes, despertares, invocaciones y transformaciones.
- Primero desarrollar y validar el juego; decidir monetización después.
- Primera plataforma: navegador. Aplicación móvil futura mediante una capa de empaquetado como Capacitor.

## Documentos
1. `01_GDD.md` — visión, mundo, pilares y alcance.
2. `02_sistemas_y_reglas.md` — turnos, combate, chakra, técnicas y progresión.
3. `03_mundo_lore_y_facciones.md` — historia, regiones, clanes y bestias.
4. `04_arquitectura_tecnica.md` — stack, módulos y portabilidad.
5. `05_direccion_artistica_audio.md` — arte, animación, sonido y licencias.
6. `06_ux_pantallas_y_controles.md` — interfaz y accesibilidad.
7. `07_hoja_de_ruta_backlog.md` — hitos y tareas.
8. `08_biblia_de_contenido.md` — clases, enemigos, técnicas, objetos y jefes.
9. `09_pruebas_y_aceptacion.md` — calidad y criterios de salida.
10. `10_publicacion_privacidad_y_opciones_comerciales.md` — lanzamiento y decisiones comerciales.
11. `11_riesgos_y_decisiones_pendientes.md` — riesgos y registro de decisiones.
12. `12_ideas_y_mejoras.md` — ideas y mejoras sugeridas (Pixel Dungeon, género ninja y otros juegos), con prioridad, coste y ruta recomendada.
14. `14_hito7_mundo_aldea_circulo.md` — diseño del mundo por zonas, la aldea, el Círculo y los compañeros (Hito 7).
15. `15_hito8_campana_final.md` — campaña larga, encargos, equipo, Ecos Primordiales y desenlaces (Hito 8).
16. `16_hito9_inventario_armas_plantel.md` — inventario por huecos, armas con efectos y encantamientos, alquimia y 16 personajes (Hito 9).

## Principio de propiedad intelectual
El juego debe ser una obra original. No usar personajes, nombres, aldeas, clanes, criaturas, técnicas, símbolos, diseños, música ni textos de Naruto u otras franquicias. La inspiración se limita a ideas generales de género —ninjas, energía interior, rivalidades, entrenamiento y poderes elementales— expresadas mediante nombres, reglas, historia y diseños propios. Antes de comercializar, revisar derechos de todos los recursos y solicitar asesoramiento legal si hay dudas.

## Supuestos
El título **Ecos del Shinobi** es provisional. Los nombres, números y sistemas de este paquete son propuestas para prototipar, no decisiones de balance definitivas. El primer objetivo es una demo pequeña, no el juego completo.

---

## Prototipo jugable

Roguelike RPG táctico por turnos y casillas, de vista cenital, con ambientación ninja original.
Stack: TypeScript + Phaser 3 + Vite + Vitest. El núcleo de reglas (`src/core`) no depende de Phaser ni del DOM.

### Jugar en el navegador

Una vez activado GitHub Pages (Settings → Pages → Source: *GitHub Actions*), el juego se publica solo en
<https://rafamunoz98.github.io/Ecos_Del_Shinobi/> cada vez que se sube código a `main`.

### Cómo ejecutarlo

```bash
npm install
npm run dev        # servidor de desarrollo
npm test           # pruebas del núcleo
npm run typecheck
npm run lint
npm run build
```

`?seed=123` en la URL reproduce una expedición concreta.

### Controles (escritorio)

| Tecla | Acción |
|---|---|
| Flechas / WASD | Mover; si hay un enemigo en esa casilla, atacarlo (con el arma equipada). **Dos flechas a la vez (p. ej. ↑ y →) forman una diagonal y cuestan un solo turno** |
| Q / E / Z / C (o teclado numérico 7 9 1 3, Inicio/RePág/Fin/AvPág) | Mover o atacar en **diagonal** (↖ ↗ ↙ ↘) |
| H | **Buscar**: tantea las paredes cercanas varias rondas (puertas ocultas); en el móvil, botón 🔍 |
| Espacio | Esperar (recupera 2 de kiro; el kiro también se recupera solo con el tiempo) |
| X / Enter | Interactuar: hablar con un PNJ o mercader (no gasta turno), abrir cofre, bajar la escalera (también basta caminar contra el objeto) |
| 1 … 6 | Técnica de la ranura 1–6. Las que se apuntan abren el modo de apuntado: flechas o QEZC, Enter confirma, Esc cancela |
| F | Ataque de alcance (látigo y lanza) |
| G | Lanzar la arma arrojadiza elegida: flechas mueven el cursor, Enter lanza |
| V | Cambiar de arma arrojadiza (también mientras apuntas; no gasta turno) |
| B | Cambiar a la siguiente arma de la mochila (gasta un turno) |
| Tab / I | Menú: Estado, Técnicas (grimorio), Objetos, Equipo, Notas y Mapa |
| Ratón: clic | Casilla adyacente: moverse, atacar o interactuar (igual que las flechas, también en diagonal). Casilla lejana ya explorada: **viaje automático** paso a paso, que se interrumpe si te hieren, aparece un enemigo, hay un ataque anunciado o recoges algo; cualquier tecla o clic lo detiene. Clic sobre ti: esperar (o usar la escalera si estás encima). Al pasar el ratón se ve el camino previsto |
| Ratón: mantener y arrastrar | Mirar otras zonas ya exploradas del sector (cualquier acción recentra) |
| Rueda del ratón, + / − | Zoom |
| R | Nueva expedición (**pide confirmación** si hay una partida en curso; también en Menú → Estado → «Reiniciar expedición») |

En pantallas táctiles aparece una cruceta de 8 direcciones (las esquinas son diagonales), un botón «Usar» y otro de cancelar; **tocar una casilla** mueve, ataca o viaja hasta ella como el clic; arrastrar con un dedo mueve la vista, y todos los botones de la barra de acciones son pulsables.

### Estado frente a la hoja de ruta

- **Hito 0** Proyecto base, scripts, lint, CI.
- **Hito 1** Mapa de tiles, movimiento ortogonal, colisiones, cámara con zoom, teclado, niebla de guerra.
- **Hito 2** Motor de turnos con comandos validados, enemigos que persiguen, esperar, registro de combate.
- **Hito 3** Vida, daño, ataque básico, kiro, técnicas con coste y área visibles, muerte y pantalla de resultado.
- **Hito 4** Cofres con botín por sector, consumibles, equipo (arma y vestimenta), experiencia y niveles, escalera al siguiente sector (3 por expedición).
- **Hito 5** Generador procedural de mapas grandes (64×44) con salas y pasillos, entrada/salida alcanzables, enemigos y cofres colocados sin bloquear caminos, semilla reproducible, pruebas sobre 150 semillas × 3 sectores.
- **Hito 5.5** Sigilo (arbustos y puertas que tapan la visión, alerta, golpe furtivo), armas cuerpo a cuerpo (hoja, látigo, lanza) y arrojadizas (se gastan o se recogen), menú de personaje y motor gráfico propio (arte vectorial por sector, luz y efectos).
- **Hito 6** Vertical slice: ataques anunciados (telegraphs), Monje Hueco, jefe Campanero Sepultado en tres fases, un evento (Altar del Eco Roto) y un maestro (Maestra Sayoko) con decisiones, diálogos, notas de lore y resumen de expedición con estadísticas.
- **Hito 6.5** Botín (objetos por el suelo, cofres, monedas y esquirlas), puertas con candado y llaves, cofre lacado, armas arrojadizas que se clavan y mesas de forja para mejorar armas.
- **Hito 6.6** Ampliación: 6 sectores en dos zonas con **jefes shinobi** (Sōkan y Yūgiri), 10 shinobi con habilidades, movimiento diagonal, kiro que se recupera con el tiempo, 40 técnicas por afinidad con grimorio, equipo sin identificar (encantado o maldito), 11 pociones y 12 pergaminos sin identificar, mercader tras cada jefe, enemigos que persiguen a través de puertas, nivel controlado (uno por sector despejado) y estética que cambia al caer cada jefe.
- **Hito 6.7** Ajustes tras probar el 6.6: las pociones recogidas ya no revelan lo que son; sin tónicos ni ungüentos (hay Poción de Sanación y Poción de Kiro Mayor, y **una Poción de Sanación asegurada por fase**); el equipo tarda 20 rondas en identificarse (lo maldito se revela al equiparlo y no se quita sin purificarlo); arbustos en los pasillos; **Lanzar Roca** sustituye a Fortaleza de Pizarra; los enemigos ya no disparan a través de muros; diagonales al cortar esquina cuando hay hueco; **hasta 6 técnicas equipadas** sin sustituir ninguna antes; **Sustitución deja un tronco señuelo**; manuales de técnica mucho más raros; la estética cambia de verdad tras el jefe (Raíces Hundidas, tierra parda con hongos luminosos); los clones y el tronco reciben daño de los jefes; **jefes rediseñados** (escudo de tablillas y empujones de Sōkan; hilo que arrastra, redes que atan y kawarimi con marioneta explosiva de Yūgiri) y **segunda afinidad** como recompensa del primer jefe.
- **Hito 6.8** Tras probar el 6.7: **un protagonista distinto por afinidad** (Ren Sorae, Jūrō Kurobane, Tōma Shirasagi, Mizuna Aoyagi y Momoka Iwase, con su pelo, ropa y rasgos propios), la diagonal con dos flechas cuesta un solo turno, **confirmación al reiniciar**, **mover, atacar e interactuar con clic o toque** (con viaje automático y camino previsto) y la lista de ideas `doc/12_ideas_y_mejoras.md`.
- **Hito 6.9** Fuerza, terreno vivo, joyas, fusiones, compañero y eco: **se empieza a puños** y las armas exigen **Fuerza** (Poción de Fuerza por jefe; mejorar un arma baja el requisito); **las pociones se lanzan** (la de fuego quema, la de hiel envenena...); **ciclo de afinidades** (Marea > Ascua > Vendaval > Piedra > Rayo > Marea, ×1,5 / ×0,75); **terreno dinámico** (fuego que se propaga, agua que conduce el rayo, muros agrietados); **precipicios** por los que puedes caer al sector de abajo (la mitad de tu vida máxima); **minidesafíos** en cada sector con el objeto necesario asegurado (zarzal → Poción Ígnea, muro agrietado → Sello Explosivo, isla de vacío → Poción de Levitación); **Buscar** (H) y **cámaras ocultas**; **joyas** (anillos y colgantes, algunos malditos); **10 técnicas de fusión** que se desbloquean con un Manual de Fusión; **un compañero único** rescatable en el sector 2 (la afinidad que cubre tu debilidad); y el **eco de tu expedición anterior**, un mini-jefe que suelta tu equipo purificado.
- **Hito 6.10** Tras probar el 6.9: **identificación lenta (150 rondas) y por uso**, también en **anillos y colgantes**; las pociones recogidas **no revelan lo que son**; las pociones se lanzan hasta **9 casillas**; **altar** con 9 ofrendas posibles (muestra 3 al azar); **charcos y precipicios** visibles; **sala secreta** solo una por jefe y con aviso («este sector se siente misterioso»); **menos botín**; icono propio para las **fusiones**; nueva técnica de Rayo **Garra de Relámpago** (carrera de 3 casillas y zarpazo); **animación de Buscar**; el paso en **diagonal** ya no parece un teletransporte; y **música y sonidos** generados por código (teclas **M** y **N**).
- **Hito 7.1** **Mundo por zonas**: el juego empieza en la **Aldea de Hotaru** (santuario-checkpoint, cartel del mundo, mercader, herrero y la Peregrina); desde el cartel eliges destino entre las zonas abiertas (Bosque del Umbral, Raíces Hundidas…), vences al jefe y vuelves a la aldea. Si caes, despiertas en ella (con la mitad de las monedas menos) y la partida se **guarda sola**: al volver, «Continuar tu partida». El diseño completo del Hito 7 (el Círculo de la Campana Hueca, más personajes y desbloqueos) está en `doc/14_hito7_mundo_aldea_circulo.md`. `?linear` conserva el modo de siempre.
- **Hito 6.11** **Personajes jugables**: pantalla de selección con cinco shinobi (Tanque, Apoyo defensivo, Hechicero, Asesino e Invocador), cada uno con **pasiva propia**, estadísticas distintas y un **kit fijo de 3 técnicas**; máximo de 3 técnicas equipadas; maestros y manuales enseñan solo lo que el nivel no da; **armaduras ligera/media/pesada** con requisito de Fuerza; la escalera ya no se bloquea con un vendedor al lado; aviso **«¡Muy eficaz!/Poco eficaz»** sobre el mapa.
- **Hito 7.2** Zonas más largas y mundo con carácter: el **Bosque del Umbral** tiene 5 pisos y las **Raíces Hundidas** 6, y **cada jefe tiene su propio piso** (una arena cerrada); el **Clon de Sombra** se coloca donde tú elijas; **menos armas cuerpo a cuerpo** en el suelo y **arrojadizas con más alcance y más probabilidad de romperse**; la **aldea parece una aldea** (casas, caminos, estanque, árboles, farolillos y puesto, con arte propio); y un **modo debug** (`?debug`) con panel de atajos: invulnerabilidad, saltar a cualquier zona/piso/arena, darse todo el equipo y las técnicas. Las partidas en modo debug no se guardan.
- **Hito 7.3** **Compañeros**: en la **posada** de la aldea eliges un compañero (cualquier héroe salvo el tuyo) y va **siempre pegado a ti**. Se le dan **órdenes gratuitas** (tecla **K**): cuándo ataca (*normal*, *no atacar*, *solo si atacas*) y con qué (*técnicas* mientras tenga kiro, *físico* o *mixto*); se le puede **equipar** arma, vestimenta y joyas, darle **pociones** (se las bebe solo y, si te ve mal, te da una) y **armas arrojadizas** (las recoges del suelo y vuelven a su carcaj). En la aldea el **baúl** guarda lo que quieras y, al cambiar de compañero, todo su equipo vuelve al baúl y al elegir al nuevo te pregunta qué le das.
- **Hito 7.4** **Reclutar compañeros por el camino**: los otros shinobi ya no están en la posada desde el principio, hay que **ganárselos** y cada uno de una forma distinta: **hablar** con Mizuna (Umbral, piso 3: solo una respuesta la convence), **desafiar** a Tōma (Umbral, piso 5: un duelo a muerte contra su rival), **liberar** a Jūrō (Raíces, piso 4: está atado en la sala más custodiada), **entregarle** algo a Momoka (Raíces, piso 6: 3 esquirlas o 40 monedas) y **pagar** a Ren (visita la aldea al completar el Umbral: 30 monedas). La posadera cuenta dónde está cada uno (**rumores**), un recluta pendiente vuelve a esperarte si repites la zona, y el que tú juegas nunca aparece. En `?debug`, «Reclutar a todos».
- **Hito 8.0** Ajustes tras probar el 7.4: **se sube de nivel por experiencia** (ya no uno por piso), la 2.ª técnica del kit llega al nivel 4 y la 3.ª al 8, **menos pociones y pergaminos y de uno en uno**, Sayoko y el altar pasan a las Raíces, animación del veneno y de las pociones lanzadas, y el **modo debug se activa con 10 toques seguidos sobre la semilla**.
- **Hito 8.1** **Campaña larga**: nueve zonas (69 pisos) con jefes propios — Sōkan, Yūgiri, Kagaribi, Raikō, Gyōkō, Hōshi, Kūkyo, Kogarashi y Ōkane, el Badajo Mayor—, 28 enemigos nuevos que escalan por tramos, maestros, altares y notas de lore en cada zona.
- **Hito 8.4** **Ecos Primordiales**: siete jefes opcionales en cámaras que cuelgan de cada zona. Tras vencerlos eliges: **sellarlos en ti** (máximo 2; técnica «Despertar»), **en un compañero** (bonus de portador) o **liberarlos**.
- **Hito 8.3** **Equipo y fabricación**: hacha, martillo, hojas gemelas y arco con mecánica propia; ~40 armas, ~20 vestimentas y 23 joyas por tramo de zona; materiales, recetas y pestaña **Fabricar** en la forja.
- **Hito 8.2** **Encargos**: tablón en la plaza con **19 misiones secundarias** (cazar, duelos contra 9 shinobi con nombre, entregar materiales, despejar sectores), hasta 4 activas, equipo único solo por encargo y mejoras de la aldea como recompensa.
- **Hito 8.5** **El final**: Ōkane deja la **Campana Mayor** y debes decidir su destino — **Silencio**, **Portador**, **Armonía**, **Alba** (el verdadero, con requisitos) o **Tañido**, que despierta al **Gran Eco** como combate final. Pantalla de desenlace y epílogos por compañero. Detalle en `doc/15_hito8_campana_final.md`.
- Siguiente: revisar el balance de la campaña completa, más personajes jugables desbloqueables (hay que desacoplar afinidad y héroe), venta de objetos y encantamientos, finales persistentes entre partidas y pruebas en dispositivos reales.

### Contenido

- **Afinidades:** Ascua, Marea, Vendaval, Piedra y Rayo. Se sortea una al empezar; cada una tiene 5 técnicas que se desbloquean por nivel y 3 que se aprenden (manuales o maestros), más 2 comunes. Al derrotar al **primer jefe eliges una segunda afinidad entre dos al azar**: aprendes su técnica más básica y con cada nivel desbloqueas la siguiente. Se llevan hasta 6 técnicas equipadas (no hay que sustituir ninguna hasta llenarlas) y el resto queda en el grimorio. Detalle en `doc/08_biblia_de_contenido.md`.
- **Enemigos:** monstruos (Acechador de Hollín, Cuervo de Sal, Larva de Piedra, Lobo de Raíz, Espora Flotante) y shinobi con habilidades (Aprendiz Renegado, Tirador de Junco, Espadachín de Laca, Rastreador del Hilo Gris, Monje Hueco, Acólito de la Campana, Adepto de la Brasa, Envenenador de Raíz, Sellador Invocador, Maestro del Trueno). **Jefes:** Sōkan, Predicador Hueco (sector 3: escudo de tablillas, empujones y robo de kiro) y Yūgiri, el Hilo Roto (sector 6: hilos que arrastran y atan, marionetas explosivas y furia desde la fase 2).
- **Fuerza y armas:** empiezas sin arma (puños). Cada arma exige Fuerza (3 al empezar; kunai y látigo 3, lanza y hoja afilada 4, hoja de ceniza 5); sube con la Poción de Fuerza (una por jefe, asegurada antes de llegar a él) y baja el requisito al mejorar el arma en la forja. **Joyas:** un anillo y un colgante con efectos pasivos (los malditos traen un precio oculto). **Compañero:** se elige en la posada de la aldea (ver Hito 7.3); en el modo `?linear` sigue siendo el prisionero del sector 2. **Eco:** si tu expedición cae, la siguiente se topa con tu eco; vencerlo libera tu equipo. Se guarda un único registro local (`localStorage`).
- **Objetos:** armas y vestimentas **sin identificar** que pueden estar encantadas o malditas (se identifican tras **150 rondas** puestas, menos cuanto más las uses; las malditas se revelan al equiparlas y no se quitan hasta purificarlas; **las joyas también**); pociones y pergaminos de ninjutsu que se identifican al usarlos (cada afinidad reconoce una de cada clase; una Poción de Sanación asegurada por fase); manuales de técnica (raros: cofres lacados, cámaras selladas o mercader); mercader tras cada jefe; mesas de forja que mejoran armas y purifican lo maldito.
- **Nivel:** se sube por **experiencia** (30 + 20 por nivel, máximo 50) y se gana un bonus al despejar un sector.
- **Visión:** los enemigos solo disparan o atacan a distancia si hay línea de visión mutua (no a través de muros ni de esquinas cerradas). Se puede cortar una esquina en diagonal si al menos una de las dos casillas contiguas está libre.
- **Sigilo:** los arbustos (también en los pasillos) y las puertas cerradas tapan la visión; escóndete, sorprende (×2 de daño) o rodea. Pero cuidado: un enemigo que te ha notado te sigue desde lejos.
- **Mapas:** el tamaño de casilla en pantalla es solo de presentación; la cámara sigue al jugador, hace zoom y se puede arrastrar. El tamaño del mapa se configura en `src/content/balance.ts`.

### Estructura

```text
src/core/          reglas puras: estado, comandos, turnos, combate, grid, rng
src/content/       datos: técnicas, afinidades, objetos y equipo, enemigos, balance
src/dungeon/       generador de sectores, colocación de enemigos, parser de salas ASCII
src/presentation/  escena Phaser y motor gráfico propio (art/: tiles, personajes, iconos, efectos, renderizador)
src/ui/            HUD, menú, minimapa y estilos (DOM)
src/tests/         pruebas (Vitest)
```

### Decisiones aplicadas del documento de decisiones

- Movimiento en 8 direcciones (se añadió tras probar el Hito 6.5).
- Extracción voluntaria no disponible (`Extract` se rechaza con mensaje).
- Mapa con niebla: solo se ve lo visitado; los enemigos solo se dibujan dentro del rango de visión.
- Combate en el mismo mapa, sin pantallas aparte.
- Sin tamaño de tile fijo: mapas grandes con cámara y zoom.

### Reglas de calidad del núcleo

Una acción inválida devuelve el mismo estado y no consume turno; una válida activa una sola ronda enemiga.
La regeneración natural de vida es de 1 cada 10 rondas.
La aleatoriedad usa una semilla guardada en el estado (nunca `Math.random()`).
El estado es JSON plano, listo para guardado versionado (`schemaVersion`).

### Originalidad

Universo, nombres, técnicas y diseños propios. No se usan recursos de Naruto ni de otras franquicias.
Todo el arte está dibujado por código dentro del proyecto (`src/presentation/art`): sin assets externos ni licencias de terceros.
