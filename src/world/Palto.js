import * as THREE from 'three'
import { MATTE, P } from './palette'
import { kit } from './kit'

// Palto: copa baja, ancha y oscura, con paltas colgando. Quillota es "la capital de
// la palta", así que son los árboles que más se repiten en la isla.
export function paltoSource() {
  const k = kit()
  k.cyl(0.13, 0.22, 1.25, 6, P.trunk, [0, 0, 0], [0, 0, 0.06])
  k.cyl(0.07, 0.1, 0.8, 5, P.trunk, [0.02, 0.95, 0], [0.2, 0, -0.75])
  k.cyl(0.07, 0.1, 0.8, 5, P.trunk, [-0.06, 0.95, 0], [-0.3, 0, 0.7])
  const light = '#558a45'
  k.ball(1.0, P.leafDark, [0, 2.15, 0], [1.15, 0.85, 1.1])
  k.ball(0.72, light, [0.85, 1.85, 0.25], [1, 0.82, 1], [0.4, 0.8, 0])
  k.ball(0.74, P.leafDark, [-0.85, 1.9, 0.1], [1, 0.8, 1], [0.2, 2, 0.3])
  k.ball(0.66, light, [-0.2, 1.8, 0.85], [1.05, 0.8, 1], [1, 0.3, 0])
  k.ball(0.66, P.leafDark, [0.15, 1.85, -0.85], [1, 0.8, 1], [0.7, 1.4, 0])
  k.ball(0.6, light, [0.1, 2.75, 0.1], [1.1, 0.75, 1.1], [0.1, 0.5, 0.2])
  for (const [x, y, z] of [[0.95, 1.13, 0.55], [0.45, 1.2, 0.95], [-0.45, 1.12, 1.15], [-1.05, 1.18, 0.5], [-0.7, 1.2, -0.45], [0.75, 1.15, -0.55], [0.1, 1.15, -1.1]]) {
    k.box(0.02, 0.2, 0.02, P.trunk, [x, y + 0.1, z])
    k.ball(0.115, '#2f4a2b', [x, y, z], [0.9, 1.35, 0.9])
  }
  return new THREE.Group().add(new THREE.Mesh(k.build(), MATTE))
}
