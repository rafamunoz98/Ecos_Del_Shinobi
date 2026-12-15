# Hito 8 — Campaña larga, encargos, equipo, Ecos Primordiales y desenlaces

Resumen de lo construido entre los Hitos 8.0 y 8.5 (diciembre de 2026) tras la petición de «seguir desarrollando el juego con toda la historia». Todo el contenido es original: el Círculo de la Campana Hueca y los Ecos Primordiales son invenciones de este proyecto.

## 1. Qué cambia respecto al Hito 7

| Antes | Ahora |
|---|---|
| 2 zonas, 11 pisos | **9 zonas de campaña (69 pisos)** + 7 cámaras opcionales (pisos 70–76) |
| 2 jefes | **9 jefes de la historia** (uno por zona) + 7 Ecos opcionales + el Gran Eco |
| Un nivel por sector despejado | **Nivel por experiencia** (30 + 20 por nivel; máximo 50) y bonus al despejar un sector |
| Sin misiones | **Tablón de encargos** con 19 misiones secundarias |
| Equipo plano | **Armas con mecánica propia, equipo por tramos, materiales y fabricación** |
| Historia sin final | **Cinco desenlaces** que dependen de lo que hiciste |

## 2. Hito 8.0 — Ajustes tras probar el 7.4

- **Nivel por experiencia**, ya no uno por piso: la campaña es larga y el nivel depende de lo que combates y de los encargos.
- Las técnicas del kit llegan más tarde: la 2.ª al **nivel 4** y la 3.ª al **8**.
- **Menos pociones y pergaminos**, y siempre **de uno en uno**; el objeto de un minidesafío es uno solo.
- La primera misión (Umbral) casi no da mejoras permanentes: la Maestra Sayoko y el altar pasan a las Raíces.
- La poción lanzada deja **nube y gotas**, y los estados (veneno…) se animan.
- **Modo debug**: diez toques seguidos sobre la semilla (en el HUD o en el menú) lo activan, además de `?debug`.

## 3. Hito 8.1 — La campaña

Nueve zonas, cada una con paleta, enemigos, maestros, altares, notas de lore y un jefe con mecánicas propias:

| # | Zona | Pisos | Jefe |
|---|---|---|---|
| 1 | Bosque del Umbral | 1–6 | Sōkan, Predicador Hueco |
| 2 | Raíces Hundidas | 7–13 | Yūgiri, el Hilo Roto |
| 3 | Santuario de Ceniza | 14–20 | Kagaribi, Pira Muda |
| 4 | Canteras del Trueno Mudo | 21–27 | Raikō, el Sordo |
| 5 | Santuario de la Marea Negra | 28–35 | Gyōkō, Marea Negra |
| 6 | Observatorio Roto | 36–43 | Hōshi, la Observadora |
| 7 | Yermo de las Mil Campanas | 44–51 | Kūkyo, Tañido Ausente |
| 8 | Cumbre Sorda | 52–60 | Kogarashi, Viento Desnudo |
| 9 | Campanario Hueco | 61–69 | **Ōkane, el Badajo Mayor** (final) |

- 28 enemigos nuevos (shinobi y monstruos) con arte propio; **escalan desde el primer piso de su zona** (`scaleFrom`) y los débiles dejan de salir (`maxFloor`), de modo que la dificultad sube por tramos.
- Habilidades nuevas: robo de vida (`lifesteal`) y fuego (`fire`); más estados infligibles.
- Mecánicas de jefe: suelo en llamas, robo de vida, escudos, sustituciones, invocaciones y furia.

## 4. Hito 8.4 — Ecos Primordiales

Siete Ecos (el equivalente original de «bestias con cola»): Mohorón (musgo), Alúa (viento), Cenicorno (brasa), Tronante (trueno), Marejal (marea), Lumbrel (cenit) y Sordal (silencio).

- Cada Eco vive en una **cámara opcional** que cuelga de su zona (pisos 70–76); el cartel de la aldea la ofrece hasta que se resuelve.
- Cada uno es un **jefe con mecánicas propias** (escudos, sustituto, invocaciones, frenesí).
- Al vencerlo se decide su **destino**:
  - **Sellarlo en ti** (máximo 2): bonus de estadísticas y la técnica **Despertar: <Eco>** (estado de poder y después agotamiento).
  - **Sellarlo en un compañero**: bonus de portador mayor.
  - **Liberarlo**: bonus pequeño y permanente, y cuenta para los finales.
- Sección de Ecos en el menú, iconos de reliquias y esencias.

## 5. Hito 8.3 — Equipo y fabricación

- Armas con mecánica propia: **hacha** (barrido en arco), **martillo** (empuja), **hojas gemelas** (doble golpe) y **arco** (primer golpe a larga distancia), sumadas a hoja, látigo y lanza.
- Unas 40 armas, 20 vestimentas y 23 joyas **por tramo de zona**: el botín depende del tramo.
- **Materiales** comunes y núcleos de jefe, **recetas** y el comando `Craft`; pestaña **Fabricar** en la mesa de forja (primero lo fabricable, al final lo que ya tienes). Las piezas de los Ecos y del Badajo exigen su esencia.
- Mesas de forja cada 4 sectores desde el piso 14; mejora hasta +6.

## 6. Hito 8.2 — Encargos (misiones secundarias)

- **Tablón de encargos** en la plaza de la aldea: aceptar (hasta **4 a la vez**), consultar el avance y cobrar. Sección «Encargos» en el menú de estado.
- 19 encargos con cuatro tipos de objetivo: **cazar** enemigos, **duelo** contra un shinobi con nombre en un sector concreto, **entregar materiales** y **despejar** sectores.
- 9 shinobi con nombre (Hajime, Nezu, Shiori, Daigo, Ruri, Sen, Mugen, Yuki, Gen), con habilidades y arte propios.
- 14 piezas de **equipo único** (7 armas, 3 vestimentas y 4 joyas) que solo se consiguen por encargo.
- **Mejoras de la aldea** como recompensa: poción de sanación al volver (Ofrenda del pueblo), herrería −25 %, mercader −20 %.
- Las recompensas incluyen monedas, esquirlas, experiencia, equipo, objetos, técnicas, estadísticas y mejoras.

## 7. Hito 8.5 — El final

Al vencer a **Ōkane** aparece la **Campana Mayor** en el piso del jefe y **no se puede salir del Campanario sin responderle** (la afinidad nueva del jefe final no se ofrece: la historia tiene prioridad). Los Ecos que liberaste te ayudan en la arena (regeneración si liberaste al menos 1; además protección si liberaste 3 o más).

| Final | Cómo se consigue | Tono |
|---|---|---|
| **El Silencio** | Romper la campana. Siempre disponible | Quietud |
| **El Portador** | Al menos 1 Eco sellado en ti | Quietud |
| **La Armonía** | Al menos 3 Ecos liberados | Luz |
| **El Alba** (verdadero) | Los 7 Ecos decididos, 4 o más liberados, 4 compañeros reunidos y 8 encargos cobrados | Luz |
| **El Tañido** | Siempre disponible; hace despertar al **Gran Eco** y hay que vencerlo | Sombra |

- El **Gran Eco** (jefe final opcional) tiene 1500 de vida base **+10 % por cada Eco aún no liberado**; vencerlo da la reliquia «Voz de la Campana».
- Las opciones bloqueadas muestran **qué falta** («Falta: liberar 4 o más Ecos (3); cobrar 8 encargos (0/8)»).
- Pantalla de desenlace con título, frase final y los cinco finales (los no vistos aparecen como «???»); el epílogo cuenta qué fue de cada compañero según el tono del final.
- Tras el final la partida continúa: Hotaru y las zonas siguen abiertas. Los finales vistos se guardan en la partida (`world.endings`).

## 8. Pruebas

623 pruebas (Vitest, 41 archivos en el último recuento). Los bloques de este hito: `hito80` (5), `hito81` (14), `hito82` (17), `hito83` (17), `hito84` (13) y `hito85` (11). Verificado a mano en Chromium: tablón, menú de encargos, forja con la pestaña Fabricar, cámaras de Ecos, Campana Mayor con sus cinco opciones, pantalla de desenlace y combate contra el Gran Eco, sin errores de consola.

## 9. Lo que falta (a fecha de 2026-12-15)

- **Personajes jugables extra**: hoy los héroes son los cinco ligados a una afinidad. Desbloquear más protagonistas exige desacoplar `Affinity` del identificador de héroe (`Player.hero`). Es el cambio estructural pendiente (ver sección 8 de `14_hito7_mundo_aldea_circulo.md`).
- **Balance de la campaña completa**: no se ha jugado entera de principio a fin. Hay que revisar precios de la tienda (`weaponBase 18 + bonus × 10` puede ser caro en los tramos altos), economía de monedas, ritmo de experiencia y la tasa de materiales de los encargos de entrega (~0,16 por enemigo).
- **Finales persistentes entre partidas** (hoy solo se guardan por partida) y perfil permanente (Hito 7.6).
- **Contenido del Círculo en la tercera zona** (Hito 7.5) más allá de los jefes.
- **Tienda**: vender objetos y encantar equipo.
- **Audio**: sigue sin probarse con altavoces; no hay música ni efectos específicos del final.
- **Pruebas en dispositivos táctiles reales** y en otros navegadores (Hito de beta web).
