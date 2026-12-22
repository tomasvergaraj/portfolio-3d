import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STATIONS } from '../data/stations'
import { setObstacles } from './obstacles'
import { worldState } from './worldState'
import { playerMotion } from './playerState'
import { P } from './palette'
import { sampleHeight } from './terrain'
import { revealFactor } from './reveal'
import { ease } from './damp'
import { addThing, lookAt } from './interact'
import { lampLights } from './groundMask'
import { useStore } from '../store'
import { clickSfx } from '../audio/sound'

// Faroles que flanquean la plaza y ENCIENDEN con el atardecer (leen worldState.dusk,
// que escribe DayNight). Cohesionan con el ciclo día/noche, las luciérnagas y la
// hora dorada. El brillo es emisivo (lo recoge el bloom) + luz cálida en el
// suelo (ver groundMask); NO usan point-lights reales (perf), con un parpadeo sutil de
// vela. Idea del folio de Bruno Simon (Lanterns/PoleLights). Los postes son
// escenografía siempre visible; sólo la luz sube con `dusk`. Cada uno se puede encender
// o apagar de cerca, y vuelve al horario automático cuando éste lo alcanza.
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
    setObstacles('lanterns', posts.map((p) => ({ x: p.x, z: p.z, r: 0.15 })))
  }, [posts])

  // Por farol: `level` (0 a 1, suavizado) y `manual` (null = según la hora).
  const lamps = useRef(SPOTS.map(() => ({ level: 0, manual: null }))).current
  const isOn = (i) => lamps[i].manual ?? worldState.dusk > 0.5
  const toggle = (i) => {
    lamps[i].manual = !isOn(i)
    clickSfx(lamps[i].manual)
    useStore.getState().mark('faroles', i)
  }
  useEffect(() => {
    const off = posts.map((p, i) =>
      addThing(`lamp:${i}`, { pos: p, r: 1.7, act: () => toggle(i), state: () => (isOn(i) ? 'on' : 'off') })
    )
    return () => off.forEach((f) => f())
  }, [posts])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const dusk = worldState.dusk
    const k = ease(7, Math.min(dt, 0.05))
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i]
      const flick = 0.9 + 0.1 * Math.sin(t * 7 + p.phase)
      const l = lamps[i]
      if (l.manual === dusk > 0.5) l.manual = null
      l.level += ((l.manual === null ? dusk : +l.manual) - l.level) * k
      lampLights[i].set(p.x, p.z, l.level)
      const hm = heads.current[i]
      if (hm) hm.emissiveIntensity = (0.12 + l.level * 2.6) * flick
      // Reveal de entrada (brota con el resto de los props).
      const g = groups.current[i]
      if (g) g.scale.setScalar(revealFactor(t, Math.hypot(p.x, p.z)))
    }
  })

  return (
    <group>
      {posts.map((p, i) => (
        <group key={i} ref={(el) => (groups.current[i] = el)} position={[p.x, p.y, p.z]}>
          {/* Zona de clic, más ancha que el poste (no se dibuja) */}
          <mesh
            visible={false}
            position={[0, 1, 0]}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = 'auto')}
            onClick={(e) => {
              const { ready, entered, active } = useStore.getState()
              if (!ready || !entered || active || e.delta > 8) return
              e.stopPropagation()
              if (!playerMotion.moving) lookAt(p)
              toggle(i)
            }}
          >
            <boxGeometry args={[0.7, 2.2, 0.7]} />
          </mesh>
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
