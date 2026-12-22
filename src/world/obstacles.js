import { STATIONS, stationPosition } from '../data/stations'
import { KIOSK } from './kiosk'

// Colisiones sin motor de física: cada cosa sólida es un círculo en el suelo. Quien
// camina se desliza por el borde (collide) y, si va hacia un destino, lo rodea
// (steer). Lo usan el avatar y las mascotas.
//
// Huellas medidas sobre los modelos ya escalados: [x, z, radio] respecto al centro
// de la estación.
const FOOTPRINT = {
  sobre: [[0, -0.9, 1.75]],
  proyectos: [[0, 0, 1.85]],
  stack: [[0, 0, 1.75]],
  experiencia: [[0, 0, 1.4]],
  contacto: [[0, 0.1, 0.4]],
}

// Si entre dos obstáculos queda menos que esto, el avatar no cabe: se rodean juntos.
const MIN_GAP = 1

const groups = new Map()
let all = []
let blocks = new Map() // obstáculo → todos los del bloque que forma con sus vecinos
let version = 0

// Registra (o reemplaza) un grupo de obstáculos [{ x, z, r }]. Para el suelo, además:
// `canopy` (radio de la sombra difusa de una copa). `net` marca el arco, que la pelota
// trata aparte.
export function setObstacles(key, list) {
  groups.set(key, list)
  all = [...groups.values()].flat()
  blocks = new Map()
  for (const start of all) {
    if (blocks.has(start)) continue
    const block = [start]
    blocks.set(start, block)
    for (const a of block) {
      for (const b of all) {
        if (blocks.has(b) || Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r >= MIN_GAP) continue
        blocks.set(b, block)
        block.push(b)
      }
    }
  }
  version++
}

setObstacles('base', [
  { x: 0, z: 0, r: 2.6 }, // fuente
  { x: KIOSK.x, z: KIOSK.z, r: KIOSK.r },
  ...STATIONS.flatMap((s) => {
    const [sx, , sz] = stationPosition(s.angle)
    return (FOOTPRINT[s.id] || [[0, 0, 1.2]]).map(([x, z, r]) => ({ x: sx + x, z: sz + z, r }))
  }),
])

export const obstacles = () => all
export const obstaclesVersion = () => version

// Saca `pos` (con x, z) de cualquier obstáculo, por el camino más corto. Al empujar
// solo hacia afuera, el movimiento restante se convierte en deslizamiento.
export function collide(pos, radius) {
  for (let pass = 0; pass < 2; pass++) {
    for (const o of all) {
      const dx = pos.x - o.x
      const dz = pos.z - o.z
      const min = o.r + radius
      const d2 = dx * dx + dz * dz
      if (d2 >= min * min) continue
      const d = Math.sqrt(d2)
      pos.x = o.x + (d > 1e-4 ? dx / d : 0) * min
      pos.z = o.z + (d > 1e-4 ? dz / d : 1) * min
    }
  }
}

// Dirección (unitaria, en `out`) para ir de `pos` a (tx, tz) rodeando el primer
// obstáculo que corta la línea recta, junto con los que están pegados a él.
export function steer(pos, tx, tz, radius, out) {
  let dx = tx - pos.x
  let dz = tz - pos.z
  const dist = Math.hypot(dx, dz) || 1
  dx /= dist
  dz /= dist
  let hit = null
  let hitAlong = Infinity
  for (const o of all) {
    const ox = o.x - pos.x
    const oz = o.z - pos.z
    const along = ox * dx + oz * dz
    if (along <= 0 || along >= dist || along >= hitAlong) continue
    if (Math.abs(ox * dz - oz * dx) >= o.r + radius) continue
    hit = o
    hitAlong = along
  }
  if (hit) {
    // Hasta dónde llega el bloque a cada lado de la recta; pasa por el que menos desvía.
    let lo = Infinity
    let hi = -Infinity
    let loO = hit
    let hiO = hit
    for (const o of blocks.get(hit)) {
      const ox = o.x - pos.x
      const oz = o.z - pos.z
      const along = ox * dx + oz * dz
      if (along <= 0 || along >= dist) continue
      const side = ox * dz - oz * dx
      const clear = o.r + radius
      if (side - clear < lo) {
        lo = side - clear
        loO = o
      }
      if (side + clear > hi) {
        hi = side + clear
        hiO = o
      }
    }
    const s = hi < -lo ? 1 : -1
    const o = s > 0 ? hiO : loO
    const clear = (o.r + radius + 0.3) * s
    const px = o.x + dz * clear - pos.x
    const pz = o.z - dx * clear - pos.z
    const l = Math.hypot(px, pz) || 1
    dx = px / l
    dz = pz / l
  }
  out.x = dx
  out.z = dz
  return out
}
