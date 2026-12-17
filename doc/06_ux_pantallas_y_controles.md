# UX, pantallas y controles

## 1. Pantallas
0. **Selección de personaje** (implementada): al abrir el juego y al reiniciar. Cinco tarjetas con retrato, rol, estadísticas, pasiva y las 3 técnicas del kit (con el nivel en que se aprenden). Teclas 1-5 o clic/toque; marca «Tu último shinobi»; no se puede cerrar sin elegir. En móvil las tarjetas se apilan. `?hero=rayo` en la dirección la salta.
0b. **Continuar** (implementado): si hay una partida guardada, la pantalla de selección muestra arriba «Continuar tu partida» (héroe, nivel, lugar, zonas completadas, derrotas); tecla C o clic. Elegir un personaje empieza de cero y sustituye el guardado en cuanto se llega a un checkpoint.
0c. **Aldea de Hotaru** (implementada): primer mapa de cada partida. Hablar con la Peregrina, el mercader, el herrero, el santuario (rezar = curar y guardar) y el **cartel del mundo** (elegir destino; una opción por zona abierta).
1. Título: nueva expedición, continuar, opciones, créditos.
2. Refugio: preparar equipo, hablar con maestros, desbloquear mejoras.
3. Preparación: estilo, técnicas equipadas, consumibles.
4. Juego: mapa, HUD, registro de combate, botones de acción.
5. Inventario: equipo, sellos, objetos y descripción.
6. Árbol de técnicas: ramas, requisitos y vista previa.
7. Linaje/despertar: progreso, hitos y transformaciones.
8. Pausa y opciones.
9. Derrota/extracción: resumen, botín asegurado y progreso.
10. Bestiario y códice: criaturas, regiones y técnicas descubiertas.

## 2. HUD
Mostrar vida, kiro, estados, sector, técnica seleccionada y registro reciente. Al seleccionar una técnica, resaltar alcance y casillas afectadas. Mostrar coste antes de confirmar.

## 3. Escritorio
- **Mover:** flechas o WASD. **Diagonales:** Q (↖), E (↗), Z (↙), C (↘), o el teclado numérico (7 9 1 3) o Inicio/RePág/Fin/AvPág. Contra un enemigo, atacar; contra un cofre, una puerta con candado, un PNJ o una mesa, interactuar. **Dos flechas pulsadas a la vez (↑ y →, W y D…) se fusionan en una sola diagonal** (ventana de 60 ms; módulo `presentation/chords.ts`), de modo que una diagonal cuesta un único turno; si se mantiene una flecha y se añade otra, la repetición del teclado sigue en diagonal.
- **Espacio:** esperar. **X o Enter:** interactuar (también basta caminar contra el objeto).
- **1–3:** técnicas equipadas (máximo 3). **F:** ataque de alcance. **G:** lanzar (apuntado con flechas/QEZC, Enter confirma). **V:** cambiar de arrojadiza (también al apuntar). **B:** cambiar de arma. **H:** **buscar** (varias rondas tanteando las paredes; la Z ya es la diagonal ↙; en el móvil, el botón 🔍).
- **Tab / I:** menú (Estado, Técnicas con grimorio, Objetos, Equipo, Notas, Mapa). En la forja y en la tienda, 1–9 elige el artículo; Esc o X cierra.
- **Ratón:** mantener pulsado y arrastrar mueve la vista por lo ya explorado (cualquier acción la recentra); rueda o +/− para el zoom.
- **Clic en una casilla** (`GameScene.onTap`, lógica pura en `core/travel.ts`): adyacente = mover, atacar o interactuar como con las flechas (también en diagonal); lejana y ya explorada = **viaje automático** de un paso cada 150 ms por el camino conocido (BFS con diagonales; no atraviesa casillas sin explorar ni enemigos que veas). El viaje se interrumpe si recibes daño, cambia tu estado, ocurre algo más que caminar (recoger, diálogo, enemigo que te nota), hay un ataque anunciado, aparece un enemigo nuevo a la vista, uno se acerca a dos casillas o pulsas cualquier tecla o vuelves a hacer clic. Clic en un enemigo lejano: te acercas hasta quedar a su lado (atacar lo decides tú; con látigo o lanza y el enemigo a tiro, se ataca desde donde estás). Clic sobre ti: esperar, o usar la escalera si estás encima. Con el ratón se previsualiza el camino (puntos) y el destino (marco; rojo = enemigo, dorado = cofre/PNJ/puerta). En el modo de apuntado, un clic mueve el cursor y repetirlo sobre el mismo objetivo lo confirma (en técnicas de línea el clic elige la dirección más cercana).
- **R:** nueva expedición; si hay una partida en curso (turno > 0) **pide confirmación** (S / Intro con «Sí» enfocado confirman, N / Esc cancelan; por defecto el foco está en «No»). También hay un botón «Reiniciar expedición» en Menú → Estado, útil en el móvil. En la pantalla de resultado no se pregunta.

## 4. Táctil
Cruceta de 8 direcciones (las esquinas son las diagonales), ● para esperar/confirmar, y a la derecha «Usar» (interactuar) y ✕ (cancelar). Arrastrar con un dedo por el mapa mueve la vista; **un toque corto sobre una casilla** actúa igual que el clic del ratón (mover, atacar, interactuar o viajar). La barra de acciones es pulsable (técnicas, objetos, lanzar, cambiar arrojadiza, cambiar arma, menú); al apuntar un lanzamiento aparece el botón «Cambiar arrojadiza». Objetivos táctiles grandes y HUD adaptable; el mapa no hace scroll del navegador.

Ventanas modales: **forja** (mejoras y purificación), **tienda** (precio en monedas), **elección de afinidad** (tras el primer jefe: dos opciones al azar, 1 / 2 o clic; bloquea el juego hasta elegir, no gasta turno) y **menú** de personaje; en pantallas pequeñas ocupan el ancho disponible. La cartera (monedas, esquirlas y llaves) vive en el HUD. Los objetos sin identificar se muestran con el icono de su apariencia (frasco o pergamino distinto), y el equipo sin probar con «(?)»; lo maldito se marca en rojo en el menú.

Novedades del Hito 6.9: el HUD muestra **Fuerza**, las **joyas** puestas (anillo y colgante) y, si lo llevas, a tu **compañero** (vida o «fuera de combate»); el botón **Buscar** (H) está en la barra de acciones; saltar a un precipicio **pide confirmación** (cuesta la mitad de tu vida máxima); el menú tiene una sección **Joyas** (equipar/quitar, maldiciones marcadas en rojo), la ficha de técnica indica «fusión X + Y: se aprende con un Manual de Fusión» y una sección **Técnica de fusión** muestra la de tu pareja de afinidades; **Objetos → Lanzar** vale también para pociones; hablar con el **prisionero** abre su diálogo y la ventana «Cortar las ataduras» (una sola opción); al entrar en un sector con prisionero, eco o minidesafío, el registro lo avisa.

Novedades del Hito 6.10: **Buscar** (H) se anima con ondas de sondeo y una lupa, y al hallar una puerta oculta suelta polvo y destellos; el paso en **diagonal** se desliza igual que los demás; los **charcos** y **precipicios** se ven desde el principio del sector; el registro avisa «este sector se siente misterioso» cuando hay una sala secreta; el **altar** ofrece 3 de sus 9 ofrendas; las fichas de arma, vestimenta y joya sin identificar muestran «identificación X/150»; las **técnicas de fusión** tienen un icono dorado partido en los colores de sus dos afinidades; y hay **sonido**: **M** activa o silencia la música, **N** los efectos, y los botones 🎵 / 🔊 de la esquina superior derecha del mapa hacen lo mismo con clic o toque. Ambas elecciones se recuerdan.

## 5. Accesibilidad
Texto escalable, contraste suficiente, señales que no dependan solo del color, pausa real, reducción de destellos/sacudidas, volúmenes separados y controles de teclado.

Novedades de los Hitos 7.2 y 7.3: la **aldea** tiene aspecto de aldea (casas, caminos, estanque, árboles, farolillos, puesto); en el modo `?debug` aparece una etiqueta **DEBUG** que abre (o con **F2**) un panel con atajos; el **Clon de Sombra** pide elegir casilla (con el cursor, como las técnicas en línea); la barra de acciones tiene **Compañero** (tecla **K**) cuando llevas uno y el panel lateral resume su vida, su kiro y sus órdenes. La **ventana del compañero** muestra, de arriba abajo: estadísticas, **Órdenes** (dos filas de botones con una explicación debajo), técnicas que usa, **Equipo** por ranura (con «Quitar», «Dar»/«Cambiar» y el motivo cuando algo no se puede dar), **Mochila de pociones** y **Carcaj**. El **baúl** tiene dos listas, «En el baúl» y «Lo que llevas», con Guardar/Sacar. Ambas ventanas se cierran con Esc y se adaptan al móvil (una columna, botones táctiles).

Novedades del Hito 7.4: los **reclutas** (PNJ con la cara de un héroe) esperan de pie con un **globo de tres puntos** (hablarles, tratar o darles algo) o con una **exclamación roja** (te desafiará); el prisionero, atado. Al hablarles se abre su diálogo con retrato y, después, una ventana con las respuestas u ofertas (1–4 o clic; las que no puedes pagar salen atenuadas con lo que te falta; Esc cierra sin elegir y puedes volver). En un duelo el rival lleva un halo rojo. Al sumarse un héroe aparece el aviso «¡Nombre puede acompañarte! Búscalo en la posada». En la posada hay opciones «Preguntar por …» (rumores) para quienes aún no conoces. El minimapa pinta a los reclutas en rosa. Todo se adapta al móvil.

## 6. Novedades del Hito 8
- **Tablón de encargos** (plaza de la aldea) y sección **Encargos** en la pestaña Estado del menú.
- Pestaña **Fabricar** en la mesa de forja y sección **Materiales** en el menú.
- Sección **Ecos** en el menú; las opciones de destino de un Eco muestran qué da cada una.
- **Campana Mayor:** ventana de elección con cinco opciones (teclas 1–5); las bloqueadas explican qué falta. Tras elegir, diálogo de epílogo y **pantalla de desenlace** (Espacio o Intro para volver al mundo).
- Modo debug: diez toques seguidos sobre la semilla (HUD o menú).

## 7. Novedades del Hito 9
- **Selección de héroe:** tarjetas de los héroes desbloqueados y siluetas «???» con la pista de cómo conseguir cada uno; teclas 1–9 para los desbloqueados. Cuando reclutas a alguien nuevo, queda disponible para siempre.
- **Hito 9.6:** cada objeto de **Objetos** y **Equipo** (si no está puesto) tiene botones **Tirar 1 / Tirar las N** (gastan un turno; no en la aldea). Lo tirado se recoge pisando la casilla. Al reclutar en misión con compañero aparece la ventana *«X quiere unirse a ti»* (teclas 1–2 o clic).
- **Mercader:** pestañas *Comprar*, *Vender* y *Bolsas*. **Menú de Objetos:** barra de huecos (comunes y de cada bolsa) y secciones de materiales, ingredientes y cristales.
- **Kohaku** (encantamientos) y **Ginjirō** (botica, tres pestañas): ventanas propias, con lo que falta para cada receta o encantamiento.
- **Cámaras ocultas:** mensaje de «aura misteriosa» al entrar; se descubren con `H`.
- **Salidas** como nicho en la pared o escalera central, paredes con aspecto de zona y **auras elementales** en los enemigos.
