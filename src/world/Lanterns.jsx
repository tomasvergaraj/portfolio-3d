import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STATIONS } from '../data/stations'
import { setObstacles } from './obstacles'
import { worldState } from './worldState'
import { sampleHeight } from './terrain'
import { revealFactor } from './reveal'

// Faroles que flanquean la plaza y ENCIENDEN con el atardecer (leen worldState.dusk,
// que escribe DayNight). Cohesionan con el ciclo día/noche, las luciérnagas y la
// hora dorada. El brillo es emisivo (lo recoge el bloom) + un charco de luz cálida
// aditivo en el suelo; NO usan point-lights reales (perf), con un parpadeo sutil de
// vela. Idea del folio de Bruno Simon (Lanterns/PoleLights). Los postes son
// escenografía siempre visible; sólo la luz sube con `dusk`.
// Uno junto a cada camino, del lado que se aleja del frente (0°), para no quedar
// entre la cámara y el avatar.
const ANGLES = STATIONS.map((s) => s.angle + (s.angle <= 180 ? 17 : -17))
const R = 7.5
const HEAD_Y = 1.7
const WARM = '#ffcf87'
const DARK = '#2f2a26'

// Las tres piezas oscuras del farol, unidas y compartidas por los cinco.
const POST_GEO = mergeGeometries([
  new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8).translate(0, 0.75, 0),
  new THREE.BoxGeometry(0.16, 0.08, 0.16).translate(0, 1.52, 0),
  new THREE.ConeGeometry(0.18, 0.13, 4).rotateY(Math.PI / 4).translate(0, HEAD_Y + 0.2, 0),
])
const POST_MAT = new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.9, flatShading: true })

export function Lanterns() {
  const heads = useRef([])
  const glows = useRef([])
  const groups = useRef([])

  const posts = useMemo(
    () =>
      ANGLES.map((a) => {
        const rad = (a * Math.PI) / 180
        const x = Math.sin(rad) * R
        const z = Math.cos(rad) * R
        return { x, y: sampleHeight(x, z), z, phase: a }
      }),
    []
  )

  useLayoutEffect(() => {
    setObstacles('lanterns', posts.map((p) => ({ x: p.x, z: p.z, r: 0.15 })))
  }, [posts])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const dusk = worldState.dusk
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i]
      const flick = 0.9 + 0.1 * Math.sin(t * 7 + p.phase)
      const hm = heads.current[i]
      if (hm) hm.emissiveIntensity = (0.12 + dusk * 2.6) * flick
      const gm = glows.current[i]
      if (gm) {
        gm.material.opacity = dusk * 0.3 * flick
        gm.visible = dusk > 0.01 // de día no se dibuja
      }
      // Reveal de entrada (brota con el resto de los props).
      const g = groups.current[i]
      if (g) g.scale.setScalar(revealFactor(t, Math.hypot(p.x, p.z)))
    }
  })

  return (
    <group>
      {posts.map((p, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)} position={[p.x, p.y, p.z]}>
          {/* Poste + soporte + tapa (una sola malla) */}
          <mesh castShadow geometry={POST_GEO} material={POST_MAT} />
          {/* Cabeza luminosa (emisiva → bloom al atardecer) */}
          <mesh position={[0, HEAD_Y, 0]}>
            <boxGeometry args={[0.22, 0.3, 0.22]} />
            <meshStandardMaterial
              ref={(el) => (heads.current[i] = el)}
              color={WARM}
              emissive={WARM}
              emissiveIntensity={0.12}
              toneMapped={false}
              roughness={0.5}
            />
          </mesh>
          {/* Charco de luz cálida (faux, aditivo): sube con el atardecer */}
          <mesh ref={(el) => (glows.current[i] = el)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <circleGeometry args={[2.4, 28]} />
            <meshBasicMaterial
              color={WARM}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
