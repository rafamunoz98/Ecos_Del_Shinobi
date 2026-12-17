# Sistemas y reglas de juego

## 1. Turnos
Orden de una ronda:
1. Recibir comando.
2. Validar acción.
3. Si es inválida, informar y no consumir turno.
4. Resolver acción del jugador y costes.
5. Aplicar efectos inmediatos.
6. Resolver estados de fin de turno.
7. Actuar enemigos vivos en orden determinista.
8. Resolver estados de enemigos.
9. Comprobar muerte, victoria, cambios de sala y recompensas.
10. Actualizar presentación.

Las animaciones no deciden resultados de combate. El estado del juego es la fuente de verdad.

## 2. Acciones
- `Move(dx,dy)`: movimiento de una casilla en **8 direcciones**. Una diagonal solo se bloquea si **las dos** casillas contiguas son pared o puerta cerrada: con una libre se puede cortar la esquina. Atado impide moverse.
- `ChooseAffinity(affinity)`: elegir la segunda afinidad ofrecida por el primer jefe. Es una decisión libre (no gasta turno) y es obligatoria antes de seguir jugando.
- `Pick(choice)`: resuelve una decisión pendiente (`state.pick`, hoy la del Pergamino de Revelación: qué objeto identificar entre arma, vestimenta, joya, poción o pergamino sin conocer). También es libre y obligatoria: mientras exista, el resto de órdenes se rechazan con `pick_pending`.
- `Wait`: pasar turno y recuperar 2 de kiro. Además el kiro se recupera solo (1 cada 3 rondas) y la vida, 1 cada 10.
- `BasicAttack(target)`: ataque con arma o combate cuerpo a cuerpo.
- `UseTechnique(techniqueId,target)`: técnica con coste, alcance, área y enfriamiento opcional.
- `UseItem(itemId)`: poción, pergamino o manual de técnica.
- `EquipWeapon`, `EquipArmor`, `EquipTechnique(techniqueId, replace?)`: cambiar de arma, de vestimenta o una técnica del grimorio por una equipada (gastan un turno).
- `Throw(itemId,target)`: lanzar una arrojadiza (V cambia la elegida sin gastar turno).
- `Purify`, `Upgrade`, `Buy`: purificar o mejorar en una mesa de forja y comprar al mercader.
- `Interact(target)`: cofre, altar, puerta, maestro o salida.
- `Extract`: abandonar el sector por un punto habilitado.

## 3. Recursos
- **Vida:** al llegar a cero, el personaje cae y termina la expedición.
- **Kiro:** energía utilizada para técnicas.
- **Tensión:** recurso opcional que aumenta al forzar técnicas; al superar umbral puede causar agotamiento o efectos adversos. No introducir en el primer prototipo salvo que mejore la diversión.
- **Sellos/cargas:** consumibles o cargas de ciertas técnicas.

La interfaz debe indicar coste antes de confirmar una técnica.

## 4. Afinidades elementales originales
Familias propuestas:
- **Ascua:** daño persistente, explosiones y presión de zona.
- **Marea:** control, desplazamiento y protección.
- **Vendaval:** alcance, líneas de corte y movilidad.
- **Piedra:** barreras, armadura y control del terreno.
- **Rayo:** precisión, interrupción y cadenas rápidas.

Son nombres provisionales. Cada afinidad tendrá técnicas de iniciación, técnicas avanzadas y sinergias. Evitar que una afinidad sea universalmente superior.

## 5. Combate
Fórmula inicial sencilla: `daño = max(1, poder + bonificación - defensa)`. Añadir críticos y variación solo tras probar la legibilidad. Los ataques de área muestran casillas afectadas antes de ejecutar. Los enemigos especiales anuncian ataques potentes un turno antes.

## 6. Técnicas
Cada técnica define:
- ID y nombre original.
- Afinidad/estilo requerido, si corresponde.
- Coste de kiro.
- Alcance y patrón de casillas.
- Daño, curación, estado o utilidad.
- Enfriamiento o límite de uso, si aplica.
- Etiquetas de sinergia.
- Animación y efectos sonoros referenciados por ID.

Categorías: ofensiva, defensa, movilidad, control, apoyo, invocación y transformación.

## 7. Linajes y despertares
Un linaje es una herencia ficticia propia del mundo: puede alterar percepción, cuerpo, sombras, sonido, gravedad u otra regla. No debe ser una copia de un poder ocular o clan reconocible de otra franquicia. Cada linaje incluye pasiva, técnica característica, árbol de evolución y condición de despertar.

Despertar: se obtiene mediante hitos de juego, pruebas o decisiones narrativas. Debe ser comprensible y alcanzable; evitar depender exclusivamente de una probabilidad extremadamente baja.

## 8. Transformaciones
Tipos propuestos:
- **Resonancia:** estado breve que potencia una afinidad.
- **Manto espiritual:** pacto temporal con una entidad.
- **Despertar de linaje:** cambio de reglas y habilidades.
- **Ruptura del Pulso:** modo extremo con coste o consecuencia.

Cada transformación define duración, coste, efecto, limitaciones, señales visuales y forma de terminar. El primer prototipo solo necesita una técnica de ráfaga, no el sistema completo.

## 9. IA
- Acechador: persigue y golpea al adyacente.
- Tirador: mantiene distancia y busca línea de visión.
- Guardián: protege una zona o invoca defensa.
- Canalizador (Monje Hueco) **[Implementado]**: si te ve a ≤ 5 casillas, marca un rombo de radio 1 centrado en ti; el área estalla cuando el monje ha actuado dos veces más. Aturdirlo o matarlo cancela la marca.
- Shinobi **[Implementado]**: ocho tipos con habilidades propias (kunai, tajo giratorio, salto, pulso, cruz, senbon envenenadas, clones, relámpago en cruz). Ver `08_biblia_de_contenido.md` §4.
- Jefes shinobi (Sōkan y Yūgiri) **[Implementado]**: fases según su vida (>2/3, >1/3, resto) y mecánicas propias cada uno. Ver §9.1.
- **Señuelo [Implementado]:** un enemigo alertado, que no está pegado a ti y a ≤ 40 casillas de camino de un tronco señuelo (técnica Sustitución, pergamino de Sustitución) lo persigue y lo golpea en lugar de a ti. Los jefes lo ignoran al perseguir, pero lo atacan si está a su lado.
- **Persecución [Implementado]:** al notarte, un enemigo queda alerta 12 rondas y te sigue desde hasta 40 casillas de camino; si te pierde, rastrea tu posición real hasta 18 casillas. Las puertas no los detienen: así siempre pueden alcanzarte para el cuerpo a cuerpo.

Desempates deterministas para reproducir errores.

### 9.1 Ataques anunciados (telegraphs) y jefe **[Implementado]**
- Un ataque anunciado es una marca en el mapa (`state.telegraphs`) con casillas, potencia y cuenta atrás. Empieza en 2; cada acción de su dueño la reduce y al llegar a 0 se libera y daña al jugador si está en alguna casilla marcada (la defensa cuenta). Se dibuja rayada con el número de rondas.
- Aturdir al dueño (salvo al jefe) o matarlo cancela la marca. El procesado de marcas ocurre antes de decidir si el enemigo te ve, así que una marca ya lanzada siempre se resuelve.
- Cada jefe y cada shinobi usa **habilidades** (`SkillDef`): ráfaga alrededor de sí, zona sobre ti, cruz, rayo en línea (8 direcciones), disparo inmediato, salto, invocación. Tienen enfriamiento y, desde cierta fase, nuevas opciones. Las anunciadas dibujan sus casillas y se liberan tras su aviso.
- **Sōkan, Predicador Hueco** (sector 3; 64 vida, poder 8, def. 2) y **Yūgiri, el Hilo Roto** (sector 6; 130 vida, poder 9, def. 2). Inmunes a aturdimiento, empuje y ataduras. Cada uno tiene una mecánica distinta: Sōkan se protege con un **escudo de tablillas** (mientras quede una, no recibe daño ni quemadura ni veneno; hay que romperlas) y empuja y roba kiro; Yūgiri **arrastra** con su hilo, **ata** con su red y se **sustituye** (kawarimi) por una marioneta explosiva cuando lo golpean. Desde cierta fase se enfurecen (acción extra por ronda, enfriamientos al doble y avisos 1 ronda más rápidos). Detalle en `08_biblia_de_contenido.md` §5.
- Mientras un jefe viva, la salida de su sector está sellada (`exit_sealed`). Al caer: reliquia, 15 monedas, 3 esquirlas, se cancelan sus ecos, **cambia la estética de la zona** y **aparece un mercader** cerca. El juego se gana al cruzar la salida del sector 6 tras derrotar a Yūgiri.
- Los patrones están pensados para esquivar saliendo de las zonas marcadas o castigar a distancia. **Los ataques anunciados también dañan a tus aliados** (clones, sapo, tronco) si están en la zona, y los jefes golpean a los aliados que tengan al lado.
- **Recompensa del primer jefe [Implementado]:** al caer Sōkan se ofrecen **dos afinidades al azar** (distintas de la tuya). Eliges una (1 / 2 o clic): aprendes su técnica más básica, reconoces su poción y pergamino y, con cada nivel, desbloqueas la siguiente técnica de esa afinidad (`affinity2`, `tier2`). Hasta elegir, el juego queda en pausa (`affinity_pending`) y el jefe ya no suelta un manual.

### 9.2 PNJ y decisiones **[Implementado]**
- Los PNJ (`state.npcs`) ocupan casilla y bloquean el paso. `Interact` junto a uno es una acción gratuita: muestra el diálogo, no gasta turno. `Choose {npcId, optionId}` paga el coste de la opción, aplica sus ganancias y marca al PNJ como usado (una vez por PNJ).
- Costes posibles: vida, todo el kiro (con mínimo) u objetos. Ganancias: poder, defensa, vida máx., kiro máx., curación total o técnica avanzada.
- Los diálogos se muestran una sola vez por expedición (`seenDialogues`). Los pergaminos (`state.scrolls`) se recogen al pisarlos y quedan en `player.notes`.
- Estadísticas de expedición (`state.stats`): bajas, cofres, daño hecho y recibido, técnicas y objetos usados, golpes furtivos, decisiones, jefe derrotado y causa de la derrota.

## 10. Estados y terreno
Estados candidatos: quemadura, marca, ralentización, aturdimiento, barrera, sangrado y agotamiento. Cada uno debe definir duración, acumulación y momento de resolución. Terreno: trampas, zonas elementales, obstáculos rompibles y altares.

### 10.1 Visión y sigilo **[Implementado]**
- **Arbustos:** tapan la visión (la tuya y la de los enemigos). Quien está dentro solo es visto desde una casilla de distancia, pero ve menos (radio 3 en lugar de 7).
- **Puertas:** cerradas tapan la visión; se abren mientras alguien está dentro de ellas. Las colocan los generadores en la boca de los pasillos.
- **Percepción:** un enemigo que no te ve no actúa. Te nota si hay línea de visión y distancia ≤ su alcance de percepción (y no estás en un arbusto, salvo adyacente). Al notarte queda *alerta* 12 rondas: persigue hacia donde te vio por última vez y, si te pierde, rastrea tu posición real un buen trecho; acaba rindiéndose.
- **Golpe furtivo:** atacar (cuerpo a cuerpo o lanzando) a un enemigo que no sabe de ti hace ×2 de daño. Un enemigo herido sabe siempre dónde estás.
- **Línea de visión mutua:** un disparo o un ataque anunciado a distancia exige que enemigo y jugador se vean en **ambos sentidos**; una diagonal entre dos muros no deja pasar. Así nadie dispara a través de muros ni de esquinas. Las ráfagas de los enemigos tampoco atraviesan paredes.
- **Arbustos en pasillos:** además de los grupos de las salas, hasta 7 arbustos por sector salen en los pasillos (sirven para esconderse o emboscar).

## 11. Inventario y botín
Ranuras iniciales: arma, vestimenta, talismán y sello (en el prototipo: arma y vestimenta). **Armas cuerpo a cuerpo [Implementado]:** hoja (adyacente), látigo (alcance 2, golpea al primero de la línea) y lanza (alcance 2, atraviesa). Se llevan varias y se equipa una (cambiar gasta un turno). **Arrojadizas [Implementado]:** shuriken, kunai arrojadizo y senbon; se lanzan a una casilla visible y se detienen en el primer enemigo. Si fallan o se pierden, caen al suelo (recogibles al pisarlas); si aciertan y no se rompen, **se clavan en el enemigo** (se ven en su sprite) y **caen al suelo al morir**. Consumibles: pociones, pergaminos y manuales (ya no hay tónicos ni ungüentos). El botín usa tablas configurables; las recompensas raras no deben ser obligatorias para superar el juego.

### 11.1 Objetos del suelo, cofres, llaves y monedas **[Implementado]**
Inspirado en Pixel Dungeon: lo normal es encontrar objetos *por el suelo*; los cofres son un extra con cosas mejores.
- **Suelo:** de 6 a 9 objetos por sector (monedas, esquirlas, pociones, pergaminos y arrojadizas). Se recogen al pisarlos y **no revelan lo que son** (el aviso muestra la apariencia). Las armas y arrojadizas son escasas y los **manuales de técnica ya no salen por el suelo**. **Cada fase** (los sectores previos a un jefe) tiene asegurada **una Poción de Sanación** en el suelo de un sector sin jefe, sorteado con la semilla.
- **Cofre de madera** (hasta 2 por sector): equipo y reservas grandes. No necesita llave.
- **Puerta con candado:** cierra una *cámara sellada* (75 % de los sectores) con 3 tesoros. Se abre con la **llave de hierro**, que está en una sala con enemigos y brilla en el suelo. Se abre caminando contra ella o con X.
- **Cofre lacado** (60 % de los sectores): solo se abre con la **llave de laca**, en la sala más alejada de la entrada. Contiene equipo de gama alta y manuales de técnica.
- **Las llaves se deshacen al bajar de sector.** Al entrar, el registro dice dónde están las llaves de lo que haya cerrado; se marcan en el minimapa.
- **Monedas y esquirlas:** las monedas salen del suelo, de cámaras y de enemigos (35 %, 1–2; los ecos no sueltan nada) y de los jefes (15). Son pocas a propósito: se gastan en la forja y en la **tienda del mercader que aparece tras cada jefe**.

### 11.2 Mesas de forja **[Implementado]**
**Desde el Hito 9.6 no hay mesas de forja en las misiones**: la única es la de la aldea, que además cuenta lo que guardas en el baúl (igual que Kohaku y Ginjirō). Hablar con ella (X o caminar contra ella) es gratis y abre el menú. Cada arma cuerpo a cuerpo se mejora hasta **+3**; cada nivel da +1 de poder. El coste por nivel es de **12 / 20 / 30 monedas** o de **2 / 3 / 4 esquirlas**; mejorar gasta un turno. También **purifica** piezas malditas ya identificadas por **10 monedas**.

### 11.3 Equipo sin identificar, encantamientos y maldiciones **[Implementado]**
Las armas y vestimentas encontradas se ven como «Nombre (?)». Pueden ser corrientes, encantadas (efecto positivo) o malditas (efecto negativo y **pegadas al cuerpo** hasta purificarlas). Una pieza normal o encantada **tarda 150 rondas puestas** en identificarse (`BALANCE.identifyTurns`; el progreso se guarda por pieza y no se pierde si la cambias) y **el uso lo acorta** (§14.1); una **maldita se revela al instante al equiparla**. No se puede cambiar una ranura mientras lo puesto esté maldito; se rompe con un Sello de Purificación o en la forja. Tabla en `08_biblia_de_contenido.md` §6.2.

### 11.4 Pociones y pergaminos sin identificar **[Implementado]**
11 pociones y 12 pergaminos con apariencias al azar por partida; se identifican al usarlos. Hay **Poción de Sanación** (15 de vida y limpia estados) y **Poción de Kiro Mayor** (12 de kiro) para recuperarse; se empieza solo con 5 shuriken. Cada afinidad reconoce de entrada una poción y un pergamino. Muchos son invocaciones (sapo, cuervos, clones de sombra) y sellos al estilo ninja. Tabla en `08_biblia_de_contenido.md` §6.3.

### 11.5 Subida de nivel controlada **[Implementado]**
**Desde el Hito 8.0 el nivel depende de la experiencia** (30 + 20 por nivel; máximo 50): los enemigos, los jefes y los encargos dan XP, y despejar un sector da un bonus. (Antes, hasta el Hito 7.4, se subía un solo nivel por sector despejado.) Desde el Hito 6.11, cada nivel desbloquea la siguiente técnica del **kit del personaje** (§15) y, tras el primer jefe, la siguiente de la segunda afinidad. Se pueden llevar **3 técnicas equipadas** (`BALANCE.techniqueSlots`); las que sobren van al grimorio y sustituyen a una equipada.

### 11.6 Comparativa con Pixel Dungeon
| Idea de Pixel Dungeon | Estado en Ecos del Shinobi |
|---|---|
| Objetos por el suelo, cofres como extra | **Adoptada** |
| Llaves y cámaras selladas, cofres con llave | **Adoptada** (llave de hierro y de laca; se pierden al bajar; con pista al entrar) |
| Oro y herrero que mejora armas | **Adoptada** (monedas y esquirlas; forja solo en la aldea desde el Hito 9.6) |
| Monedas que sueltan los enemigos | **Adoptada** (más escasas) |
| Pociones y pergaminos sin identificar | **Adoptada** (con motivos ninja y una poción y un pergamino conocidos por afinidad) |
| Equipo sin identificar, maldito o encantado | **Adoptada** |
| Tiendas | **Adoptada** (mercader tras cada jefe) |
| Hambre y comida | Propuesta (aumenta presión pero cansa en partidas cortas) |
| Trampas y acción de buscar | Propuesta |
| Cofres trampa (mímicos) | Propuesta |
| Monstruos errantes que castigan quedarse | Propuesta |
| Sensación del piso (aviso al entrar) | Parcial (aviso de llaves) |
| Alquimia / combinar objetos | Propuesta |

## 12. Guardado
Persistir versión de esquema, semilla, sector, mapa, estado del jugador, enemigos, objetos, inventario y meta-progreso. Versionar y migrar datos. No confiar en guardados del cliente para rankings o economía competitiva.

## 13. Reglas del Hito 6.9 **[Implementado]**

### 13.1 Fuerza y puños
Se empieza **sin arma** (puños: sin bonificación, alcance 1). Cada arma tiene un requisito de **Fuerza** (`WeaponDef.req`); el jugador parte con 3. La **Poción de Fuerza** da +1 (una por jefe, asegurada en el sector previo de cada fase), y **cada nivel de mejora en la forja baja el requisito en 1**. Con Fuerza insuficiente el arma no se puede equipar. El colgante del Toro suma +1 y el de Lastre (maldito) resta 1.

### 13.2 Ciclo de afinidades y daño elemental
Marea > Ascua > Vendaval > Piedra > Rayo > Marea (cada una vence a la siguiente). **×1,5** de daño al vencer a la afinidad del objetivo y **×0,75** al perder; neutral en cualquier otro caso. Las técnicas de fusión cuentan como de **ambas** afinidades (se queda con lo mejor). Los enemigos hacen lo mismo contra ti con tu afinidad inicial. **El compañero rescatable es de la afinidad que cubre tu debilidad** (`companionAffinityFor(a) = vence al que te vence`): Ascua→Rayo, Marea→Piedra, Vendaval→Marea, Piedra→Ascua, Rayo→Vendaval. El Colgante de Imán reduce a ×1,25 el golpe del que te vence.

### 13.3 Pociones arrojables
Cualquier poción se puede lanzar a una casilla visible (alcance 9 desde el Hito 6.10, radio 1). Las **malas** hacen su efecto sobre la zona (Ígnea: fuego; Hiel: veneno; Niebla: ceguera; Estridente: atrae a los enemigos); las **buenas** se derraman sin efecto. Beber una mala te daña a ti. La **Poción de Levitación** permite flotar unas rondas sobre el vacío, el agua electrificada y las trampas.

### 13.4 Terreno dinámico
- **Peligros del suelo** (`state.hazards`): fuego (arde 3 rondas sobre combustible, 2 sobre suelo), charcos (10 rondas) y descargas (2 rondas). Quien esté en el fuego arde; los enemigos lo evitan.
- **Combustibles:** arbustos, zarzas y puertas. El fuego salta a los combustibles contiguos.
- **Rayo y agua:** una descarga sobre un charco recorre todo el agua conectada: 6 de daño y aturdimiento a enemigos, 3 al jugador si no levita.
- **Muros agrietados:** los derriban las técnicas con `breaksWalls` (Puño de Granito, Yunque del Trueno...) y el Sello Explosivo.
- **Precipicios:** cruzarlos exige levitar; saltar a propósito baja al sector siguiente con `min(⌈vida máx./2⌉, vida − 1)` de daño. Se aterriza a ≥ 6 casillas de los enemigos (en un sector de jefe, en la entrada) y esa ronda los enemigos no actúan.
- Todo esto se evalúa dentro de `applyCommand` (determinista; no consume el generador salvo donde ya lo hacía).

### 13.5 Minidesafíos y cámaras ocultas
Cada sector sin jefe puede tener un **minidesafío**: una alcoba con cofre cerrada por un **zarzal** (Poción Ígnea), un **muro agrietado** (Sello Explosivo) o una **isla de vacío** (Poción de Levitación). El objeto necesario se coloca **siempre y a la vista** (marcado `known`) en otro punto accesible del mismo sector, y el registro avisa al entrar (`terrainHints`). **Buscar** (H) tantea las paredes cercanas durante 5 rondas (seguro a 2 casillas, 50 % a 3) y se interrumpe si algo aparece; sin consumir el generador (tirada por hash). Las **cámaras ocultas** (probabilidad 0,65 por sector) esconden: cofre, alijo de pociones, santuario (curación), tesoro (equipo + extra), biblioteca (manual, pergamino y, desde el sector 4, un manual de fusión) o emboscada.

### 13.6 Joyas (anillos y colgantes)
Dos ranuras nuevas: **anillo** y **colgante** (`EquipTrinket`, `UnequipTrinket`; gastan un turno). Efectos pasivos aditivos (`wornEffects`). Aspecto genérico hasta ponértela («Anillo de jade»...); **al equiparla se identifica**. Las **malditas** (30 % del botín `joya_azar`) tienen un efecto bueno y uno malo, **no se quitan** hasta purificarlas (mesa de forja, Sello de Purificación) y se identifican como las demás. Las limpias llevan `~limpio` y dejan de ser malditas. Lista en `08_biblia_de_contenido.md` §6.4.

### 13.7 Técnicas de fusión
Hay **una por pareja de afinidades** (10; lista en `08_biblia_de_contenido.md` §2.3). Exigen dominar **ambas** afinidades (la inicial y la del primer jefe), por lo que cada expedición abre **una** fusión. Se desbloquean **de forma independiente** a las técnicas por nivel y a las de manual: solo con un **Manual de Fusión** (`manual_fusion`), que al recogerlo se convierte en el manual de *tu* pareja (si no te sirve, se desmonta en 3 esquirlas). Se venden en el mercader (60 monedas; si el primer jefe ya cayó se añade al elegir la segunda afinidad) y aparecen en las **bibliotecas ocultas desde el sector 4**. Ocupan una ranura como cualquier técnica.

### 13.8 Compañero único (modo `?linear`)
*En el modo con aldea el compañero se elige en la posada y funciona como se describe en §17; lo que sigue es el modo lineal, que conserva el prisionero.*

En el sector 2 espera un **prisionero** atado (la sala más custodiada que no sea la de salida; nunca tapa un paso) con el aspecto del protagonista de la afinidad que cubre tu debilidad. Hablar con él es gratis; **liberarlo** lo convierte en un aliado permanente (`state.companion`, `Ally.companion`): vida `14 + 2·nivel`, poder `4 + ⌊(nivel−1)/2⌋`, regenera 1 de vida cada 6 rondas y golpea con su afinidad (×1,5 / ×0,75). Los enemigos se ensañan con él si no te alcanzan. **No muere**: al caer queda fuera de combate y **reaparece junto a ti al cruzar la escalera** (o caer) con la mitad de su vida; si seguía vivo recupera además un 25 %. Solo puede haber **un** compañero por expedición.

### 13.9 Eco de la expedición anterior
Al **morir**, la partida se guarda en el navegador (`localStorage`, clave `ecos_del_shinobi.eco.v1`: afinidades, nivel, sector, arma y vestimenta; un solo registro). La siguiente expedición coloca **un eco** (mini-jefe `eco_<afinidad>`, con las habilidades de esa afinidad) dormido en la sala más grande de **uno de los sectores 2, 4 o 5** (según la semilla, nunca de jefe). Su vida y poder salen del nivel con que cayó quien fue, con tope según el sector (nunca más fuerte de lo que puedes ser allí). Al vencerlo **suelta el arma y la vestimenta que llevaba, purificadas**, más 4 esquirlas y 12 monedas, dice su despedida y **la cripta deja de recordarlo** (se borra el registro). Si el almacenamiento no está disponible, simplemente no hay eco.

## 14. Reglas del Hito 6.10 **[Implementado]**

### 14.1 Identificación por tiempo y por uso
- Armas, vestimentas y joyas (anillos y colgantes) llevan un contador de **rondas puestas** (`player.wear[id]`, que no se pierde al cambiar de pieza). Al llegar a `BALANCE.identifyTurns` (**150**) se revelan.
- El **uso lo acorta** (`BALANCE.identifyUse`): cada golpe cuerpo a cuerpo dado suma +3 al arma empuñada; cada golpe recibido, +3 a la vestimenta; y cada golpe dado o recibido, +2 a cada joya puesta. El menú muestra «identificación X/150».
- Lo **maldito** se revela al instante al equiparlo (y no se quita sin purificar). Las joyas ya **no** se identifican al ponerlas (salvo las malditas). Con la **Visión del eco** del altar se identifica todo de golpe.
- Las pociones y pergaminos siguen identificándose al **usarlos**; ninguna se conoce de entrada (ni siquiera la Poción de Fuerza ni los objetos de los minidesafíos). Los objetos de minidesafío aparecen en **pila de 2**, sin identificar, y el mensaje del sector solo dice dónde buscar.

### 14.2 Terreno y secretos
- **Charcos naturales:** en cada sector sin jefe, 1–2 manchas de 3–7 casillas (`BALANCE.puddles`) con `Hazard.turns = PERMANENT_HAZARD` (no caducan); el fuego los evapora y conducen el rayo (§13.4). Se colocan al final de `addExtras` con el generador de extras, a ≥ 2 casillas de la entrada y la salida.
- **Precipicios:** parche en todos los sectores sin jefe salvo el que asegura la Poción de Fuerza (`BALANCE.chasmChance = 1`); la colocación comprueba que no deja zonas sin alcanzar (se compara el alcanzable antes y después, para no contar cámaras selladas).
- **Sala secreta:** **una por fase** (`secretFloorOfPhase`: sector 1 o 2, y 4 o 5, según la semilla; nunca el del jefe). Al entrar, el registro dice: «Este sector se siente misterioso: algo se esconde tras estas paredes. Busca con calma (tecla H) por los rincones.» (`floorHints`).
- **Botín:** 3–5 objetos por sector, cámaras selladas en el 50 % y cofres lacados en el 40 %.
- **Lanzar pociones:** alcance 9, radio 1 (`BALANCE.potionThrow`).

### 14.3 Altar del Eco Roto variado
Reserva de 9 ofrendas (`NPCS[ALTAR_KIND].options` en `content/story.ts`): sangre, plegaria de kiro, acero, temple, ayuno, moneda al pozo (15 monedas → +5 vida máx. y curación total), esquirlas al fuego (3 → +1 poder), visión del eco (−3 vida → identifica todo) y limosna al santuario (10 monedas → 2 Pociones de Sanación). Cada altar guarda en `Npc.offer` las **3** que ofrece, sorteadas con un generador propio (`attempt + 9301`) para no alterar los mapas ya conocidos. Un coste imposible de pagar se muestra bloqueado con su motivo (`optionBlocker`).

### 14.4 Garra de Relámpago
Técnica **aprendible** de Rayo (kiro 4, objetivo `dash` de 3 casillas): el ninja se lanza en línea recta hasta el primer enemigo y le asesta **8 de daño que ignora defensa** y **Aturdido 1 turno**. Es la primera técnica de Rayo que ofrecen los maestros, y el Rayo pasa a tener 9 técnicas (5 por nivel, 4 aprendibles).

### 14.5 Presentación (sin efecto en las reglas)
Los eventos nuevos o usados por la presentación son `PlayerSearched { found }` (cada ronda de Buscar; no interrumpe el viaje) y los ya existentes `SecretFound`, etc. El **sonido** y la **música** (§5 de `05_direccion_artistica_audio.md`) escuchan esos eventos y el estado, pero el núcleo no sabe que existen: no consumen el generador ni cambian el guardado.

## 15. Personajes jugables **[Implementado]**

### 15.1 Qué es un personaje
Antes la afinidad de partida se sorteaba con la semilla. Ahora se **elige** al shinobi antes de empezar (`CharacterSelect`) y la expedición arranca con **uno solo**. El id del personaje coincide con su afinidad de nacimiento (`Player.affinity`), de modo que el ciclo de afinidades, el eco y los compañeros siguen funcionando igual. Cada `CharacterDef` (`content/characters.ts`) trae:
- **Rol y estilo de juego** (una frase).
- **Ajustes de estadísticas** sobre `BALANCE.player` (vida, kiro, poder, defensa, Fuerza), aplicados al crear la partida (`startingStats`).
- **Una pasiva** guardada en `Player.passive` (las pruebas la dejan en `null`).
- **Un kit de 3 técnicas** con su nivel de desbloqueo (`kitAt`): la primera desde el nivel 1; las siguientes al subir de nivel (al despejar sectores).

### 15.2 Reparto
| Personaje | Rol · afinidad | Vida/Kiro/Poder/Def/Fuerza | Pasiva | Kit (nivel) |
|---|---|---|---|---|
| Momoka Iwase | Tanque · Piedra | 30/7/4/2/4 | **Piel de Granito**: cada golpe recibido hace 1 menos (mínimo 1) | Muro de Pizarra (1), Piel de Roca (2), Golpe Sísmico (4) |
| Mizuna Aoyagi | Apoyo defensivo · Marea | 22/14/3/1/3 | **Marea Viva**: +1 vida cada 4 rondas; toda curación rinde +50 % | Velo de Corriente (1), Rocío Restaurador (2), Aguja de Agua (4) |
| Jūrō Kurobane | Hechicero · Ascua | 16/16/4/0/3 | **Brasa Callada**: técnicas de daño +2 | Brasa Circular (1), Lengua de Fuego (2), Pulso del Cráter (4) |
| Tōma Shirasagi | Asesino · Rayo | 18/10/5/1/3 | **Relámpago Blanco**: golpe furtivo ×3 (en vez de ×2) | Aguja Resonante (1), Garra de Relámpago (2), Paso Relámpago (4) |
| Ren Sorae | Invocador · Vendaval | 20/12/3/1/3 | **Mil Sombras**: aliados invocados duran +50 % y golpean +1 | Clon de Sombra (1), Sustitución (2), Corte de Aire (4) |

### 15.3 Técnicas: máximo 3
`BALANCE.techniqueSlots = 3`. El kit se aprende solo con los niveles. Lo demás (maestros, manuales, la 2.ª afinidad) se enseña con `teachableFor`: técnicas **aprendibles** y comunes de tus afinidades y las de tu afinidad de nacimiento que **no** están en tu kit (antes salían por nivel). Si no hay ranura libre, va al grimorio y sustituye a una equipada (gasta un turno). Las técnicas de la 2.ª afinidad siguen su propio ritmo por nivel (`tier2`) mientras se decide la recompensa definitiva de los jefes.

### 15.4 Armaduras por clase
Ligera (Chaleco acolchado, +1, Fuerza 3), media (Cota de láminas, +2, Fuerza 4) y pesada (Coraza de pizarra, +4, Fuerza 5). `EquipArmor` se rechaza con `too_weak` si falta Fuerza (`canWear`). La Poción de Fuerza (una por jefe) y el tanque (Fuerza 4 de salida) abren las clases más pesadas.

### 15.5 Otros arreglos
- Escalera: `interactTarget` (núcleo, probado) prioriza bajar si estás sobre la salida y no está sellada; el mercader del jefe se coloca a más de 2 casillas de ella.
- Efectividad: `DamageApplied.mult` se muestra como texto flotante («¡Muy eficaz!», «Poco eficaz», «¡Tu punto débil!», «Lo resistes») y `effectivenessNotice` lo lleva al HUD.
- Guardado: `SCHEMA_VERSION = 13` (nuevo `Player.passive`).

## 16. Mundo, aldea y checkpoint **[Implementado en el Hito 7.1]**
Capa opcional sobre el motor: `createGame({ world: true })` empieza en la **aldea** (`floor = 0`, `GameState.world`). Sin esa opción el juego es el lineal de siempre (lo usan las pruebas y `?linear`).

### 16.1 Estado
`WorldState = { zone, unlocked, cleared, incursions, defeats }`: la zona actual (null = aldea), las zonas abiertas y completadas, cuántas veces se ha repetido cada zona completada y cuántas veces has despertado tras caer. Las zonas son datos (`content/world.ts`): `id`, nombre, sectores `first..last`, estética, zona previa y jefe.

### 16.2 Cómo se viaja
La aldea tiene un cartel (`cartel_mundo`) cuyo menú ofrece una opción por zona abierta (el motor mantiene `npc.offer`). Elegirla (`Choose`) lleva al primer sector de la zona (`maxFloor = last`). Dentro de una zona se baja como siempre; el último sector es **la arena del jefe** y su salida está sellada mientras viva.

### 16.3 Completar y repetir
Cruzar la salida del último sector **completa** la zona, abre las que dependen de ella (`ZoneCleared`) y devuelve a la aldea. Una zona completada puede repetirse: cada repetición cambia la semilla de sus sectores, no hay jefe y no se generan los objetos garantizados de la primera vez (sanación, Poción de Fuerza, cámara oculta, compañero, eco).

### 16.4 Caer
Con mundo, perder toda la vida no acaba la partida: al final de la ronda se despierta en la aldea (`PlayerFell` en lugar de `PlayerDefeated`) con vida y kiro llenos, sin estados, **sin llaves y con la mitad de las monedas**. Se conservan nivel, técnicas, equipo, joyas, reliquias, afinidades y lo identificado. El progreso de la zona se pierde (se vuelve a entrar por su primer sector).

### 16.5 PNJ de la aldea
Santuario (`checkpoint`: cura por completo, cura también al compañero y emite `CheckpointSaved`), cartel (`travel`), Peregrina (`dialogue`: lore y consejos), mercader (repone el género cada vez que se vuelve, según la zona más lejana abierta), mesa de forja, **baúl** (`baul_aldea`, ventana de guardar y sacar) y **posada** (`posada_aldea`, elegir compañero). Los PNJ con `reusable` no se «gastan» y solo se presentan la primera vez.

### 16.6 Guardado
`SCHEMA_VERSION = 16`. El estado es JSON puro; la presentación lo guarda al recibir `CheckpointSaved` y lo recupera con «Continuar» (se descarta si la versión de esquema no coincide).

### 16.7 Zonas largas y arena de jefe (Hito 7.2)
`levels` de cada zona cuenta solo los pisos normales (Umbral 5, Raíces 6); **el piso siguiente es la arena del jefe** (`ZONE_BOSS_FLOORS`, `dungeon/arena.ts`): una antesala con una Poción de Sanación a mano, una puerta doble, un salón con seis pilares para cubrirse y la salida al fondo; sin más enemigos, cofres ni desafíos que el jefe. Al repetir una zona completada la arena no existe. El resto del juego (Poción de Fuerza, sala oculta; `forgeFloors` está vacío desde el Hito 9.6) se coloca por piso normal. Los números de piso siguen siendo globales: Umbral 1–5 + arena 6; Raíces 7–12 + arena 13.

### 16.8 Cambios de reglas del 7.2
- **Clon de Sombra** (`target: { kind: 'place', range: 5 }`): eliges una casilla libre y visible hasta a 5 casillas y el clon aparece ahí; el jugador no se mueve.
- **Armas cuerpo a cuerpo más raras**: su peso en las tablas de botín baja (hoja afilada 1, lanza 1, hoja de ceniza 1; en la tabla general de cofres, hoja afilada 1 frente a vestimentas, joyas y reservas con pesos 3–9).
- **Arrojadizas con más alcance y más probabilidad de romperse**: shuriken 8 casillas y 40 %; kunai arrojadizo 7 casillas y 30 %; senbon 9 casillas y 55 %.
- Forjas también en los pisos 8, 10 y 12.

## 17. Compañeros de la aldea (Hito 7.3)
Detalle de diseño en `14_hito7_mundo_aldea_circulo.md` §11. Resumen de reglas del núcleo:
- **Elegir**: `Choose` en la posada (`companero_<héroe>` o `companero_ninguno`); candidatos = héroes desbloqueados (`world.heroes`) menos el tuyo. Cambiar o despedir pasa **todo** el equipo, bolsa y carcaj del compañero al baúl (`world.chest`) y conserva las órdenes.
- **Estadísticas** (`companionStatsOf`): vida `14 + 2·nivel`, kiro `6 + nivel`, poder `4 + ⌊(nivel−1)/2⌋` más arma, defensa de vestimenta y joyas; se recalculan en cada turno con **tu** nivel. Regenera 1 de vida cada 6 rondas.
- **Órdenes** (`CompanionOrder`, gratis): `engage` = `auto` | `passive` | `assist` y `style` = `tecnicas` | `fisico` | `mixto`.
- **Equipo** (`CompanionGive` / `CompanionTake`): arma, vestimenta, 2 joyas, pociones de sanación/kiro conocidas (bolsa) y arrojadizas (carcaj). Solo objetos **identificados y no malditos**. Gratis en la aldea; fuera cuesta un turno. Lo desplazado vuelve a quien lo dio; dar prueba primero con tu equipaje y, en la aldea, con el baúl.
- **Baúl** (`ChestPut` / `ChestTake`): gratis, exige estar junto al baúl.
- **IA** (`runCompanion`): bebe poción (≤ 50 % de vida), te la da (tú ≤ 30 % y a su lado), cura o protege si alguien baja del 60 %, ataca según la orden y el estilo, se recoloca sin separarse de ti y, si se queda a más de 6 casillas, aparece a tu lado. Las armas arrojadizas que lanza usan la tirada de rotura normal; las que no se rompen quedan clavadas o en el suelo (`Drop.owner = 'companion'`) y **al recogerlas vuelven a su carcaj**.
- **Derribado**: no muere; conserva todo y se levanta con la mitad de su vida al pasar al siguiente piso; en la aldea o rezando se cura por completo.
- Los enemigos restan la **defensa** del compañero (`Ally.defense`) al dañarlo.

## 18. Modo debug
`?debug` crea la partida con `debug: true` (`GameState.debug = { god }`, `null` en una partida normal) y activa un panel de atajos que llama a `applyDebug(state, DebugAction)`; la partida debug no se guarda ni sobrescribe la real. Ver `14_hito7_mundo_aldea_circulo.md` §12.

## 19. Reclutar compañeros (Hito 7.4)
Diseño completo en `14_hito7_mundo_aldea_circulo.md` §13. Reglas del núcleo:
- `world.heroes` = héroes que pueden acompañarte; **vacía** al empezar (las partidas antiguas conservan los cinco). Candidatos de la posada = `world.heroes` menos el tuyo.
- Cada héroe tiene **un encuentro fijo** (`RECRUITS` en `content/recruits.ts`) y un método: `talk` (una respuesta correcta entre tres), `duel` (acepta → su rival `rival_<héroe>` aparece alerta; vencerlo lo recluta y suelta `BALANCE.echoLoot`), `rescue` (cortar las ataduras), `gift` (3 esquirlas o 40 monedas) y `pay` (30 monedas, en la aldea tras completar el Umbral).
- **Dónde**: `descend` pide al generador los reclutas de ese piso (`recruitsOnFloor`: nunca arena ni jefe, nunca el tuyo ni uno ya reclutado); `refreshInn` pone al visitante de la aldea (`recruitsInVillage`). Un recluta pendiente reaparece al repetir la zona.
- El rival del duelo es `summoned` y `noLoot`: **no cuenta** para despejar el sector ni da el botín normal; sus estadísticas dependen del piso (`rivalStats`).
- **Hito 9.6:** reclutado en plena misión, el héroe **se une como compañero al momento** si no llevabas ninguno; si ya llevas uno, se abre la decisión pendiente `recruit` (`state.pick`): *sustituir* (el anterior vuelve a la aldea y deja su equipo en el baúl) o *seguir con el actual* (el nuevo espera en la posada). Responder con `Pick` es gratis.
- Eventos `HeroUnlocked` (aviso y, en la aldea, guardado) y `DuelStarted`. Las respuestas equivocadas de una charla gastan un turno y no desbloquean nada; no hay forma de quedarse sin reclutarlo: se puede volver a hablar, o repetir la zona.

## 20. Reglas del Hito 8 **[Implementado]**
Detalle y tablas en `15_hito8_campana_final.md`.
- **Nivel por experiencia** (30 + 20 por nivel; máximo 50). Kit del personaje: la 2.ª técnica al nivel 4 y la 3.ª al 8.
- **Campaña de nueve zonas** (69 pisos); el último piso de cada zona es la arena de su jefe. Los enemigos escalan desde el primer piso de su zona.
- **Ecos Primordiales:** 7 jefes opcionales (pisos 70–76). Destino tras vencerlos: sellar en ti (máx. `ECO_CAPACITY` = 2), en un compañero o liberar. Los sellados en ti dan bonus y la técnica «Despertar: <Eco>» (poder y defensa unas rondas, después agotamiento).
- **Encargos:** hasta 4 activos (`MAX_ACTIVE_QUESTS`); objetivos cazar, duelo, entregar y despejar; recompensas de monedas, esquirlas, XP, equipo, objetos, técnica, estadística y mejoras de la aldea.
- **Fabricación:** materiales `mat:<slug>`, recetas, comando `Craft` en la mesa de forja.
- **Final:** tras vencer a Ōkane, la Campana Mayor ofrece cinco desenlaces con requisitos (`endingAvailable`); el Tañido lanza al Gran Eco (1500 de vida +10 % por Eco no liberado). No se puede abandonar el Campanario sin elegir.

## 21. Reglas del Hito 9 **[Implementado]**
Detalle, tablas y números en `16_hito9_inventario_armas_plantel.md`.
- **Potenciadores en %:** Potenciado/Protegido/Vulnerable ±30 % (mínimo 2); veneno y quemadura 4 % de la vida máxima por ronda (1,2 % en jefes).
- **Inventario por huecos:** 12 huecos comunes; pilas de 4 (pociones y pergaminos), 12 (arrojadizas), 10 (materiales) y 20 (ingredientes). Cinco bolsas de tres niveles que añaden huecos. Lo que no cabe queda en el suelo. Venta al 40 %.
- **Armas:** daño base normalizado por tramo; cada arma trae un **efecto** de su elemento (electriza, ralentiza o congela, quema, empuja, resquebraja, pliega). **Resonancia** con tu afinidad: ×1,5 de probabilidad, +1 ronda, +20 % de salto. La forja mejora un % de la bonificación.
- **Encantamientos:** Kohaku talla cristales (siete) y los usa para encantar armas o imbuir arrojadizas. Las siete armas legendarias ya llevan su efecto y no se encantan.
- **Alquimia:** Ginjirō fabrica 21 recetas con 12 ingredientes; cada receta se aprende una vez por expedición pagando, entregando muestras, cobrando un encargo o despejando una zona.
- **Cámaras ocultas:** solo con Buscar (`H`); aviso de «aura misteriosa». **Salidas:** 65 % en nicho de pared, el resto en escalera en medio de la sala.
- **Personajes:** `Player.hero` (identidad, kit, pasiva) separado de `Player.affinity` (elemento). 16 héroes; se empieza con 2 y el resto se desbloquea al reclutarlos. Las técnicas del kit de un héroe se pueden usar aunque su elemento sea otro.
