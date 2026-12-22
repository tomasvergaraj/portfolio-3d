import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { walkTarget } from './autopilot'
import { sampleHeight } from './terrain'
import { ease } from './damp'

// Anillo que marca en el suelo el destino de "clic para caminar". Se inclina con el
// relieve y se apaga al llegar.
const UP = new THREE.Vector3(0, 1, 0)
const _n = new THREE.Vector3()
const E = 0.3

export function MoveMarker({ reducedMotion = false }) {
  const ref = useRef()
  const mat = useRef()
  const st = useRef({ n: 0, age: 0 })

  useFrame((_, dt) => {
    const g = ref.current
    const s = st.current
    const d = Math.min(dt, 0.05)
    if (s.n !== walkTarget.n) {
      s.n = walkTarget.n
      s.age = 0
      const { x, z } = walkTarget
      _n.set(
        sampleHeight(x - E, z) - sampleHeight(x + E, z),
        2 * E,
        sampleHeight(x, z - E) - sampleHeight(x, z + E)
      ).normalize()
      g.position.set(x, sampleHeight(x, z), z).addScaledVector(_n, 0.09)
      g.quaternion.setFromUnitVectors(UP, _n)
      mat.current.opacity = 0.95
    }
    s.age += d
    if (!walkTarget.active) mat.current.opacity += (0 - mat.current.opacity) * ease(9, d)
    g.visible = mat.current.opacity > 0.02
    const pop = 1 + 0.9 * Math.exp(-s.age * 9) // entra cerrándose sobre el punto
    g.scale.setScalar(reducedMotion ? 1 : pop + Math.sin(s.age * 5) * 0.05)
  })

  return (
    <group ref={ref} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.36, 0.5, 40]} />
        <meshBasicMaterial ref={mat} color="#ffffff" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
