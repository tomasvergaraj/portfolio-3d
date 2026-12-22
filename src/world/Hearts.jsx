import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// Corazones que suben cuando se acaricia a una mascota. Un solo InstancedMesh, que no
// se dibuja mientras no haya ninguno.
const COUNT = 18
const LIFE = 1.5
const COLORS = ['#e85d7a', '#f08aa0', '#e85d5d']
const list = Array.from({ length: COUNT }, () => ({ age: LIFE, x: 0, y: 0, z: 0, vx: 0, vz: 0, s: 0 }))
let next = 0
let alive = false

export function hearts(x, y, z, n = 6) {
  for (let i = 0; i < n; i++) {
    const h = list[next++ % COUNT]
    const a = Math.random() * Math.PI * 2
    h.age = -i * 0.09 // salen de a uno
    h.x = x + Math.cos(a) * 0.3
    h.y = y
    h.z = z + Math.sin(a) * 0.3
    h.vx = Math.cos(a) * 0.35
    h.vz = Math.sin(a) * 0.35
    h.s = 0.22 + Math.random() * 0.14
  }
  alive = true
}

const _o = new THREE.Object3D()

export function Hearts() {
  const ref = useRef()
  const geometry = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, -0.5)
    s.bezierCurveTo(-0.95, 0.1, -0.5, 0.75, 0, 0.32)
    s.bezierCurveTo(0.5, 0.75, 0.95, 0.1, 0, -0.5)
    return new THREE.ShapeGeometry(s, 6)
  }, [])

  useFrame(({ camera }, dt) => {
    const m = ref.current
    m.visible = alive
    if (!alive) return
    alive = false
    const d = Math.min(dt, 0.05)
    list.forEach((h, i) => {
      if (h.age < LIFE) {
        h.age += d
        alive = true
      }
      const p = h.age / LIFE
      const shown = h.age > 0 && p < 1
      if (shown) {
        h.x += h.vx * d
        h.z += h.vz * d
        h.y += (1.3 - p * 0.8) * d
      }
      _o.position.set(h.x + Math.sin(h.age * 5 + i) * 0.06, h.y, h.z)
      _o.quaternion.copy(camera.quaternion)
      _o.scale.setScalar(shown ? h.s * Math.min(h.age / 0.15, 1) * Math.min((1 - p) / 0.3, 1) : 0)
      _o.updateMatrix()
      m.setMatrixAt(i, _o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={(m) => {
        ref.current = m
        if (m && !m.instanceColor) for (let i = 0; i < COUNT; i++) m.setColorAt(i, new THREE.Color(COLORS[i % 3]))
      }}
      args={[geometry, undefined, COUNT]}
      frustumCulled={false}
      visible={false}
    >
      <meshBasicMaterial side={THREE.DoubleSide} />
    </instancedMesh>
  )
}
