import React, { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { STATIONS, stationPosition } from '../data/stations'
import { P } from './palette'
import { groundShaded } from './groundMask'

// Caminos y plaza de adoquines claros: piedras irregulares de caras planas, todas en
// un InstancedMesh. Son más apagados que los faros, para que guíen sin competir.
const PATH_W = 2.3
const ROW = 0.66 // largo de cada hilera
const TOP = 0.785 // cara superior, apenas sobre el pasto

// Adoquín: tronco de pirámide bajo, sin tapa inferior (12 triángulos).
const SLAB = (() => {
  const g = new THREE.CylinderGeometry(0.64, 0.7, 1, 4, 1, true).rotateY(Math.PI / 4)
  const cap = new THREE.CircleGeometry(0.64, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(0, 0.5, 0)
  const a = g.toNonIndexed()
  const b = cap.toNonIndexed()
  const out = new THREE.BufferGeometry()
  out.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3)
  )
  out.computeVertexNormals()
  return out
})()

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function layout() {
  const rnd = rng(4711)
  const out = []
  const put = (x, z, rot, len, wid) =>
    out.push({ x, z, rot: rot + (rnd() - 0.5) * 0.1, len: len * (0.86 + rnd() * 0.08), wid: wid * (0.86 + rnd() * 0.08), y: rnd() * 0.02, tone: rnd() })

  // Plaza: tres anillos alrededor de la fuente.
  for (const [r, n] of [[3.05, 20], [3.72, 26], [4.4, 30]]) {
    const off = rnd()
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * Math.PI * 2
      put(Math.sin(a) * r, Math.cos(a) * r, a, ROW, (2 * Math.PI * r) / n)
    }
  }
  for (const st of STATIONS) {
    const [sx, , sz] = stationPosition(st.angle)
    const len = Math.hypot(sx, sz)
    const dx = sx / len
    const dz = sz / len
    const rot = Math.atan2(dx, dz)
    const rows = Math.floor((len + 1.9 - 4.8) / ROW)
    for (let i = 0; i <= rows; i++) {
      const d = 5.05 + i * ROW
      // Hileras de dos y tres piedras de anchos distintos.
      const cuts = i % 2 ? [0, 0.3 + rnd() * 0.1, 0.64 + rnd() * 0.1, 1] : [0, 0.42 + rnd() * 0.16, 1]
      for (let j = 0; j < cuts.length - 1; j++) {
        const side = ((cuts[j] + cuts[j + 1]) / 2 - 0.5) * PATH_W
        put(dx * d + dz * side, dz * d - dx * side, rot, ROW, (cuts[j + 1] - cuts[j]) * PATH_W)
      }
    }
  }
  return out
}

export function Paving() {
  const ref = useRef()
  const slabs = useMemo(layout, [])
  const material = useMemo(
    () => groundShaded(new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true })),
    []
  )
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    const base = new THREE.Color(P.path)
    const dark = new THREE.Color(P.stone)
    const c = new THREE.Color()
    slabs.forEach((s, i) => {
      o.position.set(s.x, TOP - 0.06 + s.y, s.z)
      o.rotation.set(0, s.rot, 0)
      // El adoquín mide ~0.905 de lado (diagonal 1.28) antes de escalar.
      o.scale.set(s.wid / 0.95, 0.12, s.len / 0.95)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
      ref.current.setColorAt(i, c.copy(base).lerp(dark, s.tone * 0.4))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [slabs])
  return <instancedMesh ref={ref} args={[SLAB, material, slabs.length]} receiveShadow />
}
