import { collide } from './obstacles'

// Destino al que el avatar camina solo (clic o toque en el suelo). Lo escribe la
// isla, lo sigue el Player y lo dibuja MoveMarker. `n` cambia con cada destino nuevo.
export const walkTarget = { active: false, x: 0, z: 0, run: false, n: 0 }

export const AVATAR_R = 0.45
export const WALK_LIMIT = 20.5 // radio caminable de la isla
const RUN_FROM = 9 // más lejos que esto, va corriendo

export function walkTo(x, z, from, run = false) {
  const r = Math.hypot(x, z)
  const k = r > WALK_LIMIT ? WALK_LIMIT / r : 1
  walkTarget.x = x * k
  walkTarget.z = z * k
  collide(walkTarget, AVATAR_R + 0.05) // un clic sobre algo sólido lleva a su borde
  walkTarget.run = run || Math.hypot(walkTarget.x - from.x, walkTarget.z - from.z) > RUN_FROM
  walkTarget.active = true
  walkTarget.n++
}

export function cancelWalk() {
  walkTarget.active = false
}
