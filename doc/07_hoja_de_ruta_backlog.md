# Hoja de ruta y backlog

Los tiempos dependen de experiencia, disponibilidad y producción de arte. Priorizar hitos verificables sobre fechas rígidas.

**Estado (22-nov-2026):** Hitos 0 a 5 completados en el prototipo (código en la raíz de este repositorio), más el **Hito 5.5** (sigilo, armas y arte), el Hito 6 (vertical slice), el **Hito 6.5** (botín, llaves y forja) el **Hito 6.6** (ampliación: 6 sectores, jefes shinobi, objetos sin identificar, tienda y nuevos controles) el **Hito 6.7** (ajustes tras probarlo: jefes rediseñados, segunda afinidad, 6 técnicas, tronco señuelo, identificación por tiempo) el **Hito 6.8** (protagonista por afinidad, diagonal en un turno, clic/toque, confirmación al reiniciar) el **Hito 6.9** (fuerza y puños, pociones arrojables, ciclo de afinidades, terreno dinámico, precipicios, minidesafíos, buscar, joyas, fusiones, compañero y eco) y el **Hito 6.10** (identificación lenta y por uso también en joyas, altar variado, charcos y precipicios visibles, sala secreta por fase, menos botín, Garra de Relámpago, icono de fusión, animación de Buscar, paso diagonal animado, música y sonidos). Siguiente: Hito 7 (en curso: 7.1–7.4 hechos; ver `14_hito7_mundo_aldea_circulo.md`).

## Hito 0 — Preproducción
- [x] Confirmar nombre provisional, resolución y tamaño de tile. *(Nombre provisional; el tile de pantalla no es fijo: zoom de cámara.)*
- [x] Crear repositorio Git.
- [x] Crear proyecto TypeScript + Vite + Phaser.
- [x] Configurar Vitest y lint.
- [x] Mostrar una escena en navegador. *(Probado con un Phaser sustituto sobre Chromium; falta una primera ejecución con `npm run dev` y Phaser real.)*
**Aceptación:** el proyecto arranca y compila.

## Hito 1 — Cuadrícula
- [x] Mapa de tiles.
- [x] Movimiento ortogonal.
- [x] Colisiones.
- [x] Cámara y escala pixel art. *(Zoom con rueda y +/−.)*
- [x] Controles de teclado.
**Aceptación:** moverse por una sala sin atravesar paredes.

## Hito 2 — Turnos y enemigo
- [x] Modelo de acciones.
- [x] Motor de turnos.
- [x] Enemigo que persigue.
- [x] Esperar turno.
- [x] Mensajes de combate.
**Aceptación:** cada acción válida provoca exactamente una respuesta enemiga.

## Hito 3 — Combate y kiro
- [x] Vida y daño.
- [x] Ataque básico.
- [x] Reserva de kiro.
- [x] Una técnica elemental. *(Hecho: diez, dos por afinidad.)*
- [x] Muerte y reinicio.
**Aceptación:** combate táctico completo con costes visibles.

## Hito 4 — Recompensas
- [x] Cofre.
- [x] Consumible.
- [x] Equipo básico. *(Arma y vestimenta, se equipa lo mejor.)*
- [x] Experiencia. *(Niveles, mejora de recursos y técnica avanzada al nivel 3.)*
- [x] Escalera/cambio de sector.
**Aceptación:** explorar, combatir, recoger y avanzar.

## Hito 5 — Generación procedural
- [x] Generador de salas.
- [x] Conexión de salas.
- [x] Entrada y salida alcanzables.
- [x] Colocación de enemigos y botín.
- [x] Semilla reproducible.
- [x] Pruebas sobre muchas semillas. *(150 semillas × 3 sectores.)*
**Aceptación:** mapas conectados y sin entidades dentro de paredes.

## Hito 5.5 — Sigilo, armas y arte (tras probar el prototipo)
- [x] Arbustos y puertas: tapan la visión, se puede esconder uno, los enemigos solo actúan si te ven (alerta, rastro, golpe furtivo ×2).
- [x] Armas cuerpo a cuerpo: hoja, látigo (alcance 2) y lanza (atraviesa); equipar gasta un turno.
- [x] Armas arrojadizas: shuriken, kunai arrojadizo y senbon; se gastan o se recogen del suelo.
- [x] Menú de personaje (Tab): Estado, Técnicas, Objetos, Armas y Mapa, con descripciones y acciones.
- [x] Motor gráfico propio (vectorial, por sector), personajes y enemigos animados, luz/niebla, efectos de técnicas y armas.
- [x] Controles con ratón/táctil: barra de acciones pulsable y cruceta en pantallas táctiles.
**Aceptación:** esconderse y sorprender es una opción real; el aspecto ya no es de rectángulos de marcador.

## Hito 6 — Vertical slice ninja **[Completado]**
- [x] Un estilo de combate. *(Hoja Errante es la base.)*
- [x] Una afinidad por expedición, sorteada entre cinco (cada una con dos técnicas).
- [x] Seis enemigos: Acechador, Cuervo, Larva, Tirador, **Monje Hueco** (ataque anunciado) y Eco Menor (solo lo invoca el jefe).
- [x] Diez técnicas y consumibles combinados.
- [x] Guardián de sector: **Campanero Sepultado** (sustituido en el Hito 6.6 por el jefe shinobi Sōkan), tres fases con ataques anunciados (`telegraphs`), inmune a aturdimiento y empuje; la salida del último sector queda sellada mientras viva.
- [x] Un evento (**Altar del Eco Roto**, sector 1) y un maestro (**Maestra Sayoko**, sector 2), con decisiones que cuestan algo.
- [x] Diálogos con jefe y PNJ de mazmorra, y notas de lore opcionales (pergaminos que se recogen al pisarlos, pestaña Notas del menú).
- [x] Resumen de expedición: causa de la derrota o victoria, estadísticas, reliquia, botón «Nueva expedición».
**Aceptación:** una expedición corta tiene inicio, decisiones, jefe y final. *(Cumplida; 149 pruebas automáticas.)*
**Pendiente de decidir con el equipo:** artesanía de armas y más retroalimentación visual (ver `11_riesgos_y_decisiones_pendientes.md`).

## Hito 6.5 — Botín, llaves y forja (tras probar el vertical slice) **[Completado]**
- [x] Más arbustos (7 grupos por sector).
- [x] Arrojadizas que se clavan en los enemigos y caen al morir; el senbon sube a 4 de daño (ignora defensa, 40 % de perderse).
- [x] Objetos por el suelo (8–12 por sector) y cofres con botín más potente.
- [x] Puertas con candado + llave de hierro; cámara sellada con 3 tesoros.
- [x] Cofre lacado + llave de laca.
- [x] Monedas, esquirlas y botín de enemigos.
- [x] Mesa de forja (sectores 2 y 3): mejoras de armas hasta +3.
- [x] Revisión de Pixel Dungeon (ver `02_sistemas_y_reglas.md` §11.3).
**Aceptación:** explorar compensa; las armas tienen una progresión dentro de la expedición. *(176 pruebas automáticas.)*

## Hito 6.6 — Ampliación tras probar el 6.5 **[Completado]**
- [x] Movimiento en 8 direcciones (Q E Z C, teclado numérico y cruceta táctil con diagonales).
- [x] Cambiar de arrojadiza (V) sin gastar turno.
- [x] Arrastrar el mapa para ver lo ya explorado.
- [x] El kiro se recupera con el tiempo (1 cada 3 rondas; esperar da 2).
- [x] 40 técnicas de afinidad (5 por nivel + 3 que se aprenden por afinidad) y 2 comunes; 4 ranuras, grimorio y sustitución a elección.
- [x] Menos monedas y menos armas/arrojadizas; **tienda tras cada jefe** (mercader).
- [x] Llaves: más visibles, con pista al entrar y marcas en el minimapa.
- [x] Persecución sin límite práctico: los enemigos te siguen incluso a través de puertas.
- [x] 10 shinobi con habilidades propias y monstruos nuevos; **jefes shinobi** Sōkan (sector 3) y Yūgiri (sector 6) en lugar del monstruo-campana.
- [x] Equipo sin identificar con encantamientos y maldiciones (purificación en forja o con pergamino).
- [x] 11 pociones y 12 pergaminos sin identificar al estilo Pixel Dungeon con motivos de ninja; una de cada clase conocida según la afinidad.
- [x] Subida de nivel controlada: un nivel por sector, solo al despejarlo entero. *(Sustituido en el Hito 8.0 por nivel por experiencia.)*
- [x] 3 sectores más (6 en total) y jefe final; estética de zona estable hasta caer el jefe y distinta después.
**Aceptación:** una expedición completa son seis sectores con dos jefes shinobi, tienda y objetos por descubrir. *(237 pruebas automáticas; comprobado en Chromium de escritorio y móvil.)*
**Pendiente de decidir con el equipo:** equilibrio fino de dificultad (ver «Pendientes conocidos») y qué técnicas deben enseñar los jefes.

## Hito 6.7 — Ajustes tras probar el 6.6 **[Completado]**
- [x] Las pociones recogidas ya no revelan lo que son (el aviso usa la apariencia).
- [x] Fuera tónicos y ungüentos: Poción de Sanación y Poción de Kiro Mayor; **una Poción de Sanación asegurada en cada fase** (sectores previos a un jefe).
- [x] Equipo: se identifica tras 20 rondas puestas; lo maldito se revela al equiparlo y no se quita sin purificar.
- [x] Arbustos también en los pasillos (hasta 7 por sector).
- [x] Lanzar Roca sustituye a Fortaleza de Pizarra.
- [x] Línea de visión mutua: los enemigos no disparan ni lanzan ráfagas a través de muros ni esquinas.
- [x] Diagonales: se puede cortar una esquina si una de las dos casillas contiguas está libre.
- [x] Hasta 6 técnicas equipadas (no hay que sustituir ninguna antes de llenarlas).
- [x] Sustitución deja un tronco señuelo que los perseguidores atacan (también el pergamino de Sustitución).
- [x] Manuales de técnica mucho más raros (ni suelo ni jefe: cofres lacados, cámaras selladas y tienda).
- [x] La estética cambia de verdad tras el jefe: Raíces Hundidas pasa a tierra parda con hongos luminosos.
- [x] Los ataques anunciados y los jefes dañan a los aliados (clon, sapo, tronco).
- [x] Jefes rediseñados con mecánicas propias: **Sōkan** (escudo de tablillas, empujón de 3 casillas, robo de kiro, furia en la fase 3) y **Yūgiri** (hilo que arrastra, red que ata, kawarimi con marioneta explosiva, furia desde la fase 2); más vida y daño.
- [x] **Segunda afinidad** como recompensa del primer jefe: eliges entre dos al azar, aprendes su técnica más básica y desbloqueas el resto con cada nivel.
- [x] Arte: tablilla, marioneta, tronco, burbuja de escudo y efectos nuevos; ventana de elección de afinidad (escritorio y móvil).
**Aceptación:** los dos jefes juegan distinto y exigen leer sus señales; una expedición ofrece decisiones de build más tempranas. *(261 pruebas automáticas; comprobado en Chromium de escritorio y móvil. Simulaciones de duelo con un bot que falla el 25 % de las esquivas: Sōkan ≈ 68 % de victorias a nivel 4 y Yūgiri ≈ 88 % a nivel 6, con 2 pociones de sanación.)*
**Pendiente de decidir con el equipo:** equilibrio fino de los jefes con jugadores reales (Sōkan podría resultar duro como primer jefe), y qué técnicas debe enseñar cada jefe además de la afinidad nueva.

## Hito 6.8 — Ajustes tras probar el 6.7 **[Completado]**
- [x] La diagonal cuesta un solo turno: el motor ya lo cumplía (verificado), el fallo era que dos flechas pulsadas a la vez daban dos movimientos; ahora se fusionan en una diagonal (`presentation/chords.ts`).
- [x] **Un protagonista distinto por afinidad**: Ren Sorae (Vendaval, rubio), Jūrō Kurobane (Ascua, moreno de melena larga), Tōma Shirasagi (Rayo, pelo blanco), Mizuna Aoyagi (Marea, mujer de pelo azul) y Momoka Iwase (Piedra, mujer de pelo rosa). Originales; nombre y apodo en el HUD, el menú y el registro inicial.
- [x] **Confirmación al reiniciar** (R o botón del menú) cuando hay una partida en curso.
- [x] **Mover, atacar e interactuar con clic o toque**, con viaje automático interrumpible y camino previsto con el ratón (`core/travel.ts`).
- [x] Lista de ideas y mejoras basada en Pixel Dungeon, el género ninja y otros juegos: `12_ideas_y_mejoras.md`.
**Aceptación:** una diagonal gasta un turno en teclado, clic y táctil; cada afinidad se reconoce a simple vista; no se pierde una partida por pulsar R sin querer. *(289 pruebas automáticas; comprobado en Chromium de escritorio y móvil.)*
**Pendiente de decidir con el equipo:** si los protagonistas tendrán pasivas propias (ver `12_ideas_y_mejoras.md` §2), y falta un gesto para inspeccionar en el móvil (pulsación larga), ya que tocar ahora actúa.

## Hito 6.9 — Fuerza, terreno vivo, joyas, fusiones, compañero y eco **[Completado]**
Pedido el 21-nov-2026 (pociones arrojables y minidesafíos de nivel) más las ideas de `12_ideas_y_mejoras.md` que el equipo eligió. Se entregó en tres bloques.
**Bloque 1 — Fuerza y afinidades**
- [x] **Se empieza sin arma, a puños.** Cada arma exige **Fuerza** (base 3): kunai/látigo 3, lanza 4, hoja afilada 4, hoja de ceniza 5. La **Poción de Fuerza** (+1) es única por jefe y está asegurada en la fase, antes de llegar a él; **mejorar un arma en la forja baja 1 su requisito por nivel**. Sin Fuerza suficiente no se puede empuñar.
- [x] **Las pociones se lanzan** (Tab → Objetos → Lanzar; alcance 5, radio 1): la Ígnea quema, la de Hiel envenena, la Niebla ciega, la Estridente atrae; las buenas se derraman sin efecto. Beberse una mala te daña a ti. Nueva **Poción de Levitación**.
- [x] **Ciclo de afinidades** Marea > Ascua > Vendaval > Piedra > Rayo > Marea: todos los enemigos tienen afinidad; ×1,5 al vencerla y ×0,75 al perder. Gema y flecha sobre cada enemigo, y armas encantadas con afinidad.
**Bloque 2 — Terreno vivo y minidesafíos**
- [x] **Reacciones en el terreno** (idea §1.2): el fuego prende arbustos, zarzas y puertas y se propaga; el agua deja charcos; el rayo electrifica el agua conectada (también te daña si estás dentro y no levitas); el viento aviva las llamas; la roca y los Sellos Explosivos derriban **muros agrietados**.
- [x] **Precipicios**: se puede saltar al sector de abajo (confirmación previa) a cambio de **la mitad de tu vida máxima** (nunca mata: deja al menos 1). Aterrizas lejos de los enemigos y estos no actúan esa ronda. La levitación permite cruzarlos (si caduca sobre el vacío, caes).
- [x] **Minidesafío por sector** (zarzal que quemar, muro agrietado que derribar, isla de vacío que cruzar levitando) con **el objeto necesario asegurado y a la vista** en el mismo sector (brilla en el suelo) y un cofre de recompensa.
- [x] **Buscar** (tecla **H**, botón 🔍): varias rondas tanteando las paredes; **cámaras ocultas** (cofre, alijo, santuario, tesoro, biblioteca, emboscada), casi siempre con algo bueno. Caminar junto a una pared secreta también puede revelarla.
**Bloque 3 — Joyas, fusiones, compañero y eco**
- [x] **Joyas**: ranuras de **anillo** y **colgante** con efectos pasivos (14 joyas, 5 malditas con precio oculto), identificadas al ponerlas y purificables (§11.8 de `02_sistemas_y_reglas.md`).
- [x] **Técnicas de fusión** (idea §1.3): una por pareja de afinidades (10), solo para quien domina **ambas**, que se **desbloquean aparte** con un **Manual de Fusión** (mercader tras el primer jefe y bibliotecas ocultas desde el sector 4).
- [x] **Compañero único**: un **prisionero** atado en el sector 2, de la afinidad que **cubre tu debilidad**; lo liberas y te sigue entre sectores (idea «otros protagonistas como compañeros»).
- [x] **Eco de la expedición anterior** (parte del §4 de `12_ideas_y_mejoras.md`): al morir se guarda en el navegador y la siguiente expedición lo encuentra como mini-jefe en un sector sin jefe; al vencerlo suelta tu equipo, purificado.
- [x] Corregido sobre la marcha: la tecla de Buscar chocaba con la diagonal Z (↙); ahora es **H**.
**Aceptación:** una expedición ofrece decisiones nuevas en cada sector (qué quemar, qué cruzar, qué rescatar, qué joya llevarte) sin que nada obligatorio dependa de la suerte. *(386 pruebas automáticas; comprobado en Chromium de escritorio y móvil. Duelo contra el eco con un bot que no esquiva: ~90 % de victorias con hoja y cota, ~65 % a puños y sin armadura, y 72–100 % con compañero.)*
**Pendiente de decidir con el equipo:** el legado **permanente** del eco (hoy solo suelta el equipo; el resto es del Hito 7); si el compañero debe poder equiparse o tener técnicas propias; cuántas técnicas de fusión por partida (hoy una, la de tu pareja de afinidades); equilibrio de precios de joyas, manual de fusión (60 monedas) y purificación con jugadores reales.

## Hito 6.10 — Ajustes tras probar el 6.9 **[Completado]**
Pedido el 22-nov-2026 tras una partida con el Rayo. Se entregó en dos bloques (reglas y presentación).
**Bloque 1 — Reglas y contenido**
- [x] **Identificación más lenta y por uso.** Armas, vestimentas **y joyas** (anillos y colgantes) tardan **150 rondas** puestas en identificarse (`BALANCE.identifyTurns`). Usarlas lo acelera: cada golpe dado con el arma suma 3 rondas, cada golpe recibido con la vestimenta 3, y cada golpe dado o recibido con una joya puesta 2 (`BALANCE.identifyUse`). Lo maldito sigue revelándose al instante al equiparlo. El menú muestra el progreso («identificación 37/150»).
- [x] **Las pociones recogidas no revelan lo que son**: la Poción de Fuerza ya no se conoce de entrada y los objetos de los minidesafíos (Ígnea, Levitación, Sello Explosivo) aparecen **sin identificar, en pila de 2**. El mensaje del sector dice dónde buscar, pero nunca nombra el objeto; se pueden **lanzar o probar** junto al obstáculo.
- [x] **Pociones: alcance de lanzamiento 9** (antes 5; radio 1).
- [x] **Altar del Eco Roto con variedad:** una reserva de **9 ofrendas** (sangre, plegaria, acero, temple, ayuno, moneda al pozo, esquirlas al fuego, visión del eco, limosna al santuario) de las que cada altar muestra **3 al azar**, fijadas por la semilla del sector. Nuevos costes (monedas, esquirlas) y ganancias (identificar todo tu equipo y joyas; recibir objetos).
- [x] **Charcos y precipicios visibles:** cada sector (salvo los de jefe) trae **1–2 charcos naturales** permanentes (`PERMANENT_HAZARD`, los apaga el fuego) y **un sector sin jefe por fase tiene precipicios**; los charcos conducen el rayo desde el principio.
- [x] **Sala secreta como mucho una por jefe** (sectores 1–2 y 4–5), no en todos, y el registro avisa al entrar: «Este sector se siente misterioso…». Se descubre con Buscar (H).
- [x] **Menos botín por el suelo:** 3–5 objetos por sector (antes 6–9), cámaras selladas en el 50 % de los sectores (antes 75 %) y cofres lacados en el 40 % (antes 60 %).
- [x] **Icono propio para las técnicas de fusión:** medallón dorado partido en diagonal con los colores y los símbolos de las dos afinidades.
- [x] **Garra de Relámpago** (Rayo, se aprende con Sayoko, Tobari o manual; es la primera que se ofrece): te lanzas hasta **3 casillas** en línea recta, golpeas al primer enemigo (8 de daño que ignora defensa) y lo aturdes 1 turno. Kiro 4.
**Bloque 2 — Presentación**
- [x] **Animación de Buscar:** ondas de sondeo punteadas que se expanden desde el ninja, una lupa que gira a su alrededor y, si aparece una puerta oculta, polvo, destellos dorados y una onda en su casilla (evento nuevo `PlayerSearched`).
- [x] **El paso en diagonal ya no «teletransporta»**: el renderizador trataba cualquier cambio de casilla con distancia de Manhattan > 1,6 como un salto instantáneo y la diagonal mide 2; ahora usa la distancia real (√2) respecto a la casilla lógica anterior (`art/motion.ts`).
- [x] **Música y sonidos sintetizados** (sin archivos): 48 efectos por evento del juego (pasos, golpes por tipo de arma, técnicas por afinidad, cofres, pociones, identificar, subir de nivel, jefes, derrota, victoria...) y una **música generativa** (escala pentatónica japonesa, koto, bordón, shakuhachi y tambores taiko) que pasa de **explorar** a **tensión** cuando algo te persigue y a **jefe** contra uno. Teclas **M** (música) y **N** (efectos) y botones 🎵/🔊 en la esquina del mapa; la elección se guarda en el navegador. Empieza con el primer gesto del jugador (política de autoplay) y se pausa con la pestaña oculta.
**Aceptación:** *(418 pruebas automáticas; comprobado en Chromium de escritorio y móvil: el contexto de audio arranca con el primer gesto, la música y los efectos suenan sin saturar —pico ≈ 0,18 con música y ≈ 0,15 con un efecto aislado—, M/N los silencian y se recuerda la elección. Los 48 efectos y la música se renderizaron además sin altavoces para medir nivel y descartar valores no válidos. **Limitación:** nadie ha podido oírlos; pendiente de una prueba de oído.)*
**Pendiente de decidir con el equipo:** si la música generativa gusta o se compone música real; si debe haber un control de volumen (hoy solo activar/desactivar); si la Garra de Relámpago debe ser también una técnica por nivel; cuánto cuesta realmente identificar con 150 rondas en partidas largas.

## Hito 6.11 — Personajes jugables y primeros arreglos **[En curso]**
Pedido el 10-dic-2026 (y el 26-nov, arreglos). El jugador quiere **personajes únicos** con su forma propia de jugar en lugar de «afinidad al azar», un máximo de **3 técnicas** y una **pantalla de selección** antes de empezar.
**Hecho**
- [x] **Cinco personajes jugables** (los shinobi originales de siempre, ahora elegibles): **Momoka Iwase** (Tanque · Piedra), **Mizuna Aoyagi** (Apoyo defensivo · Marea), **Jūrō Kurobane** (Hechicero · Ascua), **Tōma Shirasagi** (Asesino · Rayo) y **Ren Sorae** (Invocador · Vendaval). Cada uno tiene un reparto de estadísticas propio, una **pasiva** que cambia las reglas (Piel de Granito, Marea Viva, Brasa Callada, Relámpago Blanco, Mil Sombras) y un **kit fijo de 3 técnicas** que aprende con los niveles (1.ª al empezar, 2.ª en el nivel 2, 3.ª en el nivel 4). Datos en `content/characters.ts`.
- [x] **Pantalla de selección** (`ui/characterSelect.ts`) al abrir el juego y al reiniciar: tarjeta por personaje con retrato, rol, estadísticas, pasiva y kit; teclas 1-5 o clic; recuerda el último elegido; `?hero=rayo` en la dirección la salta.
- [x] **Máximo de 3 técnicas equipadas** (`BALANCE.techniqueSlots = 3`). Lo que se aprende de más va al grimorio y sustituye a una equipada.
- [x] **Maestros y manuales enseñan lo que el nivel NO da**: las técnicas aprendibles, las comunes y las de tu afinidad que no están en tu kit (`teachableFor`).
- [x] **Escalera con vendedor al lado**: de pie sobre la escalera, la tecla de acción baja (antes hablaba con el vendedor); el mercader ya no aparece a ≤ 2 casillas de la salida.
- [x] **Aviso de efectividad**: «¡Muy eficaz!» / «Poco eficaz» sobre el mapa y en el HUD cuando la afinidad cambia el daño (también el de aliados).
- [x] **Armaduras ligera / media / pesada** (+1 / +2 / +4 de defensa) que exigen Fuerza 3 / 4 / 5.
**Pendiente del 6.11**
- [x] Pergamino de Revelación: identifica **un solo objeto** a elegir (arma, vestimenta, anillo o colgante, poción o pergamino desconocido) mediante una ventana de elección (`state.pick`, orden libre `Pick`); con una única opción se aplica sin preguntar.
- [ ] La tienda debe permitir **vender**.
- [ ] Forma de **encantar armas** (objeto consumible y/o NPC).
**Ideas del jugador** → ahora recogidas y planificadas en el **Hito 7** (documento `14_hito7_mundo_aldea_circulo.md`): organización de renegados propia (el Círculo de la Campana Hueca), recompensa de jefe coherente con cada uno, mapa del mundo por zonas, plantel ampliado con desbloqueos y checkpoints en la aldea.
**Aceptación:** *(Chromium de escritorio y móvil: selección, arranque con el personaje elegido, `?hero=`, reinicio con nueva selección, menú de técnicas con las del kit por desbloquear.)* El resto de pendientes (vender y encantar) pasa al 7.2.

## Hito 7 — Mundo por zonas, aldea con checkpoint, el Círculo y plantel ampliado **[En curso]**
Diseño completo en `14_hito7_mundo_aldea_circulo.md`. Pedido el 10-11 de diciembre de 2026.
**7.1 — Base del mundo [Implementado]**
- [x] **Aldea de Hotaru** (centro): santuario (checkpoint y curación), cartel del mundo (elegir destino), mercader, mesa de forja y la Peregrina (historia y consejos). Mapa fijo sin enemigos.
- [x] **Mapa del mundo por zonas**: Bosque del Umbral (sectores 1–3, jefe Sōkan) y Raíces Hundidas (4–6, jefe Yūgiri); cada zona se abre al completar la anterior. Se elige destino desde el cartel (una opción por zona abierta).
- [x] Al vencer al jefe y cruzar la salida **vuelves a la aldea** y se abre la zona siguiente. Una zona completada se puede **repetir** (otro mapa, sin jefe, sin los objetos garantizados de la primera vez).
- [x] **Checkpoint y muerte**: la aldea es el checkpoint. Si caes, despiertas en ella curado, con la mitad de las monedas menos y sin llaves, y conservas nivel, técnicas, equipo y reliquias. Se cuentan las derrotas.
- [x] **Guardado automático** (`localStorage`, `ecos_del_shinobi.save.v1`) en cada checkpoint y botón **Continuar tu partida** en la pantalla de selección (tecla C).
- [x] Estética propia de la aldea y de cada zona; HUD con zona y piso; sprites de santuario, cartel y Peregrina; `?linear` conserva el modo de siempre.
**7.2 — Zonas largas, aldea y modo debug [Implementado]** *(pedido del 11-dic)*
- [x] Umbral de **5 pisos** y Raíces de **6**, y **cada jefe en su propio piso** (arena cerrada).
- [x] **Clon de Sombra colocable** (eliges la casilla), **armas cuerpo a cuerpo más raras** y **arrojadizas con más alcance y más rotura**.
- [x] **Aldea con aspecto de aldea** (plano 40×26, arte propio).
- [x] **Modo debug** `?debug` con panel de atajos; las partidas debug no se guardan.
**7.3 — Compañeros [Implementado]** *(pedido del 11-dic)*
- [x] **Posada**: se elige compañero entre los héroes desbloqueados (todos menos el tuyo); siempre va pegado a ti.
- [x] **Órdenes gratuitas**: cuándo ataca (normal / no atacar / solo si atacas) y con qué (técnicas / físico / mixto).
- [x] **Equipo, pociones y arrojadizas** para el compañero (solo objetos identificados y no malditos); lo que lanza se recoge y vuelve a su carcaj.
- [x] **Baúl de la aldea**; al cambiar de compañero todo su equipo pasa al baúl y al elegir otro se pregunta qué darle.
- [x] Ventana del compañero (K) y del baúl, con diseño móvil; arte del baúl y la posadera; efectos de sus ataques.
**7.4 — Reclutar compañeros [Implementado]** *(pedido del 15-dic)*
- [x] Los compañeros **no están desde el principio**: `world.heroes` empieza vacía y se llena por el camino, uno o dos por zona.
- [x] Cada uno se gana distinto: **hablar** (Mizuna, Umbral 3), **duelo** (Tōma, Umbral 5), **pagar** (Ren, aldea tras el Umbral), **liberar** (Jūrō, Raíces 4) y **entregar** esquirlas o monedas (Momoka, Raíces 6).
- [x] **Rumores** en la posada (dónde está cada pendiente); el recluta vuelve a esperar si repites la zona; el héroe que juegas nunca aparece.
- [x] Se coloca sin alterar el resto del sector ni cortar pasos; arte con globo («quiere algo» / duelo); botón debug «Reclutar a todos»; 35 pruebas nuevas.
**7.5** El Círculo de la Campana Hueca: lore y diálogos, 3.ª zona y 3.ª Campana, recompensas de jefe coherentes, **vender** en la tienda y **encantar armas** (pendientes del 6.11).
**7.6** Perfil permanente y desbloqueo de personajes **jugables** por hazañas/lugares, tarjetas veladas, `Player.hero` (personaje ≠ afinidad) y los primeros personajes nuevos (con su forma de reclutarlos).
**7.7** Resto del plantel (~15), encuentros de historia con diálogo, zonas 4–6 y Ecos/pactos.
**7.8** Pantalla propia del mapa del mundo, modo clásico (muerte permanente), equilibrio.
**Aceptación 7.4:** *(535 pruebas automáticas; Chromium de escritorio y móvil con el juego empaquetado: hablar con Mizuna, duelo con Tōma, rescate de Jūrō, entrega a Momoka, pagar a Ren en la aldea y rumores de la posada, sin errores de consola.)*
**Aceptación 7.2 y 7.3:** *(500 pruebas automáticas; Chromium de escritorio y móvil: elegir compañero en la posada, darle equipo desde la ventana, guardar en el baúl, ver cómo lanza arrojadizas y usa técnicas en combate, sin errores de consola.)*
**Pendiente de decidir:** balance de la dificultad a lo largo de 13 pisos; si el compañero debería poder morir de verdad en un modo difícil; si, además de reclutarlos, los héroes deben bloquearse como personaje **jugable** (hoy se pueden elegir los cinco; requiere el perfil del 7.6).
**Aceptación 7.1:** *(459 pruebas automáticas; Chromium de escritorio y móvil: elegir héroe → aldea → cartel → zona, caer y despertar con la mitad de las monedas, recargar la página y continuar.)*

## Hito 8.x — Campaña larga, encargos, equipo, Ecos y desenlaces **[Completado]**
Pedido el 15-dic. Detalle en `15_hito8_campana_final.md`. *(La beta web, antes «Hito 8» y luego «Hito 9», pasa a ser el Hito 10 más abajo.)*
- [x] **8.0** Nivel por experiencia, técnicas más tardías, menos pociones y pergaminos, animación de veneno, debug con 10 toques.
- [x] **8.1** Campaña de 9 zonas (69 pisos), 9 jefes, 28 enemigos nuevos, dificultad por tramos.
- [x] **8.2** Tablón de encargos: 19 misiones, 9 shinobi con nombre, 14 piezas de equipo único, mejoras de la aldea.
- [x] **8.3** Hacha, martillo, hojas gemelas y arco; equipo por tramos; materiales, recetas y fabricación.
- [x] **8.4** Siete Ecos Primordiales opcionales: sellar en ti, en un compañero o liberar; técnica Despertar.
- [x] **8.5** Campana Mayor, Gran Eco y cinco desenlaces (Silencio, Portador, Armonía, Alba, Tañido).
- [ ] **8.6** Pendiente: partida completa de prueba y revisión de balance (precios de tienda, economía, XP, materiales), finales persistentes entre partidas, pruebas táctiles reales. *(Personajes extra, vender y encantar: hechos en el Hito 9.)*
**Aceptación 8.5:** *(623 pruebas automáticas; Chromium de escritorio: Ōkane → Campana Mayor → Armonía → pantalla de desenlace, y Tañido con el Gran Eco en combate.)*

## Hito 9 — Inventario, armas, alquimia y plantel de 16 **[Completado]**
Pedido el 17-dic. Detalle en `16_hito9_inventario_armas_plantel.md`.
- [x] **9.0** Potenciadores en %, cámaras ocultas solo con Buscar (`H`) y aviso de aura, salidas en nicho o escalera, paredes y salidas por zona, auras elementales.
- [x] **9.1** Inventario por huecos (12 comunes), cinco bolsas de tres niveles, objetos que no caben quedan en el suelo, venta al 40 %.
- [x] **9.2** Daño base normalizado, efecto propio por arma (rayo, hielo, fuego, viento, piedra, espacio), resonancia con la afinidad, forja porcentual, Kohaku (cristales, encantar, imbuir), siete armas legendarias.
- [x] **9.3** Alquimia con Ginjirō: 12 ingredientes, 21 recetas que se aprenden por dinero, entregas, encargos o zonas.
- [x] **9.4** 16 personajes jugables (empiezas con 2), pasivas y kits propios, 22 técnicas de personaje, desbloqueo persistente, guardado v17.
- [x] **9.5** Documentación y sincronización con el Proyecto.
- [x] **9.6** Ajustes tras probar: un enemigo por casilla, reclutar en misión (se une o pregunta si sustituye), salida del bosque siempre en pared, cofres centrados, levitación animada, sin mesas de forja en misiones, sigilo tras puertas y objetos, tirar objetos, taller con el baúl, uniformes y auras de enemigos.
**Aceptación 9:** *(760 pruebas automáticas tras el 9.6; Chromium: selección de héroe, reclutamiento por regalo y por duelo, sin errores de consola.)*
**Pendiente tras el Hito 9:** balance de la campaña completa con los 16 héroes, finales persistentes, estado propio para «congelado», pruebas táctiles reales.

## Hito 10 — Beta web
- [ ] Pruebas en navegadores principales.
- [ ] Pruebas táctiles. *(Todos los dispositivos móviles son objetivo: hace falta un esquema de control táctil.)*
- [ ] Guardado y recuperación.
- [ ] Optimización y manejo de errores.
- [ ] Pruebas con jugadores.
- [ ] Revisar privacidad y licencias.

## Hito 11 — Posible app
Solo después de validar la web: integrar Capacitor, adaptar safe areas, pausa/reanudación, almacenamiento, iconos, firma y requisitos vigentes de tiendas.

## No implementar aún
Multijugador, PvP, ranking online, tienda con dinero real, cuentas, mundo abierto completo y decenas de clanes. Primero validar el bucle central.

## Pendientes conocidos del prototipo
- Equilibrio: un bot ingenuo que carga contra todo muere casi siempre en el sector 1 o 2 (los enemigos ahora te persiguen desde lejos); el sector 1 se limitó a 5 enemigos. Falta probarlo con jugadores reales: todo está en `src/content/balance.ts` y `enemies.ts`.
- Economía: monedas escasas a propósito; vigilar que la tienda (tras Sōkan y Yūgiri) ofrezca decisiones reales y no sea inalcanzable.
- Grimorio: con 3 ranuras y un kit fijo por personaje, lo que se aprenda con maestros, manuales o la 2.ª afinidad irá al grimorio; valorar si hacen falta más ranuras desbloqueables en el Hito 7.
- Un tirador que retrocede puede alargar la persecución si el jugador no tiene kiro; valorar si debe dejar de huir al quedarse sin espacio o tras N retrocesos.
- Controles táctiles: hay cruceta, barra de acciones pulsables y toque sobre el mapa (mover, atacar, viajar); faltan zoom con pellizco, pulsación larga para inspeccionar y pruebas en dispositivos reales (Hito 10).
- Arte: ya es propio y procedural (ver `05_direccion_artistica_audio.md`). Faltan más fotogramas de animación, altar y sprites de jefe.
- Audio: desde el Hito 6.10 todo el sonido es **sintetizado por código** (sin archivos). Nadie lo ha escuchado todavía con altavoces: hace falta una pasada de oído (volúmenes, timbres, fatiga de la música) y decidir si se mantiene el sonido generado, se compone música real o se contrata.
- Sigilo: revisar con jugadores si el alcance de percepción (8) y las 8 rondas de alerta son justos; los arbustos podrían tener un coste adicional.
- Mejora de armas: implementada (mesas de forja, Hito 6.5). La fabricación desde cero y la alquimia siguen sin decidir.
- Equilibrio del botín: la oferta de monedas/esquirlas y el coste de las mejoras están sin probar con jugadores reales; todo está en `src/content/balance.ts`.
