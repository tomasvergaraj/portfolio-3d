import * as THREE from 'three'

// Posición en el mundo de cada mascota (deambulante), compartida sin re-renders.
// Cada mascota la escribe cada frame; la cámara la lee para hacer zoom al hacer
// clic en una de ellas.
export const petPos = {
  bruna: new THREE.Vector3(),
  pascual: new THREE.Vector3(),
  chanel: new THREE.Vector3(),
}

// Órdenes a cada mascota; las llena usePet al montarse. `come(x, z)` la hace venir
// corriendo y `fetch(ball)` perseguir la pelota.
export const pets = {}
