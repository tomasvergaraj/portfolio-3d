import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STATIONS } from '../data/stations'
import { setObstacles } from './obstacles'
import { worldState } from './worldState'
import { P } from './palette'
import { sampleHeight } from './terrain'
import { revealFactor } from './reveal'

// Faroles que flanquean la plaza y ENCIENDEN con el atardecer (leen worldState.dusk,
// que escribe DayNight). Cohesionan con el ciclo día/noche, las luciérnagas y la
// hora dorada. El brillo es emisivo (lo recoge el bloom) + luz cálida en el
// suelo pintada por groundMask; NO usan point-lights reales (perf), con un parpadeo sutil de
// vela. Idea del folio de Bruno Simon (Lanterns/PoleLights). Los postes son
// escenografía siempre visible; sólo la luz sube con `dusk`.
// Uno junto a cada camino, del lado que se aleja del frente (0°), para no quedar
// entre la cámara y el avatar.
// El de Proyectos va más afuera: en su lugar taparía el paso entre un árbol y una roca.
const SPOTS = STATIONS.map((s) =>
  s.id === 'proyectos' ? [s.angle + 13, 10.5] : [s.angle + (s.angle <= 180 ? 17 : -17), 7.5]
)
const HEAD_Y = 1.7
const WARM = '#ffcf87'

// Las tres piezas oscuras del farol, unidas y compartidas por los cinco.
const POST_GEO = mergeGeometries([
  new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8).translate(0, 0.75, 0),
  new THREE.BoxGeometry(0.16, 0.08, 0.16).translate(0, 1.52, 0),
  new THREE.ConeGeometry(0.18, 0.13, 4).rotateY(Math.PI / 4).translate(0, HEAD_Y + 0.2, 0),
])
const POST_MAT = new THREE.MeshStandardMaterial({ color: P.ink, roughness: 0.9, flatShading: true })

export function Lanterns() {
  const heads = useRef([])
  const groups = useRef([])

  const posts = useMemo(
    () =>
      SPOTS.map(([a, r]) => {
        const rad = (a * Math.PI) / 180
        const x = Math.sin(rad) * r
        const z = Math.cos(rad) * r
        return { x, y: sampleHeight(x, z), z, phase: a }
      }),
    []
  )

  useLayoutEffect(() => {
    setObstacles('lanterns', posts.map((p) => ({ x: p.x, z: p.z, r: 0.15, glow: 4.2 })))
  }, [posts])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const dusk = worldState.dusk
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i]
      const flick = 0.9 + 0.1 * Math.sin(t * 7 + p.phase)
      const hm = heads.current[i]
      if (hm) hm.emissiveIntensity = (0.12 + dusk * 2.6) * flick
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
        </group>
      ))}
    </group>
  )
}
