# Plan de pruebas y criterios de aceptación

## 1. Movimiento
Probar casilla libre, pared, borde de mapa, enemigo ocupando destino y acción inválida. Las acciones inválidas no deben consumir turno.

## 2. Turnos
Una acción válida activa una sola ronda enemiga. Una acción inválida no activa enemigos. Enemigos derrotados no actúan. No aceptar entradas dobles mientras se resuelve una ronda.

## 3. Kiro y técnicas
Verificar coste exacto, rechazo si no hay energía suficiente, alcance, línea de visión, área de efecto, objetivos válidos y estados aplicados. Una técnica no debe gastar recursos si falla la validación.

## 4. Combate
Probar daño mínimo, defensa, muerte, curación, estados periódicos y ataques de área. Verificar que el registro explique qué ocurrió.

## 5. Procedural
Probar cientos/miles de semillas: entrada y salida conectadas, sin enemigos en paredes, sin solapamientos sólidos, botín alcanzable, dimensiones válidas y resultado reproducible.

## 6. Progresión
Verificar experiencia, desbloqueos, requisitos de técnica, linaje y transformación. No permitir desbloqueos duplicados ni estados imposibles tras cargar partida.

## 7. Guardado
Guardar/cargar conserva estado; datos corruptos no bloquean el juego; versionado y migración funcionan; cerrar la pestaña no deja guardado parcial.

## 8. UX y compatibilidad
Probar teclado, ratón y táctil; tamaños de pantalla; Chrome, Firefox y Safari actuales. Confirmar que costes, alcance y telegráficos son legibles.

## 8.0 Hito 9.6 (último)
760 pruebas (Vitest, 47 archivos). `hito96.test.ts` (24): un enemigo por casilla (con la prueba que falla sin el arreglo), emboscada tras una puerta (solo la primera vez), `Drop` (5 casos), forja, Kohaku y Ginjirō con el baúl (primero mochila, luego baúl; en misión no cuenta), salida en nicho en zonas naturales, cofres en el interior de la sala (80 semillas × 6 sectores) y reclutar en misión (se une, pregunta, esperar, sustituir con el equipo al baúl, guardado JSON). Verificado en Chromium: pregunta de sustitución, botones de tirar, levitación, salida del bosque y hoja de uniformes, sin errores de consola.

## 8.1 Estado de las pruebas automáticas (Hito 6.10)
459 pruebas (Vitest) sobre el núcleo, el generador y los datos de contenido. Cubren, entre otras cosas: fuerza y requisitos de armas, ciclo de afinidades, pociones arrojables, reacciones del terreno, caída por precipicios (no letal, aterrizaje lejos de enemigos), minidesafíos con el objeto asegurado y alcanzable en 150 semillas, cámaras ocultas, joyas (identificación, maldiciones, purificación), las 10 técnicas de fusión (requisito de ambas afinidades, ventaja elemental, Manual de Fusión, mercader y bibliotecas), compañero (generación sin cortar caminos en 30 semillas, rescate, caída y reaparición) y eco (registro, sector, colocación sin alterar el resto, botín purificado). La simulación `echo` (duelo con un bot que no esquiva, 25 combinaciones de afinidad por sector) dio: con hoja y cota ≈ 90 % de victorias; a puños y sin armadura ≈ 65 %; con compañero entre 72 % y 100 %. Desde el Hito 6.11 cubren además los cinco personajes (estadísticas de salida, kit por nivel, tope de 3 técnicas, las cinco pasivas y lo que enseñan maestros y manuales), la escalera con vendedor, el aviso de efectividad las armaduras por clase y el Pergamino de Revelación de un solo objeto (elección, bloqueo de órdenes, anillos y pociones) y, desde el Hito 7.1, el mundo: la aldea (mapa, PNJ, santuario, Peregrina), viajar a una zona, completarla y abrir la siguiente, repetirla sin jefe, caer y despertar con la mitad de las monedas, y que el estado se guarde y se recupere como JSON. Verificado a mano en Chromium (escritorio 1280×720 y móvil 390×780) sin errores de consola.
Añadidas en el Hito 6.10: identificación a 150 rondas y por uso (armas, vestimentas y joyas), altar con 3 de 9 ofrendas distintas entre semillas, charcos y precipicios generados (150 semillas), reducción de botín, sala secreta una por fase, Garra de Relámpago, icono de fusión; y para la presentación, el **mapa de sonidos** (`cuesFor`, `moodFor`), un **contexto de audio falso** que comprueba que los 48 efectos y la música se programan sin NaN, sin rampas a 0 y por debajo de un volumen razonable, el **compositor** (reproducible, dentro de la escala, tambores solo con tensión), el evento `PlayerSearched` y la regla de la **diagonal** (`isTeleport`).
Comprobación en Chromium (escritorio 1280×720 y móvil 390×780): el audio no existe hasta el primer gesto y después corre; la música y los efectos suenan sin saturar y **M / N / botones** los silencian y recuerdan; el paso en diagonal pasa por posiciones intermedias; Buscar crea efectos visuales; se ven charcos, precipicio y el icono de fusión; sin errores de consola. Los efectos y la música también se renderizaron sin altavoces para medir pico, RMS y desplazamiento de continua. **No se ha podido escuchar nada**: falta una prueba de oído.

## 9. Salida de beta
Sin errores críticos conocidos, mapas válidos, bucle completo, guardado recuperable, controles claros, rendimiento aceptable y licencias documentadas.

## 8.2 Estado de las pruebas automáticas (Hito 7.3)
500 pruebas (Vitest, 34 archivos). El Hito 7.2 añadió pruebas de zonas largas y arena (el piso del jefe, el número de pisos de cada zona), del Clon de Sombra colocable, del alcance y la rotura de las arrojadizas y del modo debug (comandos, invulnerabilidad, saltos, que no se guarde). El Hito 7.3 añade `hito73.test.ts` (27 pruebas): posada (ofertas, elegir, despedir, el equipo pasa al baúl y se conservan las órdenes), órdenes gratuitas, estadísticas con equipo, dar/quitar con intercambio, restricciones (sin identificar, maldito, poción desconocida), gratis en la aldea y con turno fuera, baúl (guardar, sacar, adyacencia), recorrido JSON, combate (normal, no atacar, solo si atacas, físico con arma, técnicas con kiro y sin él, se mantiene a tu lado, la vestimenta reduce el daño), pociones (se bebe sola y se la da al jugador), arrojadizas (lanzar, rotura, recoger y devolver al carcaj), curación de Marea, equipo conservado al caer y escalado con el nivel. Verificado a mano en Chromium (1280×720 y 390×780): elegir compañero, equiparlo desde la ventana, guardar en el baúl y una pelea en el Umbral (técnica «Aguja Resonante» y shuriken lanzado), sin errores de consola.

## 8.3 Estado de las pruebas automáticas (Hito 7.4)
535 pruebas (Vitest, 35 archivos). `hito74.test.ts` (35 pruebas) cubre: los datos (cinco métodos distintos, pisos dentro de la zona y nunca el de jefe, uno o dos héroes por zona juegues con quien juegues, diálogos y rumores, rivales no contables), la posada (empieza sin nadie y con cuatro rumores, no se puede llamar a un desconocido, el rumor no gasta la opción, el héroe conseguido entra en la lista), la colocación (en su piso y solo ahí, nunca el héroe que juegas, **el sector es idéntico con o sin recluta** y nada queda aislado en 25 semillas, prisionero en la sala más custodiada, aviso al entrar, reaparece al repetir la zona, recorrido JSON), y cada método: charla (respuesta equivocada y correcta), duelo (aparece con las estadísticas del piso, no cuenta para el sector, vencerlo recluta y suelta botín, no hay dos duelos a la vez, huir lo deja sin hacer), rescate, entrega (sin recursos, con esquirlas, con monedas) y pago (solo tras el Umbral, 30 monedas, no repone el género del mercader), además del camino completo hasta llamarlo desde la posada. Verificado a mano en Chromium (1280×760 y móvil 420×800) con el juego empaquetado: la charla con Mizuna, el duelo con Tōma (burbuja roja, técnica con aviso, victoria y botín), el rescate de Jūrō, la entrega de Momoka con el aviso de lo que falta, Ren en la aldea y su pago, y la posada con rumores; sin errores de consola.

## 8.4 Estado de las pruebas automáticas (Hito 8.5)
623 pruebas (Vitest, 41 archivos). Bloques del Hito 8: `hito80` (nivel por experiencia, técnicas tardías, objetos de uno en uno), `hito81` (campaña de nueve zonas, jefes, escalado de enemigos), `hito82` (encargos: aceptar, avance, cobrar, shinobi con nombre, equipo único, mejoras de la aldea), `hito83` (armas nuevas, equipo por tramos, materiales y fabricación), `hito84` (Ecos: cámaras, destinos, técnica Despertar, capacidad) y `hito85` (Campana aún sin salida, cinco desenlaces y sus requisitos, Gran Eco con vida según Ecos, ayuda de los Ecos liberados, finales guardados). Verificado a mano en Chromium (1280×760): tablón y menú, forja con Fabricar, Campana Mayor, pantalla de desenlace y combate contra el Gran Eco, sin errores de consola.
**No se ha hecho** una partida completa de principio a fin ni una revisión de balance de toda la campaña.

## 8.5 Estado de las pruebas automáticas (Hito 9)
736 pruebas (Vitest, 46 archivos). Bloques del Hito 9: `hito90` (potenciadores en %, cámaras ocultas, salidas y paredes), `hito91` (huecos, pilas, bolsas, desborde, venta), `hito92` (efectos de arma, resonancia, Kohaku, legendarias, arrojadizas imbuidas), `hito93` (ingredientes, recetas, aprender, fabricar) y `hito94` (plantel de 16, kits, once pasivas, reclutas por cada método, desbloqueo persistente, migración del guardado v16 → v17 y eco antiguo sin `hero`). Verificado a mano en Chromium (1280×900 y 1280×760): selección con dos héroes y doce siluetas, tecla 4 con un tercer héroe desbloqueado, regalo de hierbas a Sōjirō y duelo con Gōdai, sin errores de consola. El CI (tipos, lint, pruebas y compilación) y la publicación en GitHub Pages pasan en cada hito.
