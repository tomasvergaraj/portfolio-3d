import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from './palette'
import { kit } from './kit'
import { sampleHeight } from './terrain'
import { playerPos } from './playerState'
import { revealFactor } from './reveal'
import { useStore } from '../store'
import { pickSfx } from '../audio/sound'
import { PALTAS } from '../data/achievements'
import { hint } from './kiosk'

// Paltas escondidas: se juntan al pasar por encima. Van detrás de los monumentos y en
// los rincones que nadie visita; la primera está a la vista, para que se entienda.
const SPOTS = [
  [-1.4, 17], // junto a la roca del frente
  [-9.6, 7.5], // detrás de la casa
  [10.9, 9.2], // detrás del escritorio
  [-15, -7.1], // detrás del taller
  [-1.7, -16.5], // detrás de la torre
  [8.8, -14.6], // bajo el árbol del fondo
  [18.8, 4.4], // playa derecha
  [-16.6, 6.2], // playa izquierda
].slice(0, PALTAS)
const PICK_R = 1.05
const GONE = 0.55 // s que tarda en irse

export function paltaGeometry() {
  // Media palta con su cuesco, de pie y mirando a +z.
  return kit()
    .ball(0.3, P.leafDark, [0, 0, -0.03], [0.86, 1.2, 0.62])
    .ball(0.27, '#c9d96f', [0, 0, 0.05], [0.84, 1.2, 0.55])
    .ball(0.22, '#eef0a8', [0, 0, 0.1], [0.84, 1.2, 0.5])
    .ball(0.1, P.trunk, [0, -0.09, 0.19])
    .build()
}

const _o = new THREE.Object3D()

export function Paltas({ reducedMotion }) {
  const ref = useRef()
  const geometry = useMemo(paltaGeometry, [])
  const material = useMemo(
    // Con un poco de luz propia, para que se encuentren también de noche.
    () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, emissive: '#5d6b22', emissiveIntensity: 0.55 }),
    []
  )
  const items = useMemo(() => {
    const { paltas } = useStore.getState().found // las de visitas anteriores ya no están
    return SPOTS.map(([x, z], i) => ({ x, z, y: sampleHeight(x, z) + 0.62, gone: paltas.includes(i) ? GONE : 0 }))
  }, [])

  useFrame((state, dt) => {
    const m = ref.current
    const t = state.clock.elapsedTime
    const { ready, active, found, mark, notify } = useStore.getState()
    let any = false
    // Aviso del kiosco: suben por sobre los monumentos y crecen, para ver dónde están.
    hint.t += Math.min(dt, 0.05)
    const up = THREE.MathUtils.smoothstep(hint.t, 0, 0.5) * (1 - THREE.MathUtils.smoothstep(hint.t, hint.dur - 0.7, hint.dur)) || 0
    items.forEach((p, i) => {
      if (found.paltas.includes(i)) p.gone += Math.min(dt, 0.05)
      else if (p.gone) p.gone = 0 // se reiniciaron los logros
      else if (ready && !active && Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < PICK_R) {
        pickSfx(found.paltas.length)
        mark('paltas', i)
        // La última la anuncia el logro.
        if (found.paltas.length + 1 < PALTAS) notify(found.paltas.length + 1, 'palta')
      }
      const q = Math.min(p.gone / GONE, 1)
      if (q < 1) any = true
      const bob = reducedMotion ? 0 : Math.sin(t * 2 + i * 1.7) * 0.09
      _o.position.set(p.x, p.y + bob + q * 1.5 + up * 4.2, p.z)
      _o.rotation.set(0, reducedMotion ? 0.4 : t * 1.3 + i + q * 9, 0.18)
      _o.scale.setScalar(revealFactor(t, Math.hypot(p.x, p.z)) * (1 - q * q) * (1 + up * 1.8))
      _o.updateMatrix()
      m.setMatrixAt(i, _o.matrix)
    })
    m.visible = any
    m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={ref} args={[geometry, material, SPOTS.length]} frustumCulled={false} castShadow />
}
