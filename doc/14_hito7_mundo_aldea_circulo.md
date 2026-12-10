# Hito 7 — Mundo por zonas, aldea con checkpoint, el Círculo y un plantel mucho mayor

> Estado: **diseño + primera entrega (7.1) implementada**. Nace de lo que pidió el jugador el 10-11 de diciembre de 2026. Todo es original: los arquetipos se inspiran en los de *Naruto* (clones, linajes oculares, espacio-tiempo, experimentos, marionetistas, taijutsu, copia, agua de largo alcance frente a espadachín tanque), pero los nombres, diseños y técnicas son propios. El plantel es **datos** (`content/characters.ts`): cambiar un nombre o un aspecto después es barato.

## 1. Qué cambia respecto al juego lineal

| Antes | Ahora |
|---|---|
| 6 sectores seguidos, una sola vida, fin. | Una **aldea** (centro de operaciones) y un **mapa del mundo** con zonas: eliges a dónde ir, como en *Pokémon Mundo Misterioso*. |
| Morir = fin de la expedición. | La aldea es el **checkpoint**: si caes, despiertas en ella (con un coste), y la partida se **guarda** en el navegador. |
| Cinco personajes, todos disponibles. | Un plantel ampliable de ~15: empiezas con pocos y **desbloqueas** al cumplir hazañas, llegar a sitios o conocer a alguien en la historia. |
| Jefes sueltos. | Los jefes son **Campanas del Círculo de la Campana Hueca**, una organización con motivación propia. |

El modo lineal sigue existiendo en el núcleo (lo usan las pruebas y `?linear`), y el mundo es una capa opcional: `createGame({ world: true })`.

## 2. El mundo

**Aldea de Hotaru** (centro): santuario (checkpoint y descanso), cartel del mundo (elegir destino), mercader, herrero (mesa de forja), la anciana Peregrina (historia y pistas) y, más adelante, el Tablón de Hazañas y el cuartel de reclutas (cambiar de personaje).

**Zonas.** Cada zona son 3 sectores (dos normales + el del jefe), con su estética, enemigos y un jefe-Campana. Al caer el jefe, la salida del sector final te devuelve a la aldea y se abre la zona siguiente. Una zona ya completada se puede repetir como **incursión** (sin jefe y sin los objetos garantizados de la primera vez) para botín y experiencia.

| Id | Zona | Profundidad | Estética | Jefe (Campana) | Se abre al… |
|---|---|---|---|---|---|
| `umbral` | Bosque del Umbral | 1–3 | bosque oscuro | 1ª — Sōkan, Predicador Hueco | empezar |
| `raices` | Raíces Hundidas | 4–6 | raíces y cuevas | 2ª — Yūgiri, el Hilo Roto | vencer a Sōkan |
| `ceniza` | Santuario de Ceniza | 7–9 | ceniza y brasas | 3ª — *por diseñar* (7.2) | vencer a Yūgiri |
| `canteras` | Canteras del Trueno Mudo | 10–12 | minas y tormenta | 4ª — Raikō, el Sordo | 7.4 |
| `marea` | Santuario de la Marea Negra | 13–15 | canales y compuertas | 5ª — Gyōkō, Espada de la Marea Negra | 7.4 |
| `observatorio` | Observatorio de Ceniza | 16–18 | ruinas astrales | 6ª — Hōshi, la Observadora | 7.4 |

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

## 8. Cambio técnico importante: personaje ≠ afinidad

Hoy `Player.affinity` hace de **elemento** y de **identificador de personaje** a la vez (5 héroes = 5 afinidades). Con quince personajes hay que separarlos: `Player.hero: string` (id del personaje, para kit, pasiva, retrato y arte) y `Player.affinity` (el elemento, para el ciclo fuerte/débil). Se hace en 7.3 junto con los primeros personajes nuevos; el estado guardado sube de versión de esquema.

## 9. Hitos

| Hito | Contenido | Estado |
|---|---|---|
| **7.1** | Capa de mundo: aldea, cartel del mundo, zonas 1–2, viaje, regreso tras el jefe, **checkpoint con guardado y Continuar**, penalización por caer, estética por zona | **hecho** |
| **7.2** | El Círculo: lore y diálogos, 3ª zona y 3ª Campana, recompensas de jefe (técnica / arma), mercader que **compra** (venta de objetos) y mesa de **encantamientos** (pendientes de 6.11) | pendiente |
| **7.3** | Perfil y desbloqueos, hazañas, tarjetas veladas, `Player.hero`, 3–4 personajes nuevos (Kazan, Tsumugi, Gōdō, Sazanami) con arte propio | pendiente |
| **7.4** | Resto del plantel, encuentros de historia con diálogo, zonas 4–6 (Canteras, Marea, Observatorio) y Ecos/pactos | pendiente |
| **7.5** | Pantalla propia del mapa del mundo con ilustraciones, modo clásico, equilibrio general | pendiente |

## 10. Decisiones por defecto (a confirmar con el jugador)

1. Penalización al caer: mitad de monedas + llaves + progreso de zona (conserva el resto).
2. Zona = 2 sectores normales + 1 de jefe; sin límite de repetición de zonas completadas (sin jefe).
3. Un único «slot» de guardado automático.
4. La Revelación y las ventas se quedan como estaban hasta 7.2.
