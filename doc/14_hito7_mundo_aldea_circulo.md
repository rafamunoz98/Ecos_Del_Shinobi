# Hito 7 — Mundo por zonas, aldea con checkpoint, el Círculo y un plantel mucho mayor

> Estado: **diseño + entregas 7.1, 7.2, 7.3 y 7.4 implementadas** (mundo y aldea, zonas largas con pisos de jefe, modo debug, compañeros y reclutamiento por el camino). Nace de lo que pidió el jugador el 10-11 de diciembre de 2026. Todo es original: los arquetipos se inspiran en los de *Naruto* (clones, linajes oculares, espacio-tiempo, experimentos, marionetistas, taijutsu, copia, agua de largo alcance frente a espadachín tanque), pero los nombres, diseños y técnicas son propios. El plantel es **datos** (`content/characters.ts`): cambiar un nombre o un aspecto después es barato.

## 1. Qué cambia respecto al juego lineal

| Antes | Ahora |
|---|---|
| 6 sectores seguidos, una sola vida, fin. | Una **aldea** (centro de operaciones) y un **mapa del mundo** con zonas: eliges a dónde ir, como en *Pokémon Mundo Misterioso*. |
| Morir = fin de la expedición. | La aldea es el **checkpoint**: si caes, despiertas en ella (con un coste), y la partida se **guarda** en el navegador. |
| Cinco personajes, todos disponibles. | Un plantel ampliable de ~15: empiezas con pocos y **desbloqueas** al cumplir hazañas, llegar a sitios o conocer a alguien en la historia. |
| Jefes sueltos. | Los jefes son **Campanas del Círculo de la Campana Hueca**, una organización con motivación propia. |

El modo lineal sigue existiendo en el núcleo (lo usan las pruebas y `?linear`), y el mundo es una capa opcional: `createGame({ world: true })`.

## 2. El mundo

**Aldea de Hotaru** (centro, plano de 40×26 con casas, caminos, estanque, árboles y farolillos): santuario (checkpoint y descanso), cartel del mundo (elegir destino), mercader, herrero (mesa de forja), la anciana Peregrina (historia y pistas), el **baúl de la aldea** (guardar y sacar objetos) y la **posada** (elegir compañero, §11). Más adelante: el Tablón de Hazañas.

**Zonas.** Cada zona son varios pisos normales (5 en el Umbral, 6 en las Raíces) y **un piso propio para el jefe**: una arena cerrada con antesala, pilares y la salida al fondo. Cada piso conserva su estética y enemigos. Al caer el jefe, la salida de la arena te devuelve a la aldea y se abre la zona siguiente. Al volver a una zona ya completada no hay arena. Una zona ya completada se puede repetir como **incursión** (sin jefe y sin los objetos garantizados de la primera vez) para botín y experiencia.

| Id | Zona | Profundidad | Estética | Jefe (Campana) | Se abre al… |
|---|---|---|---|---|---|
| `umbral` | Bosque del Umbral | pisos 1–5 + arena (6) | bosque oscuro | 1ª — Sōkan, Predicador Hueco | empezar |
| `raices` | Raíces Hundidas | pisos 7–12 + arena (13) | raíces y cuevas | 2ª — Yūgiri, el Hilo Roto | vencer a Sōkan |
| `ceniza` | Santuario de Ceniza | por renumerar | ceniza y brasas | 3ª — *por diseñar* (7.2) | vencer a Yūgiri |
| `canteras` | Canteras del Trueno Mudo | por renumerar | minas y tormenta | 4ª — Raikō, el Sordo | 7.7 |
| `marea` | Santuario de la Marea Negra | por renumerar | canales y compuertas | 5ª — Gyōkō, Espada de la Marea Negra | 7.7 |
| `observatorio` | Observatorio de Ceniza | por renumerar | ruinas astrales | 6ª — Hōshi, la Observadora | 7.7 |

Ideas para después (estilo PMD): destinos **no hostiles** (aldeas vecinas, un mercado nocturno), zonas bifurcadas (elegir entre dos caminos), eventos temporales y un volcán de final de juego.

### Mapa del mundo (interfaz)
Se abre desde el cartel de la aldea. Muestra cada destino con su nombre, estética, jefe (cuando se conoce), profundidad recomendada y estado (nuevo / en curso / completada / bloqueada, con la condición). Primera entrega: la lista de destinos reutiliza la ventana de elección de los PNJ (el cartel *es* un PNJ con una opción por zona abierta); más adelante tendrá su propia pantalla con ilustraciones.

## 3. Checkpoints, guardado y muerte

- **La aldea es el checkpoint.** Al llegar a ella (por vencer a un jefe o por caer) y al rezar en el santuario, la partida se guarda (`localStorage`, clave `ecos_del_shinobi.save.v1`). La pantalla de selección ofrecerá **Continuar**.
- **Al caer en una zona**: despiertas en la aldea con la vida y el kiro llenos. **Pierdes** la mitad de las monedas y las llaves, y el progreso de la zona (empiezas de nuevo en su primer sector; el jefe vivo sigue vivo). **Conservas** nivel, técnicas, equipo, joyas, reliquias, afinidad y conocimiento de pociones. Se cuenta cada derrota (`world.defeats`).
- **Modo clásico** (pendiente de decisión): muerte permanente, para quien quiera el rogue-like puro.

## 4. El Círculo de la Campana Hueca

Secta nacida tras la Noche de las Mil Campanas. Cree que los **Ecos Primordiales** (las criaturas-sello) deben ser liberados y que el mundo debe «sonar de nuevo». Cada miembro es una **Campana**: lleva una capa gris ceniza con una campana agrietada y un **badajo** (fragmento de campana) que lo ata a un Eco concreto. Nueve Campanas en total; el que las dirige es **el Badajo Mayor** (final del juego).

- Enemigos comunes: **shinobi** (Aprendiz Renegado, Monje Hueco, Acólito de la Campana, Sellador…) y **monstruos** (criaturas contaminadas por el Pulso).
- Cada jefe da una **recompensa coherente con quién es** (propuestas; el jugador aún las está pensando):
  - Sōkan (campana/sellos): técnica **Redoble Sordo** o el cayado.
  - Yūgiri (hilos/marionetas): técnica **Hilo Atrapador**, un arma de hilo, o una marioneta aliada.
  - Gyōkō (espada que devora kiro): el arma **Colmillo Devorador**; además, un personaje desbloqueable.
  - Un **pacto con un Eco** en lugares concretos (equivalente a tomar el poder de una bestia): modo temporal con coste (ver §6).

## 5. Plantel: arquetipos → personajes originales

Ya existen cinco (Momoka, Mizuna, Jūrō, Tōma, Ren). Propuesta de los diez siguientes; cada uno con **pasiva**, **3 técnicas** y condición de desbloqueo.

| Personaje (original) | Arquetipo | Idea de juego | Afinidad | Desbloqueo |
|---|---|---|---|---|
| **Kazan, Portador del Eco** | clones + poder de bestia + modo sabio | *Despertar del Eco*: unos turnos de poder y regeneración, luego agotamiento; *Trance de Musgo*: quieto, carga el siguiente golpe | ascua | completar la zona 1 |
| **Yoru, Mirada Vacía** | linaje ocular (varias «miradas» despertables) | ve los ataques anunciados con un turno de antelación; la mirada despertada (Espejo / Vacío / Eclipse) cambia sus técnicas | rayo | derrotar a un jefe sin recibir daño |
| **Tokiwa, Maestro del Paso** | espacio-tiempo | lanza **marcas**; *Paso a la marca* (teletransporte) y una esfera giratoria de corto alcance | rayo | llegar a la zona 3 |
| **Mamushi, la Experimentadora** | serpientes y experimentos | veneno, invoca serpientes, se regenera mudando la piel; roba una técnica enemiga por expedición | marea | encontrarla (encuentro en Raíces Hundidas) y escuchar su historia |
| **Tsumugi, la Titiritera** | marionetista | marioneta propia permanente que mantiene con kiro; hilos que atan | vendaval | vencer a Yūgiri |
| **Gōdō, Puño Recto** | taijutsu | sin técnicas de kiro: **Puertas** que gastan vida a cambio de poder; el más fuerte a puñetazos | piedra | ganar 25 combates a puños |
| **Shirogane, el Copista** | ninja copista | *Copia*: aprende durante un uso la última técnica que viste usar a un enemigo | rayo | haber usado 15 técnicas distintas |
| **Sazanami, Arquera de la Marea** | agua de largo alcance | dardos de agua (alcance 6), burbujas que inmovilizan, niebla; débil de cerca | marea | completar una zona sin pisar cuerpo a cuerpo (por diseñar) |
| **Gyōkō, Espada de la Marea Negra** | espadachín tanque de agua | espada que devora kiro y escudo de agua; el más resistente del agua | marea | derrotarle en su zona y perdonarle |
| **Hōshi, la Observadora** | ilusionista astral | engaños, espejismos y trampas de tiempo | vendaval | completar el Observatorio |

**Encuentros de historia**: la mayoría de ellos pueden **aparecer en el camino** (un viajero en un sector, un cautivo, un rival que te desafía) y tienen conversaciones propias aunque todavía no estén desbloqueados; desbloquear es otra cosa (la hazaña o el lugar).

**Variedad dentro de un mismo arquetipo**: dos personajes de agua (uno de largo alcance, otro tanque), dos de rayo rápidos pero distintos (asesino frente a espacio-tiempo)…

## 6. Ecos Primordiales y pactos (idea)

En lugares concretos del mundo duerme un Eco. Un **pacto** concede una **forma de Eco**: durante unos turnos, más poder y regeneración; después, agotamiento. Cada Eco tiene un dominio (brasa, marea, piedra, raíz, trueno…). Solo uno activo por expedición. Se desbloquea al derrotar o sellar al Eco guardián (jefe opcional de zona).

## 7. Desbloqueos y progreso permanente

Se guarda en el navegador un **perfil** (`ecos_del_shinobi.profile.v1`): héroes desbloqueados, hazañas, zonas completadas, derrotas, mejores marcas. La pantalla de selección enseña los bloqueados como tarjeta velada con la pista de cómo conseguirlos. Las hazañas se evalúan con los eventos del núcleo (`BossDefeated`, `FloorChanged`, daño recibido por jefe…); el motor solo emite hechos, la presentación decide qué se desbloquea.

## 8. Cambio técnico pendiente: personaje ≠ afinidad

Hoy `Player.affinity` hace de **elemento** y de **identificador de personaje** a la vez (5 héroes = 5 afinidades). Con quince personajes hay que separarlos: `Player.hero: string` (id del personaje, para kit, pasiva, retrato y arte) y `Player.affinity` (el elemento, para el ciclo fuerte/débil). Se hará en 7.6 junto con los primeros personajes nuevos; el estado guardado sube de versión de esquema. Mientras tanto, el compañero guarda el id del héroe en su campo `affinity`, por lo que seguirá funcionando al separarlo.

## 9. Hitos

| Hito | Contenido | Estado |
|---|---|---|
| **7.1** | Capa de mundo: aldea, cartel del mundo, zonas 1–2, viaje, regreso tras el jefe, **checkpoint con guardado y Continuar**, penalización por caer, estética por zona | **hecho** |
| **7.2** | Zonas largas (5 + arena, 6 + arena), **piso propio para cada jefe**, Clon de Sombra colocable, menos armas cuerpo a cuerpo, arrojadizas con más alcance y rotura, **aldea con aspecto de aldea** y **modo debug** (`?debug`) | **hecho** |
| **7.3** | **Compañeros**: posada, órdenes, equipo, pociones y carcaj, baúl de la aldea (§11) | **hecho** |
| **7.4** | **Reclutamiento**: los compañeros se ganan por el camino (hablar, duelo, rescate, entrega, pago) y la posada da rumores (§13) | **hecho** |
| **7.5** | El Círculo: lore y diálogos, 3ª zona y 3ª Campana, recompensas de jefe (técnica / arma), mercader que **compra** y mesa de **encantamientos** | pendiente |
| **7.6** | Perfil permanente y desbloqueos de personajes **jugables**, hazañas, tarjetas veladas, `Player.hero`, 3–4 personajes nuevos (Kazan, Tsumugi, Gōdō, Sazanami) con arte propio y su forma de reclutarlos | pendiente |
| **7.7** | Resto del plantel, encuentros de historia con diálogo, zonas 4–6 (Canteras, Marea, Observatorio) y Ecos/pactos | pendiente |
| **7.8** | Pantalla propia del mapa del mundo con ilustraciones, modo clásico, equilibrio general | pendiente |

## 10. Decisiones por defecto (a confirmar con el jugador)

1. Penalización al caer: mitad de monedas + llaves + progreso de zona (conserva el resto).
2. Zona = 2 sectores normales + 1 de jefe; sin límite de repetición de zonas completadas (sin jefe).
3. Un único «slot» de guardado automático.
4. La Revelación y las ventas se quedan como estaban hasta 7.2.

## 11. Compañeros (Hito 7.3)

**Elegir.** En la **posada** de la aldea hablas con la posadera y eliges un compañero entre los héroes desbloqueados (`world.heroes`: los que has reclutado, §13) salvo el tuyo, o «Ir sin compañero». Se queda contigo en todas las zonas, siempre a una casilla de ti (si se queda atrás más de 6 casillas, aparece a tu lado). Si cae, queda **derribado**: conserva su equipo y **se levanta con media vida al pasar al siguiente piso**; en la aldea y al rezar en el santuario se cura por completo. Si no ha caído, al bajar de piso recupera un cuarto de su vida máxima.

**Estadísticas.** Su vida, kiro, poder y defensa se calculan cada turno a partir de **tu nivel** y de su equipo (`companionStatsOf`). Ignora los requisitos de Fuerza; las mejoras mágicas solo aportan poder o defensa.

**Órdenes** (ventana del compañero, tecla **K** o botón «Compañero»; son **gratis** y no gastan turno):

| Pregunta | Opciones |
|---|---|
| ¿Cuándo ataca? | **Normal** (ataca a los enemigos cercanos) · **No atacar** · **Solo si atacas** (ataca cuando tú golpeas, lanzas o usas una técnica de daño) |
| ¿Con qué ataca? | **Técnicas** (usa su mejor técnica mientras tenga kiro; si no, arma) · **Físico** (cuerpo a cuerpo y arrojadizas, sin kiro) · **Mixto** (técnica contra grupos o enemigos duros y jefes; arma contra el resto) |

Además, sin que se lo ordenes: **bebe** una poción de sanación si baja del 50 %, **te da** una si estás por debajo del 30 % y está a tu lado, usa técnicas de **curación y de apoyo** (protecciones, clon) y se **reposiciona** para seguir golpeando sin separarse de ti. No usa las técnicas que dependen de la posición del jugador (parpadeo, barreras, señuelo).

**Equipo.** Puede llevar **arma, vestimenta y dos joyas**, solo si están **identificados** y **no son malditos**. Al darle algo, lo que llevaba vuelve a quien se lo dio. Puede llevar también **pociones** (sanación y kiro conocidas) en su mochila y **armas arrojadizas** en su carcaj: las lanza a distancia, con la misma probabilidad de romperse que las tuyas; las que no se rompen quedan clavadas o en el suelo y **al recogerlas vuelven a su carcaj**.

**Gratis o no.** Dar y quitar equipo **no gasta turno en la aldea**; fuera de ella cuesta un turno. Las órdenes siempre son gratis.

**Baúl de la aldea.** Se usa junto al baúl (cuenta como interacción): «Guardar» y «Sacar» (y «todo» para pilas). Es gratuito y se conserva aunque caigas en una zona. Al **cambiar o despedir** al compañero, **todo** su equipo, pociones y arrojadizas pasan al baúl (las órdenes se conservan); al elegir uno nuevo se abre su ventana con el aviso «¿Qué le das?», con los objetos de tu equipaje y del baúl.

**Técnico.** `CompanionRecord` guarda héroe, vida, kiro, estado derribado, órdenes, equipo, bolsa y carcaj. Comandos nuevos: `CompanionOrder`, `CompanionGive`, `CompanionTake`, `ChestPut`, `ChestTake` (todos puros, sin turno en los casos gratuitos). `SCHEMA_VERSION` = 16: las partidas guardadas con una versión anterior se descartan. Pruebas en `src/tests/hito73.test.ts`.

## 12. Modo debug (`?debug`)

Abre el juego con `?debug` (por ejemplo `index.html?debug&hero=ascua&seed=3`) y aparece una etiqueta «DEBUG» que abre (como la tecla **F2**) un panel de atajos: **invulnerabilidad**, curación total, +1/+5 niveles, +2 Fuerza, +500 monedas y llaves, **darse todo el equipo y los objetos**, **todas las técnicas** (una segunda afinidad completa), **abrir todas las zonas**, **saltar a cualquier zona o piso (incluida la arena del jefe)**, revelar el mapa, quitar enemigos y matar al jefe. Está pensado para probar sin jugar horas. Las **partidas en modo debug no se guardan** ni sobrescriben tu partida normal. En el núcleo, `GameState.debug` es `null` salvo que se pida (`createGame({ debug: true })`), y `applyDebug` aplica las acciones del panel; las pruebas lo cubren.

## 13. Reclutar compañeros (Hito 7.4)

**Idea.** Los otros shinobi no están en la posada desde el principio: se van conociendo según avanzas, **uno o dos por misión (zona)**, y cada uno se gana de una forma distinta. `world.heroes` (la lista de quienes pueden acompañarte) **empieza vacía** en una partida nueva y se guarda con la partida. El héroe que juegas nunca aparece como recluta, y las partidas antiguas conservan los cinco desbloqueados.

| Héroe | Cómo | Dónde | Detalle |
|---|---|---|---|
| **Mizuna Aoyagi** (marea) | **Hablar** | Umbral, piso 3 | Tres respuestas a «¿por qué haces esto?»; solo la tercera («Para que la campana deje de dar miedo a quien vive aquí abajo») la convence. Las otras le arrancan una réplica y puedes volver a probar. |
| **Tōma Shirasagi** (rayo) | **Duelo** | Umbral, piso 5 | Al aceptar, desenvaina: aparece su rival (vida `16+6·N`, poder `5+⌊N/2⌋`, defensa `1+⌊N/4⌋`, N = piso hasta 12), con sus técnicas y ya alerta. No cuenta para despejar el sector. Vencerlo lo recluta y suelta monedas y esquirlas. |
| **Ren Sorae** (vendaval) | **Pagar** | Aldea, al completar el Umbral | Pasea por la plaza; 30 monedas por sus servicios. Si no te alcanza, vuelve cuando quieras. |
| **Jūrō Kurobane** (ascua) | **Liberar** | Raíces, piso 4 (10 en total) | Atado en la sala más custodiada (como los prisioneros de siempre). Cortar las ataduras lo recluta. |
| **Momoka Iwase** (piedra) | **Entregar** | Raíces, piso 6 (12 en total) | Pide 3 esquirlas de campana **o** 40 monedas; la ventana dice lo que te falta. |

**Reglas comunes.** Nunca en pisos de jefe ni en el primer o segundo piso. El PNJ se coloca en la sala más tranquila (la custodiada en el rescate) usando una semilla propia (`9401 + i`), así que **el resto del sector es idéntico con o sin recluta** y nunca bloquea un paso (probado en 25 semillas). Al entrar, el registro avisa «Hay alguien en este sector que quizá se una a ti» con una pista de cómo (hablarle, desafiarlo…). Si no lo consigues, **vuelve a esperarte** al repetir la zona; deja de aparecer cuando se ha unido. Al unirse, el aviso «¡Nombre puede acompañarte! Búscalo en la posada» y, si es en la aldea, se guarda la partida.

**Posada.** Ofrece «Llamar a …» solo para los reclutados, «Ir sin compañero» y, por cada uno aún sin conocer, «Preguntar por …»: la posadera cuenta **dónde se le ha visto** (zona y piso). Los rumores no gastan la opción.

**Aspecto.** Los reclutas se dibujan con el arte de su héroe, de pie y con un globo sobre la cabeza (tres puntos: quiere hablar o tratar; **exclamación roja**: te desafiará); el prisionero, atado. El rival del duelo lleva un halo rojo. Aparecen en el minimapa en rosa.

**Técnico.** Datos puros en `content/recruits.ts` (`RECRUITS`, `recruitsOnFloor`, `recruitsInVillage`, `rivalStats`); diálogos y PNJ `recluta_<héroe>` en `content/story.ts`; enemigos `rival_<héroe>` en `content/enemies.ts`. En el motor: ganancias `recruit` y `duel`, `unlockHero`, `startDuel`, `winDuel` y `refreshInn` (que **no** repone el género del mercader, a diferencia de `refreshVillage`). Eventos `HeroUnlocked` y `DuelStarted`. Acción de depuración `unlockHeroes` («Reclutar a todos»). `SCHEMA_VERSION` sigue en 16 (los campos nuevos son opcionales). Pruebas en `src/tests/hito74.test.ts`.

**Lo que NO cambia todavía.** El jugador puede **jugar** con cualquiera de los cinco desde el principio; el perfil permanente que desbloquee héroes jugables es el Hito 7.6.
