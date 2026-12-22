import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { useFBX } from '@react-three/drei'
import * as THREE from 'three'
import { STATIONS, stationPosition } from '../data/stations'
import { mergedParts } from './mergeStatic'

// Camino de roca: enlosa el modelo walkway-stone.fbx a lo largo de cada camino
// (del centro a cada estación). Mide el modelo al cargarlo para auto-escalarlo
// al ancho del camino y repetirlo por su largo. Todas las losas van en un solo
// InstancedMesh por material.
export const WALK_URL = '/walkway-stone.fbx'
const PATH_W = 2.4 // ancho del camino
const PATH_Y = 0.735 // justo sobre la base del camino

const _o = new THREE.Object3D()

function Tiles({ part, matrices }) {
  const ref = useRef()
  useLayoutEffect(() => {
    matrices.forEach((m, i) => ref.current.setMatrixAt(i, m))
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [matrices])
  return <instancedMesh ref={ref} args={[part.geometry, part.material, matrices.length]} receiveShadow />
}

export function Walkway() {
  const obj = useFBX(WALK_URL)

  const matrices = useMemo(() => {
    // Mide la huella del modelo.
    const probe = obj.clone(true)
    probe.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(probe)
    const size = new THREE.Vector3()
    box.getSize(size)
    const across = Math.min(size.x, size.z) || 1
    const along = Math.max(size.x, size.z) || 1
    const alongIsX = size.x >= size.z
    const scale = PATH_W / across
    const step = along * scale * 0.98 // leve solape para no dejar juntas
    const baseLift = -box.min.y

    const out = []
    for (const st of STATIONS) {
      const [sx, , sz] = stationPosition(st.angle)
      const len = Math.hypot(sx, sz)
      const dx = sx / len
      const dz = sz / len
      const pathAngle = Math.atan2(dx, dz)
      // El eje "largo" del modelo debe correr a lo largo del camino.
      const rotY = pathAngle - (alongIsX ? Math.PI / 2 : 0)
      const total = len + 1.4
      const count = Math.ceil(total / step)
      for (let i = 0; i < count; i++) {
        const d = i * step + step / 2
        _o.position.set(dx * d, PATH_Y + baseLift * scale, dz * d)
        _o.rotation.set(0, rotY, 0)
        _o.scale.setScalar(scale)
        _o.updateMatrix()
        out.push(_o.matrix.clone())
      }
    }
    return out
  }, [obj])

  return (
    <group>
      {mergedParts(obj).map((part, i) => (
        <Tiles key={i} part={part} matrices={matrices} />
      ))}
    </group>
  )
}

useFBX.preload(WALK_URL)
