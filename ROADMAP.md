# Roadmap del portafolio 3D

Diagnóstico y plan al 22 de diciembre de 2026.

**La idea en una línea:** primero que no falle, después que sea fluido, y recién ahí hacerlo más bonito. El mayor freno hoy no es visual: es el peso. Dos modelos concentran cerca del 82 % de la geometría de cada frame.

## Punto de partida (medido)

Mediciones en el build y el servidor local, a 1280×800. El entorno de medición no tiene GPU, así que **no hay cifras de fps**: hay que tomarlas en un equipo y un celular reales antes de empezar la fase 1.

| Métrica | Inicio | Tras la fase 1 | Objetivo |
| --- | --- | --- | --- |
| Descarga inicial sin comprimir | 17,9 MB | **4,4 MB** | menos de 5 MB |
| Triángulos por frame (con sombras) | 1.018.000 | **222.000** | menos de 150.000 (pendiente) |
| Draw calls por frame | 479 | **115** | menos de 120 |
| Triángulos del avatar | 272.412 | **16.000** | 15.000 a 20.000 |
| Triángulos de Chanel | 144.672 | **11.000** | 10.000 a 15.000 |
| Si falla el HDRI | página en blanco | **el mundo carga igual** | el mundo carga igual |
| fps en escritorio / celular de gama media | sin medir | sin medir | 60 / 30 o más |

**Tamaño:** S = cambio puntual · M = varios archivos · L = rediseño o trabajo de modelos.

---

## Fase 0 · Errores visibles ✅

Completada el 22 de diciembre de 2026.

| # | Qué pasaba | Cómo quedó |
| --- | --- | --- |
| 0.1 | Si no cargaba el HDRI externo, la página quedaba en blanco. | El HDRI se sirve desde `public/env/` (158 KB) y, si falla, el mundo carga con sus propias luces. |
| 0.2 | Las hojas se veían como cuadrados negros. Las mariposas tenían el mismo error. | Ambas muestran sus colores. |
| 0.3 | Había un círculo sin función en escritorio. | El botón táctil solo aparece en pantallas táctiles. |
| 0.4 | En móvil, el sonido quedaba sobre el joystick y la barra superior se encimaba. | El sonido pasó a la barra superior, que se compacta. Sin solapes a 390 ni a 360 px. |
| 0.5 | El loader se cerraba a los 6 s aunque faltaran modelos. | Espera lo esencial (`Essentials.jsx`) y no a las mascotas. Si pasan 15 s sin ningún avance, entra igual. |
| 0.6 | "Reducir movimiento" se respetaba a medias. | Sin vuelo de entrada ni órbita en reposo. |

---

## Fase 1 · Rendimiento: la base de la fluidez ✅

Implementada el 22 de diciembre de 2026. **Falta medir los fps en un computador y un celular reales.**

| # | Mejora | Cómo quedó |
| --- | --- | --- |
| 1.1 | Avatar y mascotas | Mallas reducidas sin perder esqueleto ni textura: avatar 272K → 16K triángulos, Chanel 145K → 11K, Pascual y Bruna 10K → 5K. |
| 1.2 | Computador de Proyectos | De 83 mallas a una por tipo de material. |
| 1.3 | Resto del mundo | Todos los modelos fijos se unen al cargar (`mergeStatic.js`). Árboles, rocas y camino se dibujan en grupo. |
| 1.4 | Archivos | Pascual pasó de FBX a GLB y las texturas, a WebP. El logo bajó de 955 KB a 4 KB. |
| 1.5 | Carga por etapas | Las mascotas empiezan a descargarse cuando lo esencial ya llegó. |
| 1.6 | Calidad adaptativa | Tres niveles (`Quality.jsx`). Los celulares y equipos modestos parten en el medio; si los fps bajan de 45 de forma sostenida, baja un nivel. |
| 1.7 | Pausa | Con un panel o el menú de secciones abierto, el mundo deja de dibujarse a los 1,6 s. |
| 1.8 | Limpieza | Borrados `rover.glb`, `Lighthouse.glb`, `TownCenter.glb`, `Grass.glb` y `DogModel.jsx`. Los originales pesados están en `modelos-originales/`, que no se publica. |

**Pendiente:** el objetivo de 150.000 triángulos. Lo que queda está repartido: avatar (32K con su sombra), pasto (31K), mascotas (42K), agua (18K) y camino (15K). Conviene seguir solo si las mediciones reales lo piden.

---

## Fase 2 · Animación, cámara y movimiento ✅

Completada el 22 de diciembre de 2026.

| # | Mejora | Cómo quedó |
| --- | --- | --- |
| 2.1 | Suavizado independiente de los fps | Giros, rebotes, pasto, mascotas y cielo usan `damp.js`: se mueven igual a 60 y a 120 Hz. |
| 2.2 | Aceleración y frenado | El avatar tiene inercia corta y mezcla reposo, caminata y carrera según su velocidad real, con los pasos sincronizados. |
| 2.3 | Colisiones | Fuente, monumentos, árboles, rocas y faroles son sólidos (`obstacles.js`). El avatar se desliza por el borde y las mascotas los rodean. |
| 2.4 | Encuadre inicial | Las estaciones se reordenaron alrededor de la plaza: en escritorio se ven las cinco al entrar. En celular vertical solo caben la fuente y Experiencia; el resto se alcanza con el minimapa. |
| 2.5 | Viaje entre secciones | Al abrir una sección lejana, el avatar aparece junto a ella y sigue ahí al cerrar. |
| 2.6 | Plano por estación | Cada una tiene su propio ángulo (`SHOTS` en `Player.jsx`). |
| 2.7 | Clic o toque para caminar | Rodea los obstáculos y corre si el destino está lejos. En móvil convive con el joystick. |
| 2.8 | Paneles | Título, texto y tarjetas entran en secuencia. Toda la interfaz usa una sola curva. |

**Además:** se corrigió un destello blanco intermitente de pantalla completa. Lo causaban las motas de luz (`Motes.jsx`), que dividían por cero en su centro. Las etiquetas de las estaciones ya no se cortan en los bordes ni tapan la barra superior.

---

## Fase 3 · Un 3D más profesional ✅

Completada el 22 de diciembre de 2026.

| # | Mejora | Cómo quedó |
| --- | --- | --- |
| 3.1 | Una sola dirección de arte | Diez colores y un material mate de caras planas para todo el mundo (`palette.js`). El avatar y las mascotas conservan su modelo y su pelaje. |
| 3.2 | Tone mapping | Efecto `ToneMapping` en modo Neutral: cuida las luces altas sin virar los colores. Se eligió en vez de AgX o ACES porque estos tienden a lavar o virar la paleta. |
| 3.3 | Gradación más limpia | El HDRI bajó a un 10 % y ya no tiñe de azul. Viñeta de 0,74 a 0,42. |
| 3.4 | Sombras de contacto | Pintadas en una textura del suelo (`groundMask.js`) a partir de los obstáculos: sin mallas ni draw calls extra. |
| 3.5 | Jerarquía visual | Caminos y plaza de adoquines claros (`Paving.jsx`). El color intenso queda para los faros de las estaciones. |
| 3.6 | Monumentos que cuentan algo | Proyectos: escritorio con capturas reales de Nexo Factura, Navaxa, NexoCotiza y Nexo Software. Stack: grúa que apila los módulos. Experiencia: torre con un piso por etapa y el siguiente en obra. |
| 3.7 | Identidad local | Paltos con paltas, La Campana y El Roble en el horizonte, y la bandera de Nexo. |
| 3.8 | Agua y horizonte | Orilla transparente, espuma en los roqueríos y mar que se funde con el cielo. La cámara va más baja para mostrar el horizonte. |
| 3.9 | Noche completa | La luz inicial sale de la altura real del sol en Quillota y avanza una hora por minuto. De noche se encienden faroles y ventanas. Para ver otra hora: `?hora=21`. |

**Costo:** 112 draw calls y 209.000 triángulos por cuadro (antes 115 y 222.000), con 4,1 MB de descarga.

**Además:** las etiquetas flotantes de las estaciones ahora abren su sección; antes se tragaban el clic.

**Si agregas una etapa o un producto:** los pisos de la torre están en `STAGES` y las capturas en `public/pantallas.webp` (mosaico de 2×2), ambos usados por `Monuments.jsx`.

---

## Fase 4 · Navegación e interfaz ✅

Completada el 22 de diciembre de 2026.

| # | Mejora | Cómo quedó |
| --- | --- | --- |
| 4.1 | Portada con dos caminos | Nombre, rol, una frase, "Ver proyectos" y "Explorar la isla", con la isla en vivo detrás. Se puede leer y usar mientras el 3D carga. |
| 4.2 | Enlace al portafolio 2D | En la portada y en la ayuda. |
| 4.3 | Navegación siempre visible | Barra superior en escritorio, barra inferior en celular, y teclas 1 a 5. Reemplaza al menú "Secciones". |
| 4.4 | Panel lateral | La cámara centra el monumento en la parte libre. En celular es una hoja que sube desde abajo. |
| 4.5 | Pasar de una sección a otra | Botones anterior y siguiente al final de cada panel. |
| 4.6 | Fichas de proyecto | Tres destacados con captura (Nexo Factura, Hambuscador, Navaxa) y el resto agrupado. Cada ficha tiene problema, solución, rol y tecnologías. |
| 4.7 | Botón Atrás | Vuelve a la vista anterior, y cada proyecto tiene su enlace (`#proyectos/nexo-factura`). |
| 4.8 | Etiquetas de tamaño estable | Mismo tamaño a cualquier distancia, las lejanas más tenues, y ya no quedan bajo el minimapa. |
| 4.9 | Ayuda contextual | La pista se va con el primer paso y queda un botón "?". |
| 4.10 | Logos legibles | 52 px, recortados y sobre fondo oscuro cuando son celestes. |
| 4.11 | Accesibilidad | El foco entra al panel y vuelve al cerrar. Lo tapado no recibe el Tab. Sin WebGL, el contenido sigue disponible. |
| 4.12 | Buscadores y redes | Open Graph con imagen, URL canónica, datos estructurados, mapa del sitio y todo el contenido en HTML sin JavaScript. |
| 4.13 | Versión en inglés | Botón en la portada y la barra, o `?lang=en`. El CV y el sitio 2D siguen solo en español. |

---

## Fase 5 · Contenido ✅

| # | Mejora | Cómo quedó |
| --- | --- | --- |
| 5.1 | CV al día ✅ | Incluye Laudus, Nexo Factura y Hambuscador, con las fechas confirmadas. Se genera con `scripts/cv.mjs`. |
| 5.2 | Una sola fuente para el 2D y el 3D ✅ | El 3D publica sus datos en `/contenido.json` y el 2D los copia con `npm run sync`. |
| 5.3 | Capturas y resultados ✅ | Los diez proyectos tienen captura. Los cuatro principales dicen en qué están hoy, con hechos comprobables. |

**Fechas confirmadas:** Hospital Quillota–Petorca 2021–2026, Laudus desde 2026 y Nexo Software desde 2023.

**Correcciones al revisar los sitios:** Nexo Fitness usa FastAPI, no Node.js; su repositorio no es público, así que se quitó "Ver código"; `navaxa.cl` está en línea y ahora se enlaza.

**Lo que solo tú puedes aportar:** qué haces en Laudus, y cifras de uso (gimnasios y barberías activos, documentos emitidos).

---

## Fase 6 · Isla interactiva y modelos propios ✅

Nada de esto es obligatorio para ver los proyectos: es lo que se encuentra quien se queda a explorar.

| # | Mejora | Cómo quedó |
| --- | --- | --- |
| 6.1 | Cosas para hacer ✅ | Pelota y arco, tres mascotas que se acarician y siguen al visitante, ocho paltas escondidas y cinco faroles que se encienden. |
| 6.2 | Monumentos que responden ✅ | Timbre de la casa, pantallas del escritorio, vuelta de la grúa, torre que se enciende piso a piso y carta del buzón. |
| 6.3 | Guía para el visitante ✅ | Un botón dice qué se puede hacer al acercarse (tecla F o toque) y el panel de logros explica los seis que hay. |
| 6.4 | Modelos en Blender ✅ | Escritorio, taller, torre y kiosco nuevos; la casa y la fuente conservan su forma. Todos con sombra de contacto horneada, en `public/monumentos.glb` (301 KB). |

**Medido:** 3,1 MB de descarga inicial, unas 128 órdenes de dibujo y 242.000 triángulos por cuadro. Antes de esta fase eran unas 115 y 209.000. La fluidez en equipos reales es buena, según lo que comprobaste.

**Sin motor de física:** la pelota usa código propio, para no sumar cerca de 1,6 MB.

---

## Orden recomendado

1. ~~Fase 0 completa.~~ Lista.
2. ~~Fase 1.~~ Lista.
3. ~~Fase 2.~~ Lista.
4. ~~Fase 3.~~ Lista.
5. ~~Fase 4.~~ Lista.
6. ~~5.1 y 5.3.~~ Listas.
7. ~~5.2.~~ Lista.
8. ~~Fase 6.~~ Lista.
9. Después de la fase 6: logros guardados entre visitas ✅, imagen para compartir al día ✅, estadísticas sin cookies ✅ (falta activarlas en Vercel) y sitio preparado para un dominio propio ✅ (falta elegirlo).

**Lo que dejaría fuera por ahora:** motor de física, más mascotas o más efectos. Suman peso y no ayudan a que alguien entienda tu trabajo.
