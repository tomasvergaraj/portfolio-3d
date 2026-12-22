import * as THREE from 'three'

// Luz del mundo según la altura REAL del sol sobre Quillota en este momento. Al no
// depender del huso horario del visitante, si allá es de noche, en la isla también.
const LAT = (-32.88 * Math.PI) / 180
const LON = -71.25

// El tiempo corre acelerado (1 min de visita = 1 h), así la luz va cambiando.
export const TIME_SCALE = 60

// Altura del sol en grados para un instante (ms). Error típico menor a 1°, de sobra
// para elegir una luz.
export function sunAltitude(ms) {
  const date = new Date(ms)
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = (ms - start) / 86400000
  const g = ((2 * Math.PI) / 365.25) * (day - 81)
  const decl = ((23.44 * Math.PI) / 180) * Math.sin(g)
  const eot = 9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g) // min
  const utcH = (ms % 86400000) / 3600000
  const solarH = utcH + LON / 15 + eot / 60
  const h = ((solarH - 12) * 15 * Math.PI) / 180
  return (
    (Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(h)) * 180) /
    Math.PI
  )
}

// Instante inicial. `?hora=21` (hora de Chile) permite ver el mundo a otra hora.
export function startTime(now = Date.now(), search = window.location.search) {
  const asked = parseFloat(new URLSearchParams(search).get('hora'))
  if (!(asked >= 0 && asked < 24)) return now
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t) => +parts.find((p) => p.type === t).value
  return now + (asked - (get('hour') + get('minute') / 60)) * 3600000
}

// Claves de luz por altura del sol. `key` es la luz principal (sol o luna).
const c = (hex) => new THREE.Color(hex)
const KEYS = [
  { alt: -12, top: c('#0d1738'), horizon: c('#33477a'), key: c('#a9c0ff'), keyI: 1.35, hemi: 1.15, env: 0.03, light: c('#46598c'), dusk: 1, night: 1 },
  { alt: -4, top: c('#2f4180'), horizon: c('#d58f86'), key: c('#ffb59a'), keyI: 1.15, hemi: 0.85, env: 0.05, light: c('#8d82a8'), dusk: 1, night: 0.6 },
  { alt: 4, top: c('#5b88c9'), horizon: c('#f7cfa2'), key: c('#ffc083'), keyI: 2.3, hemi: 1.0, env: 0.08, light: c('#ffe2c4'), dusk: 0.7, night: 0.08 },
  { alt: 18, top: c('#4a90dc'), horizon: c('#d9eaf4'), key: c('#fff0d6'), keyI: 2.7, hemi: 1.25, env: 0.1, light: c('#ffffff'), dusk: 0, night: 0 },
]
const NUMS = ['keyI', 'hemi', 'env', 'dusk', 'night']
const COLORS = ['top', 'horizon', 'key', 'light']

const out = {}
for (const k of COLORS) out[k] = new THREE.Color()

// Mezcla de las dos claves vecinas (el objeto devuelto se reutiliza).
export function lightAt(alt) {
  let i = 0
  while (i < KEYS.length - 2 && alt > KEYS[i + 1].alt) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const t = THREE.MathUtils.smoothstep(alt, a.alt, b.alt)
  for (const k of NUMS) out[k] = a[k] + (b[k] - a[k]) * t
  for (const k of COLORS) out[k].copy(a[k]).lerp(b[k], t)
  return out
}
