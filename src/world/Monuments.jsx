import React, { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ModelBoundary } from './ModelBoundary'
import { MATTE, P } from './palette'
import { kit, signs } from './kit'
import { revealFactor } from './reveal'
import { sampleWind } from './wind'
import { worldState } from './worldState'
import { RING_RADIUS, STATIONS, stationPosition } from '../data/stations'
import { useT } from '../i18n'
import { plays } from './interact'
import { pets } from './petState'
import { bounceSfx, clackSfx, clickSfx, doorbell, jumpSfx, note } from '../audio/sound'

// Monumentos que cuentan algo de su sección. Miran a +z y se apoyan en y = 0. Cada uno
// tiene además una acción (tecla F de cerca): su contador en `plays` cambia al usarla.

// Segundos desde la última vez que se usó, o Infinity si nunca. `onStart` corre al
// partir; mientras dura (`dur`) no se reinicia.
function usePlay(id, dur, onStart) {
  const s = useRef({ n: plays[id], t: Infinity })
  return (dt) => {
    const p = s.current
    p.t += Math.min(dt, 0.05)
    if (p.n !== plays[id]) {
      p.n = plays[id]
      if (p.t > dur) {
        p.t = 0
        onStart?.()
      }
    }
    return p.t
  }
}
const smooth = (x) => THREE.MathUtils.smoothstep(x, 0, 1)

// Ventanas: oscuras de día, encendidas al caer el sol. Un material para todas.
const WINDOW = new THREE.MeshStandardMaterial({
  color: '#4a5a6b',
  emissive: '#ffb45e',
  emissiveIntensity: 0,
  roughness: 0.5,
})
// `lit` (por vértice) enciende ventanas sueltas, sin importar la hora.
WINDOW.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float lit;\nvarying float vLit;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vLit;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.47, 0.11) * vLit * 1.9;')
}
export const updateWindows = () => {
  WINDOW.emissiveIntensity = worldState.dusk * 0.5 + worldState.night * 1.3
}

// items: [x, y, z, ancho, alto, giroY, grupo]. `lit(grupo)` devuelve cuánto se encienden
// las de ese grupo (0 a 1); se consulta en cada frame.
export function Windows({ items, lit }) {
  const geometry = useMemo(() => {
    const g = mergeGeometries(
      items.map(([x, y, z, w, h, r = 0]) => new THREE.PlaneGeometry(w, h).rotateY(r).translate(x, y, z))
    )
    g.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(items.length * 4), 1))
    return g
  }, [items])
  useFrame(() => {
    if (!lit) return
    const a = geometry.attributes.lit
    items.forEach(([, , , , , , group = 0], i) => {
      const v = lit(group)
      if (a.array[i * 4] === v) return
      a.array.fill(v, i * 4, i * 4 + 4)
      a.needsUpdate = true
    })
  })
  return <mesh geometry={geometry} material={WINDOW} />
}

// Aparece creciendo junto con el resto del mundo.
export function Reveal({ children, rotY = 0 }) {
  const ref = useRef()
  useFrame((state) => {
    const k = revealFactor(state.clock.elapsedTime, RING_RADIUS)
    if (ref.current.scale.x !== k) ref.current.scale.setScalar(k)
  })
  return (
    <group ref={ref} position={[0, 0.72, 0]} rotation={[0, rotY, 0]} scale={0}>
      {children}
    </group>
  )
}

// ── Sobre mí: el timbre de la casa ────────────────────────────────────────
// Suena, se encienden las ventanas y vienen corriendo las tres mascotas.
const HOUSE_WINDOWS = [
  [0.16, 0.62, 0.43, 0.3, 0.36],
  [-0.28, 1.5, 0.43, 0.28, 0.3],
]
const HOUSE_LIT = 6 // s encendidas

export function HouseLights() {
  const level = useRef(0)
  const [hx, , hz] = stationPosition(STATIONS.find((s) => s.id === 'sobre').angle)
  const tick = usePlay('sobre', 1.5, () => {
    doorbell()
    // Frente a la puerta, una al lado de la otra.
    ;['bruna', 'chanel', 'pascual'].forEach((id, i) => pets[id]?.come(hx + (i - 1) * 1.3 + 0.3, hz + 2.6))
  })
  useFrame((_, dt) => {
    const t = tick(dt)
    level.current = smooth(t / 0.3) * (1 - smooth((t - HOUSE_LIT) / 1.2)) || 0
  })
  return (
    <Reveal>
      <Windows items={HOUSE_WINDOWS} lit={() => level.current} />
    </Reveal>
  )
}

// ── Contacto: del buzón sale volando una carta ────────────────────────────
const LETTER_T = 2.6
export function Letter() {
  const ref = useRef()
  const geometry = useMemo(
    () =>
      kit()
        .box(0.62, 0.42, 0.03, '#fbf6ec', [0, -0.21, 0])
        .box(0.4, 0.03, 0.035, P.stone, [-0.13, 0.08, 0.002], [0, 0, -0.62])
        .box(0.4, 0.03, 0.035, P.stone, [0.13, 0.08, 0.002], [0, 0, 0.62])
        .ball(0.05, '#e85d5d', [0, -0.03, 0.02])
        .build(),
    []
  )
  const tick = usePlay('contacto', LETTER_T, jumpSfx)
  useFrame((_, dt) => {
    const p = tick(dt) / LETTER_T
    const m = ref.current
    m.visible = p < 1
    if (!m.visible) return
    // Sube en espiral desde la boca del buzón y se pierde de vista.
    const a = p * p * 9
    m.position.set(Math.sin(a) * 1.5 * p, 2.1 + p * 3.4, 0.5 + Math.cos(a) * 1.3 * p)
    m.rotation.set(Math.sin(p * 14) * 0.25, a * 0.6, Math.sin(p * 11) * 0.35)
    m.scale.setScalar(smooth(p / 0.12) * (1 - smooth((p - 0.8) / 0.2)))
  })
  return <mesh ref={ref} geometry={geometry} material={MATTE} castShadow visible={false} />
}

// ── Proyectos: escritorio con capturas reales de los productos ────────────
// pantallas.webp es un mosaico de 2×2. Orden: Nexo Factura, Navaxa, NexoCotiza,
// Nexo Software.
export const SCREENS_URL = '/pantallas.webp'
const SHOTS = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]]
const SHOT_TIME = 5 // s por captura

function Screen({ w, h, start, ...props }) {
  const atlas = useTexture(SCREENS_URL)
  const material = useRef()
  const map = useMemo(() => {
    const t = atlas.clone()
    t.colorSpace = THREE.SRGBColorSpace
    t.repeat.set(0.5, 0.5)
    t.anisotropy = 8
    return t
  }, [atlas])
  // Al usar el escritorio pasa a la captura siguiente, sin esperar su turno.
  const skip = useRef(0)
  const clock0 = useRef(0)
  const tick = usePlay('proyectos', 0.3, () => {
    const t = clock0.current + skip.current
    skip.current += SHOT_TIME - (t % SHOT_TIME) + 0.01
    if (!start) clickSfx(true)
  })
  useFrame(({ clock }, dt) => {
    clock0.current = clock.elapsedTime + start * SHOT_TIME * 1.5
    tick(dt)
    const t = clock0.current + skip.current
    const [x, y] = SHOTS[Math.floor(t / SHOT_TIME) % SHOTS.length]
    map.offset.set(x, y)
    // Apagón breve entre capturas y brillo que baja de noche.
    const edge = Math.min(t % SHOT_TIME, SHOT_TIME - (t % SHOT_TIME))
    material.current.color.setScalar(Math.min(edge / 0.25, 1) * (0.92 - worldState.night * 0.3))
  })
  return (
    <mesh {...props}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial ref={material} map={map} />
    </mesh>
  )
}

const LAPTOP = { at: [-1.12, 1.07, 0.28], turn: 0.4, tilt: -0.28 }

function deskGeometry() {
  const k = kit()
  k.box(3.7, 0.12, 1.6, P.wood, [0, 0.95, 0])
  for (const x of [-1.65, 1.65]) for (const z of [-0.6, 0.6]) k.box(0.14, 0.95, 0.14, P.trunk, [x, 0, z])
  k.box(3.2, 0.1, 0.08, P.trunk, [0, 0.62, -0.6])
  // Monitor
  k.box(0.7, 0.05, 0.45, P.ink, [0.5, 1.07, -0.35])
  k.box(0.16, 0.4, 0.1, P.ink, [0.5, 1.1, -0.42])
  k.box(2.5, 1.62, 0.1, P.ink, [0.5, 1.3, -0.35])
  // Teclado, mouse y taza
  k.box(1.05, 0.05, 0.34, P.cream, [0.4, 1.07, 0.42])
  k.box(0.16, 0.06, 0.24, P.cream, [1.18, 1.07, 0.42])
  k.cyl(0.1, 0.09, 0.2, 8, P.roof, [1.6, 1.07, 0.1])
  // Una palta partida, porque esto es Quillota
  k.ball(0.13, P.leafDark, [-0.42, 1.12, 0.52], [1, 0.6, 1.35])
  k.ball(0.105, '#dfe39a', [-0.42, 1.165, 0.52], [1, 0.4, 1.35])
  k.ball(0.05, P.trunk, [-0.42, 1.2, 0.57])
  // Notebook
  const q = new THREE.Euler(0, LAPTOP.turn, 0)
  const at = (x, y, z) => new THREE.Vector3(x, y, z).applyEuler(q).add(new THREE.Vector3(...LAPTOP.at)).toArray()
  k.box(1.1, 0.05, 0.74, P.stone, at(0, 0, 0), [0, LAPTOP.turn, 0])
  k.box(0.94, 0.02, 0.34, P.ink, at(0, 0.045, -0.08), [0, LAPTOP.turn, 0])
  const lid = new THREE.Quaternion().setFromEuler(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), LAPTOP.tilt))
  k.box(1.1, 0.72, 0.05, P.ink, at(0, 0.04, -0.36), new THREE.Euler().setFromQuaternion(lid).toArray().slice(0, 3))
  // Mástil de la bandera
  k.cyl(0.035, 0.05, 3.7, 6, P.trunk, [-1.62, 0, -0.95])
  return k.build()
}

const FLAG = { w: 1.15, h: 0.75 }
function Flag() {
  const logo = useTexture('/logo-nexo.webp')
  const ref = useRef()
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 250
    const g = c.getContext('2d')
    g.fillStyle = P.cream
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(logo.image, 92, 25, 200, 200)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [logo])
  const base = useRef()
  useFrame(({ clock }) => {
    const p = ref.current.geometry.attributes.position
    base.current ??= p.array.slice()
    const t = clock.elapsedTime
    const s = 0.5 + sampleWind(t).strength
    for (let i = 0; i < p.count; i++) {
      const u = (base.current[i * 3] + FLAG.w / 2) / FLAG.w // 0 en el mástil
      p.setZ(i, Math.sin(u * 5 - t * 5) * 0.1 * u * s)
    }
    p.needsUpdate = true
  })
  return (
    <mesh ref={ref} position={[-1.62 + FLAG.w / 2 + 0.03, 3.28, -0.95]} castShadow>
      <planeGeometry args={[FLAG.w, FLAG.h, 8, 1]} />
      <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.22} side={THREE.DoubleSide} roughness={0.95} flatShading />
    </mesh>
  )
}

function Desk() {
  const geometry = useMemo(deskGeometry, [])
  return (
    <Reveal rotY={-0.5}>
      <mesh geometry={geometry} material={MATTE} castShadow receiveShadow />
      <ModelBoundary fallback={null}>
        <Suspense fallback={null}>
          <Screen w={2.34} h={1.4625} start={0} position={[0.5, 2.11, -0.293]} />
          <group position={LAPTOP.at} rotation={[0, LAPTOP.turn, 0]}>
            <group position={[0, 0.04, -0.36]} rotation={[LAPTOP.tilt, 0, 0]}>
              <Screen w={1.0} h={0.625} start={1} position={[0, 0.37, 0.03]} />
            </group>
          </group>
          <Flag />
        </Suspense>
      </ModelBoundary>
    </Reveal>
  )
}

// ── Stack: taller donde una grúa apila los módulos ────────────────────────
// Textos en src/i18n.js (`blocks`), de abajo hacia arriba; el último va colgando.
const LAYERS = [
  { bg: '#4f7a43', fg: '#ffffff' },
  { bg: P.cream, fg: P.ink },
  { bg: '#7fae52', fg: '#1f2a1a' },
  { bg: '#b9cf8f', fg: '#1f2a1a' },
]
const MOD = { w: 2.1, h: 0.56, d: 1.35 }
const HUNG = { w: 1.5, h: 0.46, d: 1 }
const DECK_H = 0.16
const HOOK_X = 0.25
const ARM_Y = 3.95
const MAST = [-1.3, -0.55]

function workshopParts(text) {
  const k = kit()
  // Tarima de tablones
  for (let i = 0; i < 5; i++) k.box(3.3, DECK_H, 0.46, i % 2 ? P.wood : '#c69a6c', [0, 0, -0.98 + i * 0.49])
  const labels = []
  LAYERS.forEach(({ bg, fg }, i) => {
    const y = DECK_H + i * (MOD.h + 0.05)
    const x = HOOK_X + [0, 0.05, -0.04, 0.03][i]
    k.box(MOD.w, MOD.h, MOD.d, bg, [x, y, 0])
    k.box(MOD.w - 0.16, 0.05, MOD.d - 0.16, P.ink, [x, y + MOD.h, 0]) // junta
    const w = MOD.w * 0.86
    const h = MOD.h * 0.72
    labels.push({ text: text[i], bg, fg, w, h, at: [x, y + MOD.h / 2, MOD.d / 2 + 0.02] })
  })
  // Grúa
  k.box(0.6, 0.3, 0.6, P.stone, [MAST[0], 0, MAST[1]])
  k.box(0.18, ARM_Y, 0.18, P.roof, [MAST[0], 0, MAST[1]])
  // El brazo gira sobre el mástil: sus piezas van respecto a él.
  const arm = kit()
    .box(2.35, 0.16, 0.16, P.roof, [0.85, ARM_Y, 0.25], [0, -0.32, 0])
    .box(0.4, 0.34, 0.36, P.stone, [-0.32, ARM_Y - 0.1, -0.11], [0, -0.32, 0])
    .box(0.3, 0.1, 0.3, P.stone, [0, ARM_Y - 0.06, 0])
    .build()
  // Caja de repuestos
  k.box(0.5, 0.34, 0.5, P.wood, [-1.2, DECK_H, 0.75], [0, 0.3, 0])
  k.box(0.2, 0.2, 0.2, '#b9cf8f', [-1.25, DECK_H + 0.34, 0.72], [0, 0.7, 0])
  const block = kit().box(HUNG.w, HUNG.h, HUNG.d, P.ink, [0, 0, 0]).build()
  return {
    body: k.build(),
    arm,
    labels: signs(labels),
    block,
    blockLabel: signs([
      { text: text[4], bg: P.ink, fg: P.cream, w: 1.34, h: 0.34, at: [0, HUNG.h / 2, HUNG.d / 2 + 0.02] },
    ]),
  }
}

// La grúa da una vuelta con el módulo colgando y lo posa sobre los demás.
const TURN_T = 3.6
const DROP_T = 1.3
const REST_Y = DECK_H + LAYERS.length * (MOD.h + 0.05) + 0.02 // posado
const HANG_Y = 2.86
const CABLE = new THREE.BoxGeometry(0.03, 1, 0.03).translate(0, -0.5, 0)
const CABLE_MAT = new THREE.MeshStandardMaterial({ color: P.ink, roughness: 0.9 })

function Workshop({ reducedMotion }) {
  const { blocks } = useT()
  const { body, arm, labels, block, blockLabel } = useMemo(() => workshopParts(blocks), [blocks])
  const hung = useRef()
  const boom = useRef()
  const cable = useRef()
  const landed = useRef(true)
  const tick = usePlay('stack', TURN_T + DROP_T, () => {
    landed.current = false
    bounceSfx(1)
  })
  useFrame(({ clock }, dt) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    const p = tick(dt)
    const turn = Math.min(p / TURN_T, 1)
    const e = turn * turn * turn * (turn * (turn * 6 - 15) + 10) // parte y frena suave
    boom.current.rotation.y = p === Infinity ? 0 : e * Math.PI * 2
    const spin = Math.sin(turn * Math.PI) // más rápido a mitad de la vuelta
    const drop = Math.sin(THREE.MathUtils.clamp((p - TURN_T) / DROP_T, 0, 1) * Math.PI)
    if (!landed.current && p > TURN_T + DROP_T * 0.42) {
      landed.current = true
      clackSfx()
    }
    const h = hung.current
    const idle = HANG_Y + Math.sin(t * 0.7) * 0.1
    h.position.y = THREE.MathUtils.lerp(idle, REST_Y, Math.min(drop * 1.25, 1))
    // Con la vuelta el módulo se abre hacia afuera.
    h.rotation.set(0, Math.sin(t * 0.5) * 0.12 * (1 - drop), spin * 0.28)
    cable.current.position.set(h.position.x, ARM_Y + 0.04, h.position.z)
    cable.current.scale.y = ARM_Y + 0.04 - h.position.y - HUNG.h
  })
  return (
    <Reveal rotY={0.5}>
      <mesh geometry={body} material={MATTE} castShadow receiveShadow />
      <mesh geometry={labels.geometry} material={labels.material} />
      <group ref={boom} position={[MAST[0], 0, MAST[1]]}>
        <mesh geometry={arm} material={MATTE} castShadow />
        <mesh ref={cable} geometry={CABLE} material={CABLE_MAT} />
        <group ref={hung} position={[HOOK_X - MAST[0], HANG_Y, -MAST[1]]}>
          <mesh geometry={block} material={MATTE} castShadow />
          <mesh geometry={blockLabel.geometry} material={blockLabel.material} />
        </group>
      </group>
    </Reveal>
  )
}

// ── Experiencia: una torre con un piso por etapa, y el siguiente en obra ──
// De abajo hacia arriba, en el mismo orden del panel de Experiencia.
const STAGES = ['CFT PUCV', 'IACC', 'Hospital', 'Nexo Software', 'Laudus']
const FLOOR_H = 0.86

function towerParts() {
  const k = kit()
  const labels = []
  const windows = []
  k.box(2.6, 0.18, 2.6, P.stone, [0, 0, 0])
  k.box(1.1, 0.09, 0.4, P.stone, [0, 0, 1.45])
  let y = 0.18
  STAGES.forEach((text, i) => {
    const w = 2.15 - i * 0.17
    k.box(w, FLOOR_H - 0.1, w, i % 2 ? '#d9cdb9' : P.cream, [0, y, 0])
    k.box(w + 0.16, 0.1, w + 0.16, P.stone, [0, y + FLOOR_H - 0.1, 0]) // cornisa
    const face = w / 2 + 0.02
    const signW = w * 0.86
    labels.push({ text, bg: '#3f6d9c', fg: '#ffffff', w: signW, h: 0.24, at: [0, y + 0.62, face + 0.01] })
    // Ventanas al frente y a los costados; en el primer piso, la puerta al medio.
    const wy = y + 0.27
    for (const x of i === 0 ? [-0.7, 0.7] : [-w * 0.27, w * 0.27]) windows.push([x, wy, face, 0.28, 0.34, 0, i])
    for (const s of [-1, 1])
      for (const z of [-w * 0.25, w * 0.25]) windows.push([s * face, y + 0.38, z, 0.28, 0.4, (s * Math.PI) / 2, i])
    if (i === 0) k.box(0.46, 0.48, 0.08, P.trunk, [0, y, w / 2])
    y += FLOOR_H
  })
  // Lo que viene: andamio y muros a medio levantar
  const t = 0.62
  for (const x of [-t, t]) for (const z of [-t, t]) k.box(0.07, 0.85, 0.07, P.wood, [x, y, z])
  for (const z of [-t, t]) k.box(t * 2 + 0.2, 0.05, 0.06, P.wood, [0, y + 0.55, z])
  for (const x of [-t, t]) k.box(0.06, 0.05, t * 2 + 0.2, P.wood, [x, y + 0.55, 0])
  k.box(0.9, 0.24, 0.14, P.cream, [0.05, y, -0.4])
  k.box(0.14, 0.4, 0.7, P.cream, [-0.4, y, -0.05])
  return { body: k.build(), labels: signs(labels), windows }
}

// Los pisos se encienden de abajo hacia arriba, uno por etapa, cada uno con su nota.
const FLOOR_T = 0.42
const TOWER_LIT = 5 // s encendida

function Tower() {
  const { body, labels, windows } = useMemo(towerParts, [])
  const time = useRef(Infinity)
  const floor = useRef(STAGES.length)
  const tick = usePlay('experiencia', STAGES.length * FLOOR_T, () => (floor.current = 0))
  useFrame((_, dt) => {
    const t = (time.current = tick(dt))
    if (floor.current < STAGES.length && t >= floor.current * FLOOR_T) note(floor.current++)
  })
  const lit = (i) => {
    const t = time.current - i * FLOOR_T
    if (t < 0 || t === Infinity) return 0
    // Entra con un destello y se apaga en el mismo orden.
    return (smooth(t / 0.12) + 0.8 * Math.exp(-t * 4)) * (1 - smooth((t - TOWER_LIT) / 0.6))
  }
  return (
    <Reveal rotY={0.12}>
      <mesh geometry={body} material={MATTE} castShadow receiveShadow />
      <mesh geometry={labels.geometry} material={labels.material} />
      <Windows items={windows} lit={lit} />
    </Reveal>
  )
}

export const MONUMENTS = { proyectos: Desk, stack: Workshop, experiencia: Tower }
