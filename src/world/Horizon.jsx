import React, { useMemo } from 'react'
import * as THREE from 'three'
import { MATTE } from './palette'

// La cordillera de la Costa vista desde el valle: a la derecha, el cono rocoso del
// cerro La Campana; a la izquierda, el lomo ancho de El Roble. Queda tras el mar,
// fundida por la niebla. [x, alto]
const RIDGE = [
  [-84, 0], [-70, 4], [-60, 6.5], [-50, 5.5], [-41, 9], [-33, 12], [-26, 13.4], [-18, 13], [-11, 10.5],
  [-4, 8.6], [3, 10], [9, 12.6], [13, 16.4], [16, 19.2], [18.5, 21.4], [20.5, 22], [22.5, 20.2], [26, 18.8],
  [30, 15], [36, 11.6], [43, 9.4], [51, 7.6], [60, 5], [70, 2.6], [84, 0],
]
const Z_RIDGE = -112
const Z_FOOT = -86
const ROWS = [0, 0.18, 0.36, 0.55, 0.74, 0.9, 1] // del pie a la cumbre
const HEIGHT = 0.72
const GREEN = new THREE.Color('#7f9a68')
const ROCK = new THREE.Color('#a3988b')

const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function build() {
  // Un punto intermedio entre cada par da quebradas y espolones.
  const line = RIDGE.flatMap(([x, h], i) => {
    const next = RIDGE[i + 1]
    return next ? [[x, h], [(x + next[0]) / 2, (h + next[1]) / 2 - 0.5]] : [[x, h]]
  })
  const position = []
  const color = []
  const index = []
  const c = new THREE.Color()
  // Quebradas: ruido de baja frecuencia que se corre con la altura, así bajan en
  // diagonal en vez de verse como pliegues verticales.
  const gully = (x, f) =>
    Math.sin(x * 0.34 + f * 3.1) * 0.55 + Math.sin(x * 0.81 - f * 4.7 + 1.3) * 0.3 + Math.sin(x * 0.17 + f * 1.9) * 0.4
  ROWS.forEach((f, r) => {
    line.forEach(([x, h], i) => {
      const edge = r === 0 || r === ROWS.length - 1
      const bump = edge ? 0 : (gully(x, f) * 0.11 + (hash(i, r) - 0.5) * 0.1) * Math.sin(f * Math.PI)
      const y = r === 0 ? -2 : h * HEIGHT * THREE.MathUtils.clamp(f + bump, 0, 1)
      position.push(
        x + (edge ? 0 : (hash(r, i) - 0.5) * 2.2),
        y,
        Z_FOOT + (Z_RIDGE - Z_FOOT) * Math.pow(f, 0.8) + (edge ? 0 : gully(x, f) * 3.5)
      )
      // Roca en lo alto de La Campana; matorral en el resto.
      const rocky = THREE.MathUtils.smoothstep(y, 8, 13) * (x > 6 && x < 34 ? 1 : 0.35)
      c.copy(GREEN).lerp(ROCK, rocky).multiplyScalar(0.92 + hash(i, r + 9) * 0.16)
      color.push(c.r, c.g, c.b)
    })
  })
  const n = line.length
  for (let r = 0; r < ROWS.length - 1; r++) {
    for (let i = 0; i < n - 1; i++) {
      const a = r * n + i
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function Horizon() {
  const geometry = useMemo(build, [])
  return <mesh geometry={geometry} material={MATTE} position={[14, 0, 0]} />
}
