# Roadmap del portafolio 3D

Diagnóstico y plan al 22 de diciembre de 2026.

**La idea en una línea:** primero que no falle, después que sea fluido, y recién ahí hacerlo más bonito. El mayor freno hoy no es visual: es el peso. Dos modelos concentran cerca del 82 % de la geometría de cada frame.

## Punto de partida (medido)

Mediciones en el build y el servidor local, a 1280×800. El entorno de medición no tiene GPU, así que **no hay cifras de fps**: hay que tomarlas en un equipo y un celular reales antes de empezar la fase 1.

| Métrica | Hoy | Objetivo |
| --- | --- | --- |
| Descarga inicial sin comprimir | 17,9 MB | menos de 5 MB |
| Triángulos por frame (con sombras) | 1.018.000 | menos de 150.000 |
| Draw calls por frame | 479 | menos de 120 |
| Triángulos del avatar | 272.412 | 15.000 a 20.000 |
| Triángulos de Chanel | 144.672 | 10.000 a 15.000 |
| Si falla el CDN del HDRI | página en blanco | el mundo carga igual |
| fps en escritorio / celular de gama media | sin medir | 60 / 30 o más |

**Tamaño:** S = cambio puntual · M = varios archivos · L = rediseño o trabajo de modelos.

---

## Fase 0 · Errores visibles

Son cambios chicos y se notan de inmediato.

| # | Qué pasa | Qué hacer | Tamaño |
| --- | --- | --- | --- |
| 0.1 | **Si no carga el HDRI, la página queda en blanco.** `<Environment preset="park">` lo descarga de un CDN externo (`raw.githack.com`) y su error no se captura, así que se cae toda la app. Comprobado también en el build de producción. | Guardar el HDRI en `public/` y envolverlo en `ModelBoundary` (`Scene.jsx`). | S |
| 0.2 | **Las hojas que caen se ven como cuadrados negros.** El material usa `vertexColors`, pero la geometría no tiene ese atributo. | Quitar `vertexColors` en `Leaves` (`Ambiance.jsx:90`). El color por instancia sigue funcionando. | S |
| 0.3 | **Hay un círculo oscuro sin función abajo a la derecha en escritorio.** Es el botón táctil "Entrar": `.touch-act` pisa el `display: none` de `.touch-only`. | Corregir la especificidad en `styles.css`. | S |
| 0.4 | **En móvil los controles se enciman.** El botón de sonido queda sobre el joystick, y el trofeo choca con "Secciones". | Mover el sonido a la barra superior y compactarla bajo 480 px. | S |
| 0.5 | **El loader se cierra a los 6 segundos aunque falten modelos.** A 20 Mbps, los 17,9 MB tardan unos 7 s, así que los objetos aparecen de golpe. | Esperar solo lo esencial y usar el límite de tiempo únicamente si la carga se detuvo (`Loader.jsx`). | S |
| 0.6 | **"Reducir movimiento" se respeta a medias.** El vuelo inicial y la órbita en reposo siguen activos. | Entrar con un fundido y desactivar la órbita (`Player.jsx`). | S |

---

## Fase 1 · Rendimiento: la base de la fluidez

Ninguna animación se ve fluida si el equipo no alcanza a dibujarla. **Es la fase con mejor retorno.**

| # | Mejora | Detalle | Tamaño |
| --- | --- | --- | --- |
| 1.1 | **Simplificar el avatar y Chanel** | Reducir la malla y conservar el detalle en el mapa de normales. `gltf-transform` y `meshoptimizer` ya están instalados. Revisar las deformaciones al caminar y saltar. | M |
| 1.2 | **Unir las piezas del computador de Proyectos** | Son 83 mallas para 1.052 triángulos: 164 draw calls, un tercio del total. Unirlas por material las deja en unas 8. | S |
| 1.3 | **Unir o instanciar el resto** | Fuente (64 draw calls), torre (42), faroles (40) y camino (35). | M |
| 1.4 | **Aligerar los archivos** | Pascual de FBX (4,6 MB) a GLB; texturas PNG a WebP o KTX2; `logo.png` pesa 955 KB y se muestra a 34–60 px. | M |
| 1.5 | **Cargar por etapas** | Primero isla, avatar y estaciones; las mascotas y los detalles, después de entrar. | M |
| 1.6 | **Calidad adaptativa** | `PerformanceMonitor` de drei con tres niveles: resolución, sombras y efectos. En móvil, partir sin profundidad de campo y con sombras de 1024. | M |
| 1.7 | **Pausar lo que no se ve** | Con un panel abierto, el mundo se sigue dibujando a máxima calidad bajo un desenfoque, que además es costoso. Congelarlo o bajar la frecuencia. | S |
| 1.8 | **Borrar lo que no se usa** | `rover.glb` (3,7 MB), `DogModel.jsx`, `Lighthouse.glb`, `TownCenter.glb` y `Grass.glb`. No frenan la carga, pero se publican. | S |

**Listo cuando:** se cumplan los objetivos de la tabla inicial y haya fps medidos en un celular real.

---

## Fase 2 · Animación, cámara y movimiento

| # | Mejora | Detalle | Tamaño |
| --- | --- | --- | --- |
| 2.1 | **Suavizado independiente de los fps** | El giro del avatar, el rebote de monumentos, el pasto y las mascotas usan factores fijos por frame: a 120 Hz se mueven al doble de velocidad que a 60. Cambiar a `MathUtils.damp`. | S |
| 2.2 | **Aceleración y frenado** | El avatar pasa de 0 a velocidad máxima en un frame. Agregar inercia corta y mezclar reposo, caminata y carrera según la velocidad real. | M |
| 2.3 | **Colisiones** | Hoy se atraviesan la fuente, la casa y los árboles. Bastan círculos invisibles con deslizamiento, sin motor de física. | M |
| 2.4 | **Mejor encuadre inicial** | Al entrar, la casa tapa la parte baja de la pantalla y las demás estaciones quedan cortadas o fuera de cuadro. Reubicar el punto de partida para ver fuente, avatar y al menos tres destinos. | M |
| 2.5 | **Viaje real entre secciones** | Elegir una sección mueve solo la cámara: al cerrar, vuelve volando a donde quedó el avatar. Que el avatar viaje también. | M |
| 2.6 | **Un plano propio por estación** | Hoy las cinco usan el mismo ángulo. Definir posición y punto de mira para cada una. | M |
| 2.7 | **Clic o toque para caminar** | Es lo que espera quien no juega videojuegos, y en móvil puede reemplazar al joystick. | M |
| 2.8 | **Entrada escalonada en los paneles** | Título, texto y tarjetas en secuencia corta, con una sola curva de animación en toda la interfaz. | S |

---

## Fase 3 · Un 3D más profesional

| # | Mejora | Detalle | Tamaño |
| --- | --- | --- | --- |
| 3.1 | **Una sola dirección de arte** | Conviven un avatar semirrealista, mascotas con textura fotográfica, árboles low-poly y una torre medieval. Definir una paleta de 8 a 10 colores y un solo tipo de material. **Es lo que más separa "assets sueltos" de "mundo diseñado".** | L |
| 3.2 | **Tone mapping** | El postprocesado lo desactiva y no se vuelve a agregar, por lo que las luces se cortan de golpe. Sumar el efecto `ToneMapping` (AgX o ACES) y recalibrar la luz. | S |
| 3.3 | **Gradación más limpia** | Bajar la viñeta (0,74 oscurece mucho los bordes) y revisar contraste y saturación después de 3.2. | S |
| 3.4 | **Sombras de contacto** | Oclusión ambiental horneada o sombras tipo mancha, para que los objetos no parezcan flotar. | M |
| 3.5 | **Jerarquía visual** | Los caminos oscuros llaman más la atención que los destinos. Aclararlos y reservar el color intenso para lo interactivo. | S |
| 3.6 | **Monumentos que cuenten algo** | Pantallas con capturas reales de tus productos en Proyectos, un taller con módulos en Stack, una torre que crece por etapa en Experiencia. | L |
| 3.7 | **Identidad local** | Paltos, la silueta del cerro La Campana y detalles de Nexo. Nadie más tiene un portafolio ambientado en Quillota. | L |
| 3.8 | **Agua y horizonte** | Transparencia en la orilla, espuma alrededor de rocas y más cielo visible en cámara. | M |
| 3.9 | **Noche completa** | Usar la hora de Chile para elegir la luz inicial, con faroles y ventanas encendidas. | M |

---

## Fase 4 · Navegación e interfaz

El objetivo: que un reclutador encuentre tu trabajo en 10 segundos y que quien quiera jugar pueda hacerlo.

| # | Mejora | Detalle | Tamaño |
| --- | --- | --- | --- |
| 4.1 | **Portada con dos caminos** | Nombre, rol y una frase, con "Ver proyectos" y "Explorar la isla". Hoy se entra sin saber qué hacer. | M |
| 4.2 | **Enlace al portafolio 2D** | Versión rápida para equipos lentos, lectores de pantalla o quien tenga prisa. Hoy no hay ningún enlace entre ambos sitios. | S |
| 4.3 | **Navegación siempre visible** | Las cinco secciones en la barra superior en escritorio y en una barra inferior en móvil, con teclas 1 a 5. | M |
| 4.4 | **Panel lateral en vez de ventana central** | La ventana actual tapa y desenfoca el monumento. Un panel lateral deja ver el 3D mientras se lee. | M |
| 4.5 | **Pasar de una sección a otra** | Botones anterior y siguiente dentro del panel, sin volver al mundo. | S |
| 4.6 | **Fichas de proyecto** | Destacar 3 y agrupar el resto por Productos, Clientes y Otros. Cada ficha con capturas, problema, solución y rol; esos textos ya existen en tu portafolio 2D. | L |
| 4.7 | **Botón Atrás del navegador** | Hoy no cierra el panel. Usar `pushState` y dar un enlace propio a cada proyecto (`#proyectos/nexo-factura`). | S |
| 4.8 | **Etiquetas de tamaño estable** | La estación más cercana muestra un cartel enorme y las lejanas quedan bajo la barra. Limitar el tamaño y atenuar por distancia. | S |
| 4.9 | **Ayuda contextual** | La barra de controles es larga y nunca desaparece. Ocultarla tras el primer movimiento y dejar un botón "?". | S |
| 4.10 | **Logos legibles** | Los logos celestes casi no se ven a 26 px sobre blanco. Darles más tamaño o un fondo de marca. | S |
| 4.11 | **Accesibilidad** | Llevar el foco al panel al abrir, mantenerlo dentro y devolverlo al cerrar. Los controles tapados siguen recibiendo el Tab. | S |
| 4.12 | **Buscadores y redes** | Faltan imagen y textos para compartir (Open Graph), URL canónica y contenido legible sin JavaScript. | S |
| 4.13 | **Versión en inglés** | Útil si buscas trabajo remoto fuera de Chile. | M |

---

## Fase 5 · Contenido

### Ya actualizado

- **Sobre mí:** Laudus como trabajo actual.
- **Proyectos:** nuevos Nexo Factura y Navaxa. "Minimarket POS" pasa a ser Nexo POS, con su descripción actual.
- **Stack:** Java, Spring Boot, Claude API y SII · DTE.
- **Experiencia:** se agrega Laudus, se amplía Nexo Software y se precisa CFT PUCV (2017 — 2019).

### Datos que solo tú puedes confirmar

| Dato | Lo que dicen tus fuentes |
| --- | --- |
| Inicio en Laudus | Solo aparece en tu perfil de GitHub, sin fecha. Quedó como "Actualidad". |
| Hospital Quillota–Petorca | El CV dice 2021 — Presente; los portafolios, 2025 — Presente. Tu perfil ya no lo menciona como actual. **No lo modifiqué.** |
| Inicio de Nexo Software | El CV dice 2023; los portafolios, 2026. **No lo modifiqué.** |
| Backend de Nexo Fitness | La landing de Nexo dice FastAPI; ambos portafolios, Node.js. **No lo modifiqué.** |
| Sitio de Navaxa | El código usa `navaxa.cl`, pero no pude comprobar si está publicado. La tarjeta enlaza al repositorio. |

### Pendiente

| # | Mejora | Tamaño |
| --- | --- | --- |
| 5.1 | **Actualizar el CV:** no incluye Laudus ni Nexo Factura, y usa un correo distinto al del sitio. | S |
| 5.2 | **Una sola fuente de contenido** para el 2D y el 3D. Hoy el contenido vive dentro del JSX y los sitios ya se contradicen: el 2D tampoco tiene Laudus, Nexo Factura ni Navaxa. | M |
| 5.3 | **Capturas y resultados** de los tres proyectos principales: usuarios, documentos emitidos o tiempo ahorrado. | M |

---

## Orden recomendado

1. **Fase 0 completa**, partiendo por 0.1.
2. **1.1 a 1.4:** quitan la mayor parte del peso.
3. **2.1, 2.2 y 2.4, más 3.2:** el cambio más notorio en fluidez y aspecto.
4. **4.1 a 4.5 y 4.7:** navegación.
5. **4.6 y 5.3:** fichas de proyecto, lo que más pesa para que te contacten.
6. **3.1, 3.6 y 3.7:** rediseño artístico, ya sobre una base liviana.

**Lo que dejaría fuera por ahora:** motor de física, minijuegos, más mascotas o más efectos. Suman peso y no ayudan a que alguien entienda tu trabajo.
