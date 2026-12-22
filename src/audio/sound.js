// Audio procedural con Web Audio (sin archivos): viento ambiental + cantos de
// pájaro ocasionales, y SFX para proximidad/apertura de estaciones. El contexto
// se crea tras el primer gesto del usuario (política de autoplay del navegador).

let ctx = null
let master = null
let started = false
let muted = false
let birdTimer = null
// Nodos del viento que modulamos en vivo con el viento global del mundo.
let windGain = null
let windFilter = null
// Buffer de ruido reutilizado para pasos/aterrizaje.
let stepBuf = null

const VOL = 0.35

function init() {
  if (ctx) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : VOL
  master.connect(ctx.destination)
}

// Ruido marrón en bucle para el viento.
function noiseBuffer() {
  const len = ctx.sampleRate * 2
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = last * 3.2
  }
  return buf
}

function startWind() {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer()
  src.loop = true
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 480
  const g = ctx.createGain()
  g.gain.value = 0.1
  // LFO que respira el volumen del viento.
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.07
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 0.05
  lfo.connect(lfoGain)
  lfoGain.connect(g.gain)
  src.connect(lp)
  lp.connect(g)
  g.connect(master)
  src.start()
  lfo.start()
  // Guardamos para modular el viento con la racha global (setWindLevel).
  windGain = g
  windFilter = lp
}

// Olas de la orilla: ruido en banda, muy lento y sutil, con su propia respiración
// (rompiente). Ahora que la isla tiene mar y playa, da fondo costero.
function startWaves() {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer()
  src.loop = true
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 560
  bp.Q.value = 0.55
  const g = ctx.createGain()
  g.gain.value = 0.045
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.12 // rompiente lenta
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 0.035
  lfo.connect(lfoGain)
  lfoGain.connect(g.gain)
  src.connect(bp)
  bp.connect(g)
  g.connect(master)
  src.start()
  lfo.start()
}

// El viento de audio sigue la fuerza del viento GLOBAL (mismo vector que pasto,
// agua, hojas…): sube de volumen y abre el filtro con la racha. Coherencia.
export function setWindLevel(strength) {
  if (!ctx || !windGain) return
  const s = Math.min(Math.max(strength, 0), 1)
  windGain.gain.setTargetAtTime(0.06 + s * 0.12, ctx.currentTime, 0.4)
  if (windFilter) windFilter.frequency.setTargetAtTime(340 + s * 520, ctx.currentTime, 0.5)
}

// Paso: golpe corto y terroso (un tramo de ruido filtrado con caída rápida).
// Variado por pitch/posición para que no suene mecánico.
export function footstep(sprint = false) {
  if (!ctx || muted) return
  if (!stepBuf) stepBuf = noiseBuffer()
  const t = ctx.currentTime
  const src = ctx.createBufferSource()
  src.buffer = stepBuf
  src.playbackRate.value = 0.9 + Math.random() * 0.35
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = sprint ? 920 : 640
  const g = ctx.createGain()
  const vol = sprint ? 0.085 : 0.055
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13)
  src.connect(lp)
  lp.connect(g)
  g.connect(master)
  src.start(t, Math.random() * 1.4, 0.15)
}

// Salto: un breve "whoosh" ascendente.
export function jumpSfx() {
  if (!ctx || muted) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  o.type = 'sine'
  const g = ctx.createGain()
  o.frequency.setValueAtTime(300, t)
  o.frequency.exponentialRampToValueAtTime(660, t + 0.18)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.05, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + 0.24)
}

// Aterrizaje: golpe sordo (ruido grave de caída corta).
export function landSfx() {
  if (!ctx || muted) return
  if (!stepBuf) stepBuf = noiseBuffer()
  const t = ctx.currentTime
  const src = ctx.createBufferSource()
  src.buffer = stepBuf
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 360
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.12, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
  src.connect(lp)
  lp.connect(g)
  g.connect(master)
  src.start(t, Math.random() * 1.0, 0.22)
}

function chirp() {
  if (!ctx) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  o.type = 'sine'
  const g = ctx.createGain()
  const base = 1800 + Math.random() * 1600
  o.frequency.setValueAtTime(base, t)
  o.frequency.exponentialRampToValueAtTime(base * 1.4, t + 0.07)
  o.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.15)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.05, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + 0.2)
}

function scheduleBirds() {
  const loop = () => {
    if (!started) return
    const n = 1 + Math.floor(Math.random() * 2)
    for (let i = 0; i < n; i++) setTimeout(chirp, i * 130)
    birdTimer = setTimeout(loop, 3500 + Math.random() * 7000)
  }
  birdTimer = setTimeout(loop, 2500)
}

export function startAudio() {
  init()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume()
  if (started) return
  started = true
  startWind()
  startWaves()
  scheduleBirds()
}

// Blip suave al acercarse a una estación.
export function blip() {
  if (!ctx || muted) return
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  o.type = 'triangle'
  const g = ctx.createGain()
  o.frequency.setValueAtTime(620, t)
  o.frequency.exponentialRampToValueAtTime(960, t + 0.08)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.1, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + 0.2)
}

// Acorde agradable al abrir una sección.
export function chord() {
  if (!ctx || muted) return
  const t = ctx.currentTime
  ;[523.25, 659.25, 783.99].forEach((f, i) => {
    const o = ctx.createOscillator()
    o.type = 'sine'
    const g = ctx.createGain()
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.08, t + 0.03 + i * 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
    o.connect(g)
    g.connect(master)
    o.start(t)
    o.stop(t + 1.0)
  })
}

// Fanfarria de celebración (Konami): arpegio ascendente alegre.
export function fanfare() {
  if (!ctx || muted) return
  const t = ctx.currentTime
  const notes = [523.25, 659.25, 783.99, 1046.5] // C E G C
  notes.forEach((f, i) => {
    const o = ctx.createOscillator()
    o.type = 'triangle'
    const g = ctx.createGain()
    o.frequency.value = f
    const ts = t + i * 0.09
    g.gain.setValueAtTime(0.0001, ts)
    g.gain.linearRampToValueAtTime(0.09, ts + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.5)
    o.connect(g)
    g.connect(master)
    o.start(ts)
    o.stop(ts + 0.55)
  })
}

export function setMuted(m) {
  muted = m
  if (master && ctx) master.gain.linearRampToValueAtTime(m ? 0 : VOL, ctx.currentTime + 0.12)
}
export function isMuted() {
  return muted
}

// ── Sonidos de las cosas de la isla ──────────────────────────────────────────

// Una nota o un glissando corto: de `from` a `to` Hz en `dur` segundos.
function tone({ from, to = from, dur = 0.2, vol = 0.08, type = 'sine', at = 0 }) {
  if (!ctx || muted) return
  const t = ctx.currentTime + at
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]
export const note = (i) => tone({ from: SCALE[i % SCALE.length], dur: 0.5, vol: 0.09, type: 'triangle' })

export function pickSfx(i) {
  note(i)
  tone({ from: SCALE[i % SCALE.length] * 2, dur: 0.35, vol: 0.05, at: 0.07 })
}
export function kickSfx(power = 1) {
  tone({ from: 190, to: 52, dur: 0.14, vol: 0.12 + 0.12 * power })
}
export function bounceSfx(power) {
  tone({ from: 150, to: 80, dur: 0.08, vol: Math.min(0.1 * power, 0.1) })
}
export function splashSfx() {
  tone({ from: 700, to: 160, dur: 0.3, vol: 0.05 })
  footstep(true)
}
export function clickSfx(on) {
  tone({ from: on ? 520 : 380, to: on ? 760 : 260, dur: 0.09, vol: 0.07, type: 'triangle' })
}
export function doorbell() {
  tone({ from: 659.25, dur: 0.7, vol: 0.1 })
  tone({ from: 523.25, dur: 0.9, vol: 0.1, at: 0.32 })
}
export function clackSfx() {
  tone({ from: 240, to: 90, dur: 0.12, vol: 0.14, type: 'triangle' })
}
export function petSfx(kind) {
  if (kind === 'dog') {
    for (const at of [0, 0.19]) tone({ from: 420, to: 210, dur: 0.11, vol: 0.07, type: 'sawtooth', at })
  } else {
    tone({ from: 560, to: 820, dur: 0.16, vol: 0.06, type: 'triangle' })
    tone({ from: 820, to: 470, dur: 0.3, vol: 0.06, type: 'triangle', at: 0.14 })
  }
}
