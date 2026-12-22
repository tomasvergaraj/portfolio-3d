// Suavizado independiente de los fps: fracción a avanzar hacia el objetivo en un
// cuadro de `dt` segundos. Con un factor fijo por cuadro, a 120 Hz todo se mueve el
// doble de rápido que a 60.
export const ease = (lambda, dt) => 1 - Math.exp(-lambda * dt)

// Interpola ángulos por el camino más corto (evita el salto en ±π).
export function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  else if (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}
