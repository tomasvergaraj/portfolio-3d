import React, { useMemo, useRef } from 'react'
import { useGLTF, useFBX } from '@react-three/drei'
import { useFrame, useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three-stdlib'
import * as THREE from 'three'
import { sampleWind } from './wind'
import { revealFactor } from './reveal'
import { mergedParts } from './mergeStatic'
import { P, restyle } from './palette'

// ─────────────────────────────────────────────────────────────────────────
// Cargador genérico de props 3D (GLB, FBX u OBJ) con auto-ajuste: como los
// modelos vienen con escalas muy distintas (algunos en cm, otros con scale
// interno en el nodo), medimos su bounding-box real y los escalamos a una altura
// objetivo, apoyando la base en el suelo. Así cualquier modelo "encaja" sin
// tunear a mano.

const GROUND_Y = 0.72
const _box = new THREE.Box3()
const _size = new THREE.Vector3()

const isFbx = (url) => /\.fbx$/i.test(url)
const isObj = (url) => /\.obj$/i.test(url)

// Paleta low-poly para OBJ sin texturas (mapeada por nombre de material). Por
// defecto piedra clara; los nombres conocidos del modelo de fuente se afinan.
const OBJ_PALETTE = {
  '02___default': P.stone, // piedra principal
  '03___default': P.cream, // detalles / molduras
  '_crayfishdiffuse': P.water, // agua
}
const OBJ_STONE = P.stone

function objMaterialFor(name) {
  const key = (name || '').toLowerCase()
  return new THREE.MeshStandardMaterial({
    color: OBJ_PALETTE[key] || OBJ_STONE,
    roughness: 1,
    flatShading: true,
  })
}

// Coloca un modelo ya cargado: une sus piezas (comparte geometría), lo escala a
// `targetH` (× scaleMul) y apoya su base en el suelo. `rot` puede ser un número
// (giro en Y) o [x,y,z]. La rotación extra se aplica a un grupo interno para no
// alterar el cálculo de "base sobre el suelo".
function Placed({ source, position, targetH, scaleMul = 1, rot = 0, groundY = GROUND_Y, sway = 0 }) {
  const model = useMemo(() => {
    const g = new THREE.Group()
    for (const { geometry, material } of mergedParts(source)) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.castShadow = true
      mesh.receiveShadow = true
      g.add(mesh)
    }
    return g
  }, [source])

  const euler = Array.isArray(rot) ? rot : [0, rot || 0, 0]
  const innerRef = useRef()
  const outerRef = useRef()
  const phase = useMemo(() => Math.random() * Math.PI * 2, [])
  // Distancia al centro: ordena la onda de aparición (el centro brota primero).
  const dist = Math.hypot(position[0], position[2])

  const { s, baseLift } = useMemo(() => {
    model.updateMatrixWorld(true) // aplica los transforms internos del nodo
    _box.setFromObject(model)
    _box.getSize(_size)
    const h = _size.y || 1
    const s = (targetH / h) * scaleMul
    return { s, baseLift: -_box.min.y }
  }, [model, targetH, scaleMul])

  // Vaivén de viento opcional (p. ej. árboles): mece el modelo desde su base con
  // el VIENTO global (mismo vector que pasto, hojas, polvo, agua y flores). La
  // copa se inclina hacia donde sopla (lean) y aletea con la racha (flutter); al
  // girar lentamente la dirección del viento, los árboles se reorientan con él.
  useFrame((state) => {
    const t = state.clock.elapsedTime
    // Reveal de entrada: el prop brota escalando desde 0 con un pop, escalonado
    // por su distancia al centro. Tras completarse queda en su escala normal.
    if (outerRef.current) outerRef.current.scale.setScalar(s * revealFactor(t, dist))
    if (!sway || !innerRef.current) return
    const w = sampleWind(t)
    const gust = 0.5 + w.strength
    const lean = sway * (0.7 + w.strength) * 1.2
    const flutterZ = Math.sin(t * 1.1 + phase) * sway * 0.7 * gust
    const flutterX = Math.cos(t * 0.7 + phase) * sway * 0.5 * gust
    innerRef.current.rotation.z = euler[2] + w.dirX * lean + flutterZ
    innerRef.current.rotation.x = euler[0] - w.dirZ * lean + flutterX
  })

  return (
    <group ref={outerRef} position={[position[0], groundY, position[2]]} rotation={[0, euler[1], 0]} scale={s}>
      {/* Inclinación (x/z) alrededor del propio modelo, ya apoyado en el suelo */}
      <group ref={innerRef} rotation={[euler[0], 0, euler[2]]}>
        <primitive object={model} position={[0, baseLift, 0]} />
      </group>
    </group>
  )
}

const _o = new THREE.Object3D()
const _lean = new THREE.Matrix4()
const _e = new THREE.Euler()

// Igual que Placed, pero para muchas copias del mismo modelo (árboles, rocas): un
// solo draw call por material. `items`: [{ position, scale, rot }].
function PlacedMany({ source, items, targetH, sway = 0 }) {
  const meshes = useRef([])
  const settled = useRef(false)
  const { parts, s, lift } = useMemo(() => {
    const parts = mergedParts(source)
    _box.makeEmpty()
    for (const { geometry } of parts) {
      geometry.computeBoundingBox()
      _box.union(geometry.boundingBox)
    }
    return { parts, s: targetH / (_box.max.y - _box.min.y || 1), lift: -_box.min.y }
  }, [source, targetH])
  const phases = useMemo(() => items.map(() => Math.random() * Math.PI * 2), [items])

  useFrame((state) => {
    // Sin viento, las matrices dejan de cambiar al terminar la aparición.
    if (settled.current) return
    const t = state.clock.elapsedTime
    const w = sway ? sampleWind(t) : null
    let done = !sway
    items.forEach((it, i) => {
      const [x, y, z] = it.position
      const k = revealFactor(t, Math.hypot(x, z))
      if (k !== 1) done = false
      _o.position.set(x, y, z)
      _o.rotation.set(0, it.rot || 0, 0)
      _o.scale.setScalar(s * (it.scale ?? 1) * k)
      _o.updateMatrix()
      if (w) {
        const gust = 0.5 + w.strength
        const lean = sway * (0.7 + w.strength) * 1.2
        _e.set(
          -w.dirZ * lean + Math.cos(t * 0.7 + phases[i]) * sway * 0.5 * gust,
          0,
          w.dirX * lean + Math.sin(t * 1.1 + phases[i]) * sway * 0.7 * gust
        )
        _o.matrix.multiply(_lean.makeRotationFromEuler(_e))
      }
      _o.matrix.multiply(_lean.makeTranslation(0, lift, 0))
      for (const m of meshes.current) m?.setMatrixAt(i, _o.matrix)
    })
    for (const m of meshes.current) if (m) m.instanceMatrix.needsUpdate = true
    settled.current = done
  })

  return parts.map(({ geometry, material }, i) => (
    <instancedMesh
      key={i}
      ref={(el) => (meshes.current[i] = el)}
      args={[geometry, material, items.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  ))
}

const place = (source, props) =>
  props.items ? <PlacedMany source={source} {...props} /> : <Placed source={source} {...props} />

function GlbInstance(props) {
  const { scene } = useGLTF(props.url)
  return place(restyle(scene, props.url), props)
}
function FbxInstance(props) {
  const obj = useFBX(props.url)
  return place(restyle(obj, props.url), props)
}
function ObjInstance(props) {
  const raw = useLoader(OBJLoader, props.url)
  // Los OBJ suelen traer la geometría desplazada lejos del origen y sin material
  // utilizable. La recentramos (centro en x/z, base en y=0) y recoloreamos por
  // nombre de material para que encaje en el mundo low-poly.
  const source = useMemo(() => {
    const c = raw.clone(true)
    c.updateMatrixWorld(true)
    _box.setFromObject(c)
    const cx = (_box.min.x + _box.max.x) / 2
    const cz = (_box.min.z + _box.max.z) / 2
    const minY = _box.min.y
    c.traverse((o) => {
      if (!o.isMesh) return
      o.geometry = o.geometry.clone()
      o.geometry.translate(-cx, -minY, -cz)
      o.material = Array.isArray(o.material)
        ? o.material.map((m) => objMaterialFor(m.name))
        : objMaterialFor(o.material?.name)
    })
    return c
  }, [raw])
  return place(source, props)
}

// Instancia un modelo por URL, eligiendo el loader según la extensión. Con `items`
// dibuja muchas copias de una vez. `source` permite pasar un modelo ya construido.
export function Instance({ url, source, ...rest }) {
  if (source) return place(source, rest)
  if (isObj(url)) return <ObjInstance url={url} {...rest} />
  if (isFbx(url)) return <FbxInstance url={url} {...rest} />
  return <GlbInstance url={url} {...rest} />
}

export function preloadModel(url) {
  if (isObj(url)) useLoader.preload(OBJLoader, url)
  else if (isFbx(url)) useFBX.preload(url)
  else useGLTF.preload(url)
}
