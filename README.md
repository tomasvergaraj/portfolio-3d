# Portafolio 3D — Tomás Vergara

Landing page interactiva construida con **React Three Fiber**. Un avatar recorre una isla low-poly y cada parada abre una sección del portafolio (Sobre mí, Proyectos, Stack, Experiencia, Contacto).

## Stack

- **Vite + React 18**
- **@react-three/fiber** — Three.js declarativo
- **@react-three/drei** — `Environment` (HDRI), `Float`, `Html`, `useProgress`
- **@react-three/postprocessing** — Bloom + Vignette
- **motion** (ex Framer Motion) — animaciones de la interfaz
- **zustand** — estado compartido entre el mundo 3D y la UI

## Cómo correrlo

```bash
npm install
npm run dev      # servidor de desarrollo (http://localhost:5173)
npm run build    # build de producción en dist/
npm run preview  # previsualiza el build
```

> Lo único externo son las fuentes de Google Fonts. El mapa de entorno (HDRI "park" de Poly Haven, CC0) se sirve desde `public/env/`; si no carga, la escena se ilumina con sus luces propias.

## Despliegue

El proyecto genera estáticos en `dist/`. Sirve para cualquier hosting estático:

- **Cloudflare Pages**: build command `npm run build`, output `dist`.
- **Netlify**: igual.
- **GitHub Pages**: `base: './'` ya está configurado en `vite.config.js`, así que funciona también en un subdirectorio.

## Controles

- **Escritorio**: `W A S D`, flechas o clic en el suelo para moverse; `Shift` para correr; `Espacio` para saltar; `E` / `Enter` para entrar a la parada cercana; `1` a `5` para ir directo a una sección; `Escape` para volver. También se puede hacer clic en un monumento, su etiqueta o la barra superior.
- **Móvil**: toca el suelo para caminar o usa el joystick; las secciones están en la barra inferior.
- El botón `?` muestra los controles, el cambio de idioma y el enlace a la versión 2D.

## Enlaces directos

- `#proyectos`, `#stack`… abren una sección; `#proyectos/nexo-factura` abre la ficha de un proyecto. El botón Atrás del navegador vuelve a la vista anterior.
- `?lang=en` abre el sitio en inglés.
- `?hora=21` muestra la isla a otra hora de Chile.

## Cómo personalizarlo

Casi todo vive en estos lugares:

- **`src/data/`** — el contenido, en español e inglés: `profile.js` (Sobre mí, Stack, Experiencia, Contacto y enlaces), `projects.js` (fichas de proyecto) y `stations.js` (ángulo y color de cada estación). Los textos de botones y menús están en `src/i18n.js`.
- **`src/styles.css`** — los tokens de color y tipografía (`:root`) y los estilos de las tarjetas y paneles.

Otros puntos útiles:

- **`src/world/Scene.jsx`** — luces, niebla, cielo y el `Environment` (el archivo HDRI se define en `src/world/Essentials.jsx`).
- **`src/world/Player.jsx`** — velocidad, cámara, el avatar y el perro.
- **`src/world/Effects.jsx`** — bloom, tone mapping y viñeta.
- **`src/world/palette.js`** — los diez colores del mundo.
- **`src/world/daylight.js`** — luz según la hora real en Quillota. Agrega `?hora=21` a la URL para ver otra hora.
- **`src/world/Monuments.jsx`** — escritorio, grúa y torre: capturas, módulos y etapas.

### Cambiar el avatar por un modelo 3D real

La infraestructura ya está lista en `src/world/AvatarModel.jsx` (soporta `.glb`/`.gltf` y `.fbx`, con fallback automático a las primitivas mientras carga o si falla). Para activarlo:

1. Coloca un modelo válido en `public/` (ej. `public/character.glb`).
2. En `src/world/AvatarModel.jsx`, pon su ruta en `AVATAR_MODEL_URL` (ej. `'/character.glb'`). Ajusta `SCALE` tras ver el render.
3. Para animarlo al caminar/correr, usa `useAnimations` de drei con un clip (Mixamo: descarga "with skin" la animación Walking/Running).

> **Formato:** prefiere **glTF/GLB** (ligero). Si usas **FBX**, debe ser **7.x** — el `FBXLoader` de three **no** soporta FBX 6100. Desde Mixamo, descarga como "FBX Binary" (es 7.x) o convierte a `.glb`.

### Modelos livianos y originales

`public/` solo tiene lo que el sitio usa. Las versiones completas (malla sin reducir, texturas PNG, FBX) están en `modelos-originales/`, que no se publica. Para regenerar una versión liviana:

```bash
npm i --no-save sharp
```

```bash
node scripts/simplify-skinned.mjs modelos-originales/avatar.glb public/avatar-v2.glb 16000
```

Si reemplazas un archivo de `public/`, cámbiale el nombre (`-v2`, `-v3`…): el navegador guarda en caché por URL.

### Monumentos en Blender

La casa, la fuente, el escritorio, el taller, la torre y el kiosco salen de `scripts/blender/monumentos.py`, que los modela y les hornea la sombra de contacto. No hace falta abrir Blender: se instala como módulo de Python.

```bash
python3 -m venv .venv-blender
```

```bash
.venv-blender/bin/pip install bpy
```

```bash
PYTHON=.venv-blender/bin/python node scripts/monumentos.mjs
```

Los rótulos, las pantallas y las ventanas los pone el sitio: si cambias medidas, ajusta también `src/world/Monuments.jsx`.

## Buscadores y redes

`scripts/static-html.mjs` arma, al compilar, el título, la descripción, los datos para compartir y una copia de todo el contenido en HTML para quien no ejecuta JavaScript. Sale de `src/data/`, así que no hay que mantenerlo aparte. También genera `robots.txt` y `sitemap.xml`. Si agregas un dominio propio en Vercel, la siguiente publicación lo usa sola; aparte, cambia `SITE_URL` en `src/data/profile.js` y regenera el CV, que lleva la dirección impresa.

La imagen para compartir es `public/og-isla.jpg` (1200×630). Con el sitio corriendo se rehace así:

```bash
node scripts/og.mjs
```

## Estadísticas

`src/analytics.js` usa Vercel Web Analytics, sin cookies ni datos personales. Se activa una vez en Vercel: proyecto → **Analytics** → **Enable**, y luego hay que volver a publicar. Cada sección, proyecto y acción aparece como una ruta: `/proyectos/nexo-factura`, `/explorar`, `/accion/cv`, `/accion/formulario`…

### Agregar un proyecto

Suma una entrada en `src/data/projects.js`, con su texto en `es` y `en`. Si tiene captura, va en `public/proyectos/` a 1280×800 en WebP. En `status` van solo hechos que puedas respaldar.

### Portafolio 2D

El sitio publica sus datos en `/contenido.json`. El [portafolio 2D](https://github.com/tomasvergaraj/portfolio) los toma de ahí: edita `src/data/`, publica este sitio y ejecuta `npm run sync` en el repositorio del 2D.

### CV

El PDF se genera desde `scripts/cv.mjs`. Edita ese archivo y ejecuta:

```bash
node scripts/cv.mjs
```

## Estructura

```
src/
├── main.jsx            punto de entrada
├── App.jsx             Canvas + capas de UI
├── store.js            estado (zustand)
├── styles.css          tokens y estilos
├── i18n.js             textos de la interfaz (español e inglés)
├── useDeepLinks.js     sección abierta ↔ dirección e historial
├── data/               contenido: perfil, proyectos y estaciones
├── controls/           teclado + input compartido
├── world/              isla, agua, vegetación, player, estaciones, efectos
└── ui/                 portada, HUD, navegación, panel y secciones
```
