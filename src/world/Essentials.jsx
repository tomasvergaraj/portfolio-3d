import React, { Suspense, useCallback, useEffect, useRef } from 'react'
import { useEnvironment, useFBX, useGLTF } from '@react-three/drei'
import { useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three-stdlib'
import { useStore } from '../store'
import { ModelBoundary } from './ModelBoundary'
import { AVATAR_MODEL_URL, AVATAR_WALK_URL, AVATAR_RUN_URL, AVATAR_JUMP_URL } from './AvatarModel'
import { STATION_MODEL_URLS } from './StationModel'
import { TREE_URLS, ROCK_URL } from './Scenery'
import { WALK_URL } from './Walkway'
import { GRASS_URL } from './Grass'

// HDRI "park" (Poly Haven, CC0) a 512×256, desde el paquete @pmndrs/assets.
export const ENV_URL = '/env/park.exr'
export const FOUNTAIN_URL = '/Fountain.obj'

// Lo que debe estar cargado ANTES de abrir el loader: lo que se ve al entrar. Las
// mascotas y las flores (los archivos más pesados) no retienen la entrada.
const ESSENTIALS = [
  ENV_URL,
  AVATAR_MODEL_URL,
  AVATAR_WALK_URL,
  AVATAR_RUN_URL,
  AVATAR_JUMP_URL,
  ...STATION_MODEL_URLS,
  FOUNTAIN_URL,
  WALK_URL,
  ...TREE_URLS,
  ROCK_URL,
  GRASS_URL,
].filter(Boolean)

function Done({ onDone }) {
  useEffect(onDone, [onDone])
  return null
}

// Cada sonda usa el MISMO loader y URL que el componente que dibuja el recurso,
// así comparte su caché: no descarga nada dos veces.
function EnvProbe({ url, onDone }) {
  useEnvironment({ files: url })
  return <Done onDone={onDone} />
}
function GltfProbe({ url, onDone }) {
  useGLTF(url)
  return <Done onDone={onDone} />
}
function FbxProbe({ url, onDone }) {
  useFBX(url)
  return <Done onDone={onDone} />
}
function ObjProbe({ url, onDone }) {
  useLoader(OBJLoader, url)
  return <Done onDone={onDone} />
}
const PROBES = { exr: EnvProbe, glb: GltfProbe, fbx: FbxProbe, obj: ObjProbe }

// Publica en el store el avance (0–100) de los recursos esenciales. Uno que falla
// también cuenta como resuelto: tiene su alternativa y no debe bloquear la entrada.
export function Essentials() {
  const resolved = useRef(new Set())
  const mark = useCallback((url) => {
    resolved.current.add(url)
    useStore.getState().setProgress((resolved.current.size / ESSENTIALS.length) * 100)
  }, [])
  return ESSENTIALS.map((url) => <Essential key={url} url={url} mark={mark} />)
}

function Essential({ url, mark }) {
  const onDone = useCallback(() => mark(url), [mark, url])
  const Probe = PROBES[url.split('.').pop().toLowerCase()]
  return (
    <ModelBoundary fallback={<Done onDone={onDone} />}>
      <Suspense fallback={null}>
        <Probe url={url} onDone={onDone} />
      </Suspense>
    </ModelBoundary>
  )
}

// El resto se precarga en su propio módulo; estos dos no tenían quién los pidiera
// antes de montar el Canvas y llegaban últimos.
useEnvironment.preload({ files: ENV_URL })
useLoader.preload(OBJLoader, FOUNTAIN_URL)
