# Hito 9 — Inventario por huecos, armas con efectos, alquimia y 16 personajes

> Estado: **implementado (9.0 a 9.4) y documentado (9.5)**. Nace de lo que pidió el jugador el 17 de diciembre de 2026. Todo es original: los arquetipos de los héroes nuevos se inspiran en los de *Naruto* (peleador de fuego, coloso del rayo, sanadora, ermitaño con sapo, duelista veloz, señor de la guerra, guardián del bosque, ilusionista de cuervos, estratega de sombras, bestia marina, tirador), pero los nombres, diseños, técnicas y pasivas son propios.

## 1. Resumen de lo entregado

| Entrega | Qué trae | Commit |
|---|---|---|
| **9.0** | Potenciadores en porcentaje, cámaras ocultas solo con Buscar, salidas y paredes por zona, auras elementales en los enemigos | `726b99b` |
| **9.1** | Inventario por huecos, bolsas y bandoleras, venta de objetos | `2ea1614` |
| **9.2** | Efectos de arma por afinidad, forja porcentual, Kohaku (cristales y encantamientos), 7 armas legendarias, arrojadizas con efecto | `89f1f6d` |
| **9.3** | Alquimia con Ginjirō: 12 ingredientes, 21 recetas, aprender por dinero, entregas, encargos o zonas | `f0ebb2c` |
| **9.4** | 16 personajes jugables, desbloqueo persistente, pasivas propias, 22 técnicas de personaje, guardado v17 | `378d8a0` |

## 2. Hito 9.0 — Ajustes del mundo y del combate

- **Potenciadores en %.** *Potenciado* (+30 % de poder, mínimo 2), *Protegido* (+30 % de defensa, mínimo 2), *Despertar* y *Vulnerable* (−30 % de defensa, mínimo 2) escalan con el nivel: a niveles altos ya no son un «+2» ridículo. Veneno y quemadura quitan un **4 % de la vida máxima** por ronda (1,2 % contra jefes), con un mínimo. Todo en `content/balance.ts`.
- **Cámaras ocultas.** Solo se encuentran **buscando** (`H`). Al entrar en un sector que tiene una, el juego avisa de que sientes **un aura misteriosa**. Aparecen en más sectores (40 % extra desde el sector 2) y nunca en el de un jefe. Dentro hay pociones, un pergamino y un manual o esquirlas.
- **Salidas.** El 65 % de las veces el paso al siguiente sector es un **nicho en la pared**; el resto es una **escalera en medio de la sala**. La arena de un jefe siempre tiene nicho.
- **Paredes y salidas por zona.** En el bosque las paredes son **árboles** apretados, en las raíces tierra y **raíces** gruesas y en la cumbre **hielo**; las demás zonas conservan la piedra con su paleta. La salida cambia de aspecto según la zona: arco de ramas, madriguera, arco de fuego, boca de mina, sumidero, portal, huesos, cueva o puerta de bronce, cada una con su resplandor (`presentation/art/zonewalls.ts`).
- **Auras elementales** (`presentation/art/auras.ts`): el rayo chisporrotea, el fuego humea y echa brasas, la marea gotea, la piedra suelta polvo y el viento remolinea. Se nota la afinidad de un enemigo de un vistazo.

## 3. Hito 9.1 — Inventario por huecos

- La mochila tiene **12 huecos comunes**. Cada objeto ocupa una pila: **4** pociones o pergaminos por hueco, **12** arrojadizas, **10** materiales y **20** ingredientes de alquimia. Monedas, esquirlas, llaves y el equipo (armas, vestimentas, joyas) no ocupan hueco.
- **Bolsas** que se compran en la aldea, de 3 niveles cada una. Las especiales solo aceptan su tipo de objeto; lo que sobra desborda a los huecos comunes.

| Bolsa | Tipo | Huecos por nivel (precio) |
|---|---|---|
| Mochila reforzada | común | +4 (50), +4 (120), +4 (260) |
| Bandolera de pociones | pociones | +3 (40), +3 (100), +4 (220) |
| Portapergaminos | pergaminos | +3 (40), +3 (100), +4 (220) |
| Cinto de arrojadizas | arrojadizas | +1 (30), +2 (80), +2 (180) |
| Bolsa de materiales | materiales | +4 (45), +4 (110), +6 (240) |

- Lo que no cabe **se queda en el suelo** y se recoge al volver a pisar la casilla. Comprar o sacar del baúl con la mochila llena se rechaza.
- **Vender** al mercader a un **40 %** del valor: objetos de la mochila y equipo que no llevas puesto. La ventana del mercader tiene pestañas *Comprar*, *Vender* y *Bolsas*; el menú de Objetos muestra una barra de huecos.

## 4. Hito 9.2 — Armas con efecto, forja y encantamientos

- **Daño base normalizado** por tramo: las armas ya no se distinguen por una cifra, sino por su **efecto**. La forja mejora un **% de la bonificación por nivel** en lugar de una cantidad fija.
- **Efecto propio de cada arma** (tabla `NATIVE_FX` en `content/enchants.ts`), por elemento: **rayo** electriza (aturde a veces y la descarga salta a otro enemigo), **hielo** ralentiza y a veces congela, **fuego** quema, **viento** empuja y ciega con polvo, **piedra** resquebraja la defensa, **espacio** pliega el golpe y lo repite, y hay efectos de vida y kiro por golpe.
- **Resonancia:** si tu afinidad (o la segunda) es la del efecto, el efecto tiene **×1,5 de probabilidad, +1 ronda de duración y +20 % de salto**. La forja suma un 3 % de probabilidad por nivel.
- **Kohaku, la Tallista de Cristales** (aldea):
  - **Tallar cristales** con materiales de las zonas y monedas: viento (fibra del Umbral), quebranto (savia endurecida), llama (carbón vivo), trueno (mena conductora), marea (perla negra), escarcha (hielo eterno) y **pliegue** (cristal astral + núcleo de Hoshi, el más caro).
  - **Encantar un arma** con un cristal y monedas (30 + 6 por tramo). El efecto sustituye al que traía.
  - **Imbuir arrojadizas** (5 por tanda): shuriken de brasa y de trueno, senbon de escarcha, kunai de viento y **kunai de marca**, que teletransporta.
- **Siete armas legendarias**, con efecto propio mayor, que **no se encantan** y se fabrican: Colmillo de la Pira, Hoja de la Tormenta Muda, Filo de la Marea Negra, Estoque del Vacío Plegado, Sierra del Abismo, Gemelas del Vendaval sin Nombre y Guadaña de la Piedra Hueca. *(Equivalente original de las espadas de los siete espadachines: solo se toma la idea de armas con poder propio.)*

## 5. Hito 9.3 — Alquimia (Ginjirō, el Boticario)

- **12 ingredientes** sencillos: hierba vital, raíz amarga, hongo de niebla, motas de kiro, de brasa, de chispa, de marea, de roca y de brisa, frasco vacío, papiro y tinta de sello. Caen de los enemigos (la mota depende de su afinidad), del suelo y de los cofres; **frascos, papiro y tinta se compran** en la botica.
- **21 recetas** (pociones, pergaminos y lanzables) que **se aprenden** una vez por expedición. Cada receta pide algo a cambio: monedas, **entregar ingredientes de muestra**, **cobrar un encargo** del tablón (*Savia para la herbolaria*, *Carbón para Gonbei*, *El Yunque*, *La Voz de Ceniza*, *Lentes rotas*) o **haber despejado una zona**. Aprender una receta enseña a reconocer el efecto.
- Comandos `LearnRecipe`, `Brew` y `BuyIngredient`; ventana de la botica con tres pestañas. El menú de Objetos separa materiales, ingredientes y cristales.

## 6. Hito 9.4 — Dieciséis personajes jugables

### 6.1 Cambio estructural

El personaje deja de ser sinónimo de afinidad. `Player.hero: HeroId` es la identidad (aspecto, estadísticas, pasiva, kit) y `Player.affinity` es el elemento. Los cinco originales mantienen `id = afinidad`. `HeroId = Affinity | NewHeroId`. `CompanionRecord.hero`, `world.heroes`, `EchoRecord.hero` y `NewGameOptions.hero` usan el nuevo identificador. **Esquema de guardado 17**: las partidas de la versión 16 se migran solas (`hero = affinity`). Un Eco guardado sin `hero` se interpreta como el héroe de su afinidad.

### 6.2 El plantel

Empiezas con **dos** (Momoka y Tōma); los otros 14 se **desbloquean para siempre** (se guarda en el navegador) al reclutarlos en la expedición. La pantalla de selección muestra los desbloqueados y siluetas «???» con la **pista de cómo conseguirlos**. Las teclas 1–9 eligen entre los desbloqueados, por orden. Con `?hero=<id>` (o en modo debug) se puede elegir cualquiera.

| Héroe | Elemento · rol | Pasiva | Kit (nivel 1 / 4 / 8) | Cómo se consigue |
|---|---|---|---|---|
| **Momoka Iwase** | Piedra · Tanque | Piel de Granito: −1 de daño por golpe | Muro de Pizarra / Piel de Roca / Golpe Sísmico | **Inicial** (también regalo en Raíces, sector 12) |
| **Tōma Shirasagi** | Rayo · Asesino | Relámpago Blanco: furtivo ×3 | Aguja Resonante / Garra de Relámpago / Paso Relámpago | **Inicial** (también duelo en el Umbral, sector 5) |
| Mizuna Aoyagi | Marea · Apoyo | Marea Viva: curas +50 %, regenera | Velo de Corriente / Rocío Restaurador / Aguja de Agua | Hablar, Umbral sector 3 |
| Jūrō Kurobane | Ascua · Hechicero | Brasa Callada: +2 al daño de técnicas | Brasa Circular / Lengua de Fuego / Pulso del Cráter | Rescate, Raíces sector 10 |
| Ren Sorae | Vendaval · Invocador | Mil Sombras: invocaciones +50 % | Clon de Sombra / Sustitución / Corte de Aire | Pagar en la aldea tras el Umbral |
| Gōdai Tetsumaru | Ascua · Peleador | Corazón Desbocado: con <50 % de vida, golpes +50 %, técnicas +30 % | Puño Ardiente / Embestida de Llamas / Último Aliento | Duelo, Ceniza sector 16 |
| Hanae Tsukimizu | Marea · Sanadora | Sello de Vida: curas +50 % y, una vez por sector, al caer bajo el 30 % recuperas el 40 % | Rocío Restaurador / Puño de la Sanadora / Mil Curaciones | Pagar en la aldea tras las Canteras |
| Kōzan Gamaoka | Piedra · Ermitaño | Modo Ermitaño: +1 kiro cada 3 rondas, invocaciones +50 % | Invocar al Sapo / Lanzar Roca / Temblor Profundo | Hablar, Canteras sector 22 |
| Sōjirō Hinoki | Piedra · Guardián del bosque | Bosque Vivo: +1 vida cada 3 rondas, curas +25 % | Raíces Vivas / Rocío Restaurador / Gran Bosque | Regalo (3 hierbas vitales o 45 monedas), Ceniza sector 18 |
| Raizō Ōtsuki | Rayo · Coloso | Armadura de Trueno: descarga a quien te golpea (2 + 1 cada 3 niveles) | Golpe de Trueno / Garra de Relámpago / Tormenta Cercana | Duelo, Observatorio sector 38 |
| Haruki Sōma | Vendaval · Duelista | Marca del Instante: esquiva el 25 % | Corte de Aire / Destello Fugaz / Estocada de Destello | Duelo, Yermo sector 46 |
| Sōta Karasuba | Vendaval · Ilusionista | Ojo del Cuervo: esquiva 15 %, ceguera y aturdimiento +2 rondas | Plumas de Cuervo / Aliento Ardiente / Bandada de Ceniza | Hablar, Cumbre sector 55 |
| Kaien Samegawa | Marea · Bestia marina | Sed de Marea: cada golpe cuerpo a cuerpo cura 1 y da 1 de kiro | Corriente del Tiburón / Torrente / Mar Embravecido | Rescate, Marea sector 31 |
| Hisoka Kageyama | Piedra · Estratega | Mente Fría: atar y frenar +2 rondas, +30 % de daño a enemigos atados, frenados o aturdidos | Sombra Atadora / Muro de Pizarra / Jaque Mate | Regalo (2 motas de kiro o 60 monedas), Yermo sector 49 |
| Senri Hibana | Rayo · Tirador | Mira Fulgurante: +30 % a 3 o más casillas | Disparo Fulgurante / Relámpago / Lluvia de Agujas | Hablar, Observatorio sector 41 |
| Kagetora Mugen | Ascua · Señor de la guerra | Voluntad de Hierro: técnicas +20 %, cada baja da +2 de vida y +1 de kiro | Lengua de Fuego / Ola de Fuego Negro / Llama del Abismo | Duelo, Campanario sector 64 |

Reglas de colocación: como mucho **dos reclutas por zona**, nunca en la arena de un jefe y siempre desde el sector 3 (global). Los reclutas que no se consiguen vuelven a aparecer al repetir la zona.

### 6.3 Técnicas de personaje y pasivas

- **22 técnicas nuevas** (`content/hero_techniques.ts`, marcadas `heroOnly`): solo salen en el kit de su héroe, no se enseñan en maestros ni manuales y no aparecen en el menú de técnicas aprendibles.
- Las técnicas del **kit** de un héroe se pueden usar aunque su elemento sea otro (Sōjirō lleva una cura de agua; Sōta, un aliento de fuego).
- Los **compañeros** usan el kit de su héroe (solo las técnicas que saben usar: daño, cura, estado propio o invocación).
- Las **pasivas** se aplican en el motor (`core/engine.ts`): curas, multiplicadores de daño, esquiva, espinas, sello de vida, regeneración, bonos de estado y botín por baja.
- Cada héroe tiene **tres epílogos** (según el tono del final) y arte propio: peinados nuevos (corto, coleta) y seis accesorios nuevos (cinta, barba, cicatriz, pasador, brote, pluma).

## 6bis. Hito 9.6 — Ajustes tras probar el Hito 9 (2026-12-17/18)

Pedido el 17-dic a las 23:50, después de jugar. Todo está en `src/`; los tests nuevos viven en `src/tests/hito96.test.ts`.

- **Un enemigo por casilla.** Causa raíz: la búsqueda de caminos exime a la casilla meta del bloqueo, así que un perseguidor podía pisar a otro enemigo que esperaba justo en la última posición donde te había visto. Ahora el último paso comprueba `enemyCanEnter`.
- **Reclutar en misión.** Quien consigues por rescate, charla, regalo, pago o duelo **se une al momento** si no llevas compañero. Si ya llevas uno, aparece la decisión *«Que venga el nuevo»* (el anterior vuelve a la aldea y deja su equipo en el baúl) o *«Seguir con el actual»* (el nuevo te espera en la posada). Es una decisión pendiente de tipo `recruit` en `state.pick` (no gasta turno, sobrevive a un guardado) y se contesta con `Pick`. Siempre queda desbloqueado en la posada.
- **Salidas del bosque.** En las zonas «naturales» (bosque, raíces, marea, cumbre) la salida es **siempre un hueco en una pared** (puerta/arco de la zona) y nunca una baldosa suelta; el generador reintenta hasta que hay nicho. En el resto de zonas se mantiene ~65 % nicho / 35 % escalera en mitad de la sala, ahora con el brillo del color de la zona (ya no es violeta).
- **Cofres.** Se colocan en el interior de la sala, lo más cerca posible del centro, sin tocar paredes ni bocas de pasillo: no cierran caminos.
- **Levitación.** El protagonista flota de verdad: cuerpo elevado con vaivén lento y leve inclinación, sombra pequeña y tenue en el suelo, remolinos de aire y chispas que suben bajo los pies, entrada y salida suaves; parpadea en el último turno.
- **Mesas de forja.** Fuera de la aldea ya no hay mesas de forja en las misiones (`forgeFloors` vacío); la forja de la aldea sigue.
- **Sigilo.** Es golpe furtivo cualquier ataque a un enemigo que **no te ha visto** en su último turno (esperar tras una puerta, un matorral, una esquina o un objeto que corta la visión), aunque venga siguiendo tu rastro. Se pierde en cuanto te ve.
- **Tirar objetos.** Orden `Drop`: desde Objetos y Equipo, botones «Tirar 1 / Tirar las N». Gasta un turno, no se puede en la aldea ni sobre un precipicio, ni con monedas, esquirlas o llaves, ni con el equipo puesto. Lo tirado queda en la casilla; se recoge pisándola de nuevo.
- **Taller con el baúl.** La mesa de forja, Kohaku (cristales, encantar, imbuir) y Ginjirō (aprender y preparar) cuentan también lo que guardas en el baúl de la aldea (primero la mochila y después el baúl). Fuera de la aldea el baúl no cuenta.
- **Enemigos más temibles.** Uniforme común a todos los shinobi enemigos, de diseño propio: capa oscura de cuello alto con el bajo desgarrado, paneles delanteros con ribete, hombreras con púa y la **campana hueca** del Círculo bordada en el pecho; ceño fruncido y, en los fuertes y jefes, ojos brillantes del color de su aura. Más aura: resplandor de ras de suelo, remolinos y chispas que suben, y las auras elementales suben de intensidad (shinobi 0,95; resto 0,75).

**Pruebas:** 760 (Vitest, 47 archivos); `hito96` tiene 24. Comprobado a mano en Chromium: pregunta de sustitución del compañero (teclas y clic), botones de tirar, levitación, salida en pared del bosque y hoja de uniformes, sin errores de consola.

## 7. Pruebas

736 pruebas al cerrar el 9.5 (760 tras el 9.6; ver 6bis). Bloques del Hito 9: `hito90` (potenciadores, cámaras ocultas, salidas), `hito91` (huecos, bolsas, venta), `hito92` (efectos, resonancia, Kohaku, legendarias), `hito93` (alquimia) y `hito94` (37 pruebas: plantel, kits, pasivas, reclutas, desbloqueo persistente, migración y eco antiguo). Verificado a mano en Chromium: pantalla de selección con dos héroes y doce siluetas, selección por teclado, reclutamiento de Sōjirō (regalo de hierbas) y duelo contra Gōdai, sin errores de consola.

## 8. Lo que falta (a fecha de 2026-12-17)

- **Balance de la campaña completa**: sigue sin jugarse de principio a fin con los 16 héroes. Hay que revisar las pasivas más fuertes (Marca del Instante, Corazón Desbocado, Sello de Vida) y los precios de bolsas y recetas.
- **Pasivas y kits de los compañeros**: los compañeros no usan técnicas de solo-inflingir, salto o barrera; hay que decidir si se ajustan a mano.
- **Finales persistentes** entre partidas y perfil permanente (el desbloqueo de héroes ya es persistente, pero solo en el navegador).
- **Estados «congelado» y «espacio»**: hoy el hielo reutiliza *aturdido* y el pliegue repite el golpe; si se quiere un estado propio hay que añadirlo.
- **Pruebas táctiles reales**, audio con altavoces y otros navegadores (la beta web pasa a ser el Hito 10).
