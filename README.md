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

- **Escritorio**: `W A S D`, flechas o clic en el suelo para moverse; `Shift` para correr; `Espacio` para saltar; `E` / `Enter` para entrar a una parada; `Escape` para volver. También se puede hacer clic en un monumento o usar el botón **Secciones**.
- **Móvil**: toca el suelo para caminar o usa el joystick; el botón **Entrar** está abajo a la derecha.

## Cómo personalizarlo

Casi todo vive en dos lugares:

- **`src/data/stations.jsx`** — las 5 estaciones: nombre, color del faro, tipo de monumento (`kind`), variante de animación (`variant`), ángulo en el anillo y el contenido JSX de cada página. Edita textos, proyectos y enlaces aquí.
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

## Estructura

```
src/
├── main.jsx            punto de entrada
├── App.jsx             Canvas + capas de UI
├── store.js            estado (zustand)
├── styles.css          tokens y estilos
├── data/stations.jsx   contenido de las 5 secciones
├── controls/           teclado + input compartido
├── world/              isla, agua, vegetación, player, estaciones, efectos
└── ui/                 loader, HUD, joystick, menú, panel
```
