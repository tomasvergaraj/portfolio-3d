import * as THREE from 'three'

// Posición del personaje en el mundo, compartida sin re-renders. El Player la
// escribe cada frame; otros sistemas (pasto reactivo, polvo, etc.) la leen.
export const playerPos = new THREE.Vector3(0, 0.5, 6)

// Estado de movimiento del personaje (también compartido sin re-renders).
// `jumping` es true mientras dura el salto; `jumpY` es la altura del salto que el
// avatar reconstruye del root motion del clip y el Player aplica al cuerpo (este
// rig no aplica el root motion solo); `jumpId` se incrementa al iniciar cada salto
// (el avatar lo observa para disparar la animación una vez).
// `speed` es la velocidad horizontal real (u/s), ya con inercia y colisiones: de ella
// salen la mezcla de reposo, caminata y carrera.
// `look` son los segundos que le quedan mirando hacia (lookX, lookZ), lo que está usando.
export const playerMotion = {
  speed: 0,
  moving: false,
  sprint: false,
  jumping: false,
  jumpY: 0,
  jumpId: 0,
  look: 0,
  lookX: 0,
  lookZ: 1,
}
