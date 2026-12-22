import { STATIONS, stationPosition } from '../data/stations'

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

const groups = new Map()
let all = []
let version = 0

// Registra (o reemplaza) un grupo de obstáculos [{ x, z, r }]. Para el suelo, además:
// `canopy` (radio de la sombra difusa de una copa) y `glow` (radio de luz de un farol).
export function setObstacles(key, list) {
  groups.set(key, list)
  all = [...groups.values()].flat()
  version++
}

setObstacles('base', [
  { x: 0, z: 0, r: 2.6 }, // fuente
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
// obstáculo que corta la línea recta.
export function steer(pos, tx, tz, radius, out) {
  let dx = tx - pos.x
  let dz = tz - pos.z
  const dist = Math.hypot(dx, dz) || 1
  dx /= dist
  dz /= dist
  let hit = null
  let hitAlong = Infinity
  let hitSide = 0
  for (const o of all) {
    const ox = o.x - pos.x
    const oz = o.z - pos.z
    const along = ox * dx + oz * dz
    if (along <= 0 || along >= dist || along >= hitAlong) continue
    const side = ox * dz - oz * dx // desvío del centro respecto a la recta
    if (Math.abs(side) >= o.r + radius) continue
    hit = o
    hitAlong = along
    hitSide = side
  }
  if (hit) {
    // Apunta justo afuera del borde, por el lado que menos desvía.
    const s = hitSide > 0 ? -1 : 1
    const clear = hit.r + radius + 0.3
    dx = hit.x + dz * s * clear - pos.x
    dz = hit.z - ((tx - pos.x) / dist) * s * clear - pos.z
    const l = Math.hypot(dx, dz) || 1
    dx /= l
    dz /= l
  }
  out.x = dx
  out.z = dz
  return out
}
