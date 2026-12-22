import React, { useRef, useState, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useStore } from '../store'
import { useT } from '../i18n'
import { StationModel } from './StationModel'
import { MONUMENTS, Reveal, Windows } from './Monuments'
import { ModelBoundary } from './ModelBoundary'
import { StationIcon } from './StationIcon'
import { ease } from './damp'

// Altura del faro de cada estación: justo sobre su monumento.
const BEACON_Y = { sobre: 4.3, proyectos: 5.0, stack: 5.6, experiencia: 6.7, contacto: 4.1 }
// Ventanas de la casa, sobre la fachada del modelo.
const HOUSE_WINDOWS = [
  [0.16, 0.62, 0.43, 0.3, 0.36],
  [-0.28, 1.5, 0.43, 0.28, 0.3],
]
const _beaconPos = new THREE.Vector3()

// Posición en pantalla de la etiqueta. Si la estación está a la vista pero su
// etiqueta queda cortada por un borde, bajo la barra superior o sobre el minimapa, se
// arrima hacia adentro. Las que están de verdad fuera de cuadro no se tocan.
const LABEL_HALF = 66 // px, medio ancho de la etiqueta más larga
const LABEL_TOP = 96 // px, bajo la barra superior
const MAP = { w: 160, h: 224 } // px, esquina que ocupa el minimapa
const _p = new THREE.Vector3()
function labelPosition(el, camera, size) {
  _p.setFromMatrixPosition(el.matrixWorld).project(camera)
  let x = (_p.x * 0.5 + 0.5) * size.width
  let y = (-_p.y * 0.5 + 0.5) * size.height
  if (Math.abs(_p.x) < 1.12 && Math.abs(_p.y) < 1.12) {
    y = Math.max(y, LABEL_TOP)
    const right = size.width - LABEL_HALF - (y < MAP.h ? MAP.w : 8)
    x = THREE.MathUtils.clamp(x, LABEL_HALF + 8, Math.max(right, LABEL_HALF + 8))
  }
  return [x, y]
}

// ---- Respaldo de los modelos descargados (si no cargan) --------------------

function Monument({ kind, color }) {
  switch (kind) {
    case 'house':
      return (
        <group>
          <mesh castShadow position={[0, 0.8, 0]}>
            <boxGeometry args={[2, 1.6, 2]} />
            <meshStandardMaterial color="#f3ece0" roughness={0.9} flatShading />
          </mesh>
          <mesh castShadow position={[0, 2, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.7, 1.2, 4]} />
            <meshStandardMaterial color={color} roughness={0.9} flatShading />
          </mesh>
        </group>
      )
    case 'lighthouse':
    default:
      return (
        <group>
          <mesh castShadow position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.55, 0.9, 2.8, 12]} />
            <meshStandardMaterial color="#f3ece0" roughness={0.9} flatShading />
          </mesh>
          <mesh castShadow position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.7, 0.7, 0.3, 12]} />
            <meshStandardMaterial color={color} roughness={0.8} flatShading />
          </mesh>
        </group>
      )
  }
}

// ---- Marcador completo ---------------------------------------------------

export function StationMarker({ station, position, reducedMotion }) {
  const beaconY = BEACON_Y[station.id]
  const Own = MONUMENTS[station.id]
  const name = useT().sections[station.id]
  const beaconRef = useRef()
  const labelRef = useRef()
  const lightRef = useRef()
  const monRef = useRef()
  const [hovered, setHovered] = useState(false)
  const nearby = useStore((s) => s.nearby === station.id)
  const open = useStore((s) => s.open)
  // Con un panel o cualquier menú abierto ocultamos las etiquetas 2D: si no, se
  // cuelan por encima del overlay (las dibuja <Html> en el DOM, fuera del lienzo).
  const labels = useStore((s) => s.entered && s.ready && s.active === null && s.menusOpen === 0)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const pulse = 0.5 + Math.sin(t * 2 + station.angle) * 0.5
    const focus = hovered || nearby
    // Atenuación por cercanía a cámara: el faro que queda en primer plano no debe
    // reventar de bloom y robar el foco; los lejanos siguen brillando para guiar.
    // nearK ≈ 0.4 pegado a la cámara → 1.0 a media isla de distancia.
    _beaconPos.set(position[0], beaconY, position[2])
    const camDist = state.camera.position.distanceTo(_beaconPos)
    const nearK = 0.4 + 0.6 * THREE.MathUtils.smoothstep(camDist, 12, 27)
    if (labelRef.current) {
      labelRef.current.style.opacity = focus ? 1 : 1 - 0.3 * THREE.MathUtils.smoothstep(camDist, 22, 42)
    }
    if (beaconRef.current) {
      beaconRef.current.material.emissiveIntensity = (1.25 + pulse * 1.25 + (focus ? 1.5 : 0)) * nearK
      const s = 1 + pulse * 0.12 + (focus ? 0.18 : 0)
      beaconRef.current.scale.set(s, s * 1.35, s)
      if (!reducedMotion) beaconRef.current.rotation.y = t * 0.8
    }
    if (lightRef.current) {
      lightRef.current.intensity = (1.7 + pulse * 1.7 + (focus ? 1.9 : 0)) * nearK
    }
    // Monumento: rebote/escala al enfocar (hover o cercanía).
    if (monRef.current) {
      const target = focus ? 1.08 : 1
      const k = ease(10, Math.min(dt, 0.05))
      const ns = monRef.current.scale.x + (target - monRef.current.scale.x) * k
      monRef.current.scale.setScalar(ns)
      const bob = hovered ? (Math.sin(t * 3) * 0.5 + 0.5) * 0.18 : 0
      monRef.current.position.y += (bob - monRef.current.position.y) * k
    }
  })

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        open(station.id)
      }}
      onPointerOver={() => {
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
    >
      {/* Monumento propio (Monuments.jsx) o modelo descargado. Rebota al enfocar. */}
      <group ref={monRef}>
        {Own ? (
          <Own reducedMotion={reducedMotion} />
        ) : (
          <ModelBoundary fallback={<Monument kind={station.kind} color={station.color} />}>
            <Suspense fallback={null}>
              <StationModel id={station.id} />
              {station.id === 'sobre' && (
                <Reveal>
                  <Windows items={HOUSE_WINDOWS} />
                </Reveal>
              )}
            </Suspense>
          </ModelBoundary>
        )}
      </group>

      {/* Faro emisivo (lo recoge el bloom) */}
      <mesh ref={beaconRef} position={[0, beaconY, 0]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color={station.color}
          emissive={station.color}
          emissiveIntensity={2}
          toneMapped={false}
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, beaconY, 0]} color={station.color} distance={9} intensity={2} />

      {/* Etiqueta flotante: mismo tamaño a cualquier distancia, las lejanas más tenues
          (oculta en la portada y mientras hay un panel o menú abierto) */}
      {labels && (
        <Html position={[0, beaconY + 0.95, 0]} center calculatePosition={labelPosition} zIndexRange={[4, 0]}>
          {/* También abre la sección. Sin foco de teclado: para eso está la barra. */}
          <button
            ref={labelRef}
            type="button"
            tabIndex={-1}
            className={`tag${nearby ? ' near' : ''}`}
            style={{ '--pc': station.color }}
            onClick={(e) => {
              e.stopPropagation()
              setHovered(false)
              open(station.id)
            }}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
          >
            <StationIcon id={station.id} size={15} />
            {name}
          </button>
        </Html>
      )}
    </group>
  )
}
