// Estaciones del mundo, en el orden en que se recorren (menú, teclas 1 a 5 y botones
// anterior/siguiente). Aquí va solo lo que necesita la isla; los nombres están en
// src/i18n.js y los textos en profile.js y projects.js.

export const RING_RADIUS = 14

// Ángulos: 0° es hacia la cámara. Ese frente queda libre a propósito, para que al
// entrar se vean el avatar, la fuente y las cinco estaciones; las dos primeras que
// conviene visitar (Sobre mí y Proyectos) son las más cercanas.
export const STATIONS = [
  { id: 'sobre', code: 'sobre-mi', kind: 'house', angle: 324, color: '#e0a86b' },
  { id: 'proyectos', code: 'proyectos', kind: 'totems', angle: 36, color: '#2f6bff' },
  { id: 'stack', code: 'stack', kind: 'shards', angle: 252, color: '#6e9a52' },
  { id: 'experiencia', code: 'experiencia', kind: 'tower', angle: 180, color: '#4a7fb5' },
  { id: 'contacto', code: 'contacto', kind: 'lighthouse', angle: 108, color: '#e85d5d' },
]

// Posición [x, 0, z] de una estación a partir de su ángulo.
export function stationPosition(angleDeg, radius = RING_RADIUS) {
  const a = (angleDeg * Math.PI) / 180
  return [Math.sin(a) * radius, 0, Math.cos(a) * radius]
}
