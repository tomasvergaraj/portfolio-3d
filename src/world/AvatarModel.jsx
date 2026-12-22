import React, { useRef, useEffect, useLayoutEffect, useMemo } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { playerMotion } from './playerState'

// ─────────────────────────────────────────────────────────────────────────
// Avatar 3D real (Mixamo). Se sirve como GLB (meshopt) para que el deploy cargue
// rápido. Los FBX originales (~45 MB) se convierten con el pipeline local (los
// FBX deben estar en public/ y el dev server arriba):
//   1) node scripts/extract-fbx-textures.mjs character/character_inactive.fbx
//        → tmp/Image_0.jpg (difuso) y tmp/Image_1.jpg (normal); FBXLoader NO
//          extrae las texturas embebidas, hay que sacarlas a mano.
//   2) node scripts/fbx-to-glb.mjs            → tmp/*.raw.glb (en el navegador)
//   3) node scripts/optimize-avatar.mjs tmp/avatar.raw.glb public/avatar.glb 1024 \
//        flipv --diffuse=tmp/Image_0.jpg --normal=tmp/Image_1.jpg
//      (flipv corrige el convenio de UV FBX↔glTF; sin él la textura sale a manchas)
//   4) optimize-avatar de walk/run con 'anim' (solo huesos + clip).
//   4) node scripts/simplify-skinned.mjs modelos-originales/avatar.glb public/avatar-v2.glb 16000
// avatar-v2.glb trae malla + esqueleto + clip de reposo; avatar_walk/run.glb traen
// SOLO el clip (huesos sin malla), que se reaplica al esqueleto por nombre.
export const AVATAR_MODEL_URL = '/avatar-v2.glb' // malla (16K tris) + esqueleto + clip de reposo
export const AVATAR_WALK_URL = '/avatar_walk.glb' // solo clip de caminar (in place)
export const AVATAR_RUN_URL = '/avatar_run.glb' // solo clip de correr (in place)
export const AVATAR_JUMP_URL = '/avatar_jump.glb' // solo clip de salto (one-shot)

// El GLB conserva la misma jerarquía y unidades del FBX de Mixamo (GLTFExporter
// no rehornea las transformaciones), así que la escala es la misma que usábamos
// con useFBX. Ajustado sobre el render.
const SCALE = 0.0105
// Apoyo en el suelo: este rig tiene el pivote a la altura de la cadera (los pies
// quedan ~0.55 bajo el origen ya escalado) y el grupo del avatar está ~0.2 bajo
// la tapa de pasto. Subimos para que los pies toquen el suelo.
const FOOT_Y = 0.4
// Velocidad base del avatar (SPEED en Player). Normaliza la velocidad de la
// animación de caminar.
const BASE_SPEED = 6.4
// Velocidad del avatar al hacer sprint (SPEED * SPRINT_MULT en Player). Normaliza
// la animación de correr.
const SPRINT_SPEED = 6.4 * 1.85
// Los clips de Mixamo son tranquilos; a la velocidad real del avatar hay que
// acelerarlos para que no patinen. Multiplicadores del timeScale.
const WALK_ANIM_MULT = 1.6
const RUN_ANIM_MULT = 1.1
const JUMP_ANIM_MULT = 1.0
// Salto instantáneo (arranca en el impulso, sin anticipación) y manejado por la
// animación. Como este rig NO aplica el root motion (traslación de caderas) del
// clip, lo reconstruimos a mano: muestreamos la Y de la cadera y la aplicamos al
// cuerpo (vía playerMotion.jumpY, en el Player). Así cuerpo y piernas suben/bajan
// juntos y en el aterrizaje el pie queda apoyado (sin hundirse). Amplificamos solo
// la subida; la bajada va a 1×.
const JUMP_CLIP_START = 0.44 // s: impulso de despegue (sin la espera/agachada previa)
const JUMP_CLIP_END = 0.87 // s: hasta el contacto con el suelo; cortamos la amortiguación
//                            profunda (0.87→0.93) donde las caderas bajan y se notaba
//                            el hundimiento. El asentado lo termina idle/walk.
const JUMP_CLIP_FPS = 30 // Mixamo
const JUMP_LEAP_GAIN = 5 // amplifica la altura de la subida (la bajada queda a 1×)

// Primer valor Y de la pista de posición de la raíz (caderas) = altura de pie.
function firstHipsY(clip) {
  for (const track of clip.tracks) {
    if (track.name.endsWith('.position')) return track.values[1]
  }
  return 0
}
// Curva Y de la cadera (tiempos + valores) de la pista de posición.
function extractHipsY(clip) {
  for (const track of clip.tracks) {
    if (!track.name.endsWith('.position')) continue
    const times = Array.from(track.times)
    const ys = []
    for (let i = 1; i < track.values.length; i += 3) ys.push(track.values[i])
    return { times, ys }
  }
  return null
}
// Interpola la Y de la cadera en el instante t.
function sampleHipsY(root, t) {
  const { times, ys } = root
  const n = times.length
  if (t <= times[0]) return ys[0]
  if (t >= times[n - 1]) return ys[n - 1]
  for (let i = 1; i < n; i++) {
    if (t <= times[i]) {
      const f = (t - times[i - 1]) / (times[i] - times[i - 1] || 1)
      return ys[i - 1] + (ys[i] - ys[i - 1]) * f
    }
  }
  return ys[n - 1]
}

function tuneMaterials(model) {
  model.traverse((o) => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true
      o.receiveShadow = false
      o.frustumCulled = false
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) {
        if (!m) continue
        m.roughness = 0.85
        m.metalness = 0
        m.side = THREE.FrontSide
      }
    }
  })
}

function GlbAvatar() {
  const ref = useRef()
  // Una sola instancia: usamos la escena directa (sin clonar el skinned mesh,
  // que clone(true) rompería el binding del esqueleto).
  const gltf = useGLTF(AVATAR_MODEL_URL) // malla + esqueleto + clip de reposo
  const walkGlb = AVATAR_WALK_URL ? useGLTF(AVATAR_WALK_URL) : null // solo su clip
  const runGlb = AVATAR_RUN_URL ? useGLTF(AVATAR_RUN_URL) : null // solo su clip
  const jumpGlb = AVATAR_JUMP_URL ? useGLTF(AVATAR_JUMP_URL) : null // solo su clip
  const scene = gltf.scene

  // Combina el clip de reposo (del modelo) con los de caminar, correr y saltar
  // (de los otros GLB), todos aplicados al esqueleto del modelo por nombre.
  const clips = useMemo(() => {
    const out = []
    const idle = gltf.animations?.[0]
    if (idle) { idle.name = 'idle'; out.push(idle) }
    const walk = walkGlb?.animations?.[0]
    if (walk) { walk.name = 'walk'; out.push(walk) }
    const run = runGlb?.animations?.[0]
    if (run) { run.name = 'run'; out.push(run) }
    const jumpSrc = jumpGlb?.animations?.[0]
    if (jumpSrc) {
      // Recorta a [impulso, aterrizaje con flexión] (subclip usa nº de fotograma =
      // tiempo·fps), sin la espera/agachada inicial ni la cola de reposo.
      const jump = THREE.AnimationUtils.subclip(
        jumpSrc, 'jump',
        Math.round(JUMP_CLIP_START * JUMP_CLIP_FPS),
        Math.round(JUMP_CLIP_END * JUMP_CLIP_FPS),
        JUMP_CLIP_FPS
      )
      out.push(jump)
    }
    return out
  }, [gltf, walkGlb, runGlb, jumpGlb])

  // Root motion del salto reconstruido: curva Y de la cadera del mismo recorte que
  // anima, y la altura de pie de referencia (del clip completo).
  const jumpRoot = useMemo(() => {
    const src = jumpGlb?.animations?.[0]
    if (!src) return null
    const stand = firstHipsY(src)
    const trimmed = THREE.AnimationUtils.subclip(
      src, 'jumpRoot',
      Math.round(JUMP_CLIP_START * JUMP_CLIP_FPS),
      Math.round(JUMP_CLIP_END * JUMP_CLIP_FPS),
      JUMP_CLIP_FPS
    )
    const h = extractHipsY(trimmed)
    return h ? { ...h, stand } : null
  }, [jumpGlb])

  const { actions } = useAnimations(clips, ref)
  const lastJumpId = useRef(0) // último salto disparado
  const jumpActive = useRef(false) // clip de salto en curso
  const airborneWas = useRef(false) // estuvo claramente en el aire (para cortar al caer)

  useLayoutEffect(() => tuneMaterials(scene), [scene])

  useEffect(() => {
    // Los clics cíclicos (idle/walk/run) reproducen siempre; el peso decide cuál
    // se ve. El salto es one-shot: queda preparado en peso 0 y se dispara aparte.
    for (const name of ['idle', 'walk', 'run']) {
      const a = actions[name]
      if (a) a.reset().play().setEffectiveWeight(name === 'idle' ? 1 : 0)
    }
    const jump = actions.jump
    if (jump) {
      jump.setLoop(THREE.LoopOnce, 1)
      jump.clampWhenFinished = true // mantiene la recogida en el aire hasta aterrizar
      jump.setEffectiveTimeScale(JUMP_ANIM_MULT)
      jump.setEffectiveWeight(0)
    }
    return () => {
      for (const name of ['idle', 'walk', 'run']) actions[name]?.stop()
      actions.jump?.stop()
    }
  }, [actions])

  useFrame((_, dt) => {
    const { idle, walk, run, jump } = actions
    if (!walk) return

    // Velocidad horizontal real (con inercia y colisiones): el salto no cuenta.
    const speed = playerMotion.speed
    const moving = playerMotion.moving

    // Salto: al recibir un nuevo jumpId reproducimos el clip una vez. Queda activo
    // hasta que termina; pero si el avatar ya tocó el suelo (tras estar en el aire)
    // y se está moviendo, lo cortamos para que camine/corra al instante y no patine.
    if (jump && playerMotion.jumpId !== lastJumpId.current) {
      lastJumpId.current = playerMotion.jumpId
      jumpActive.current = true
      airborneWas.current = false
      jump.reset().setEffectiveTimeScale(JUMP_ANIM_MULT).setEffectiveWeight(1).play()
    }

    // Altura del salto reconstruida del root motion (que el rig no aplica). La
    // publicamos para que el Player la aplique al cuerpo; amplificamos la subida,
    // la bajada va a 1× para que en la recepción el pie quede apoyado.
    let dy = 0
    if (jumpRoot && jumpActive.current && jump) {
      const raw = (sampleHipsY(jumpRoot, jump.time) - jumpRoot.stand) * SCALE
      dy = raw > 0 ? raw * JUMP_LEAP_GAIN : raw
      if (dy > 0.04) airborneWas.current = true
      const dur = jump.getClip().duration
      const landed = airborneWas.current && dy <= 0.02
      if (jump.time >= dur - 1e-3 || (landed && moving)) jumpActive.current = false
    }
    const jumping = jumpActive.current
    playerMotion.jumping = jumping
    playerMotion.jumpY = jumping ? dy : 0

    // Cross-fade de los pesos hacia su objetivo (suavizado estable a dt). El salto
    // tiene prioridad mientras está activo; al soltarlo entran idle/walk/run rápido.
    const k = 1 - Math.pow(0.0001, dt)
    const kJump = 1 - Math.pow(0.0001, dt * 4)
    const lerpW = (a, target, kk = k) => a && a.setEffectiveWeight(THREE.MathUtils.lerp(a.getEffectiveWeight(), target, kk))
    // Reposo → caminata → carrera, según la velocidad: al acelerar y frenar pasa por
    // las tres en vez de cambiar de golpe.
    const go = jumping ? 0 : THREE.MathUtils.smoothstep(speed, 0.15, BASE_SPEED * 0.5)
    const fast = run ? THREE.MathUtils.smoothstep(speed, BASE_SPEED * 1.1, SPRINT_SPEED * 0.92) : 0
    lerpW(jump, jumping ? 1 : 0, jumping ? 1 : kJump)
    lerpW(idle, jumping ? 0 : 1 - go)
    lerpW(walk, go * (1 - fast))
    lerpW(run, go * fast)

    // Ciclos de zancada por segundo según la velocidad, para que los pies no patinen.
    // Los dos clips comparten ritmo y fase (en ambos el pie izquierdo se adelanta en
    // el mismo punto del ciclo), así al mezclarlos no se cruzan las piernas.
    const wDur = walk.getClip().duration
    const rDur = run ? run.getClip().duration : 1
    const stride = Math.max(
      THREE.MathUtils.lerp(
        ((speed / BASE_SPEED) * WALK_ANIM_MULT) / wDur,
        ((speed / SPRINT_SPEED) * RUN_ANIM_MULT) / rDur,
        fast
      ),
      0.6
    )
    walk.setEffectiveTimeScale(stride * wDur)
    if (run) {
      run.setEffectiveTimeScale(stride * rDur)
      if (run.getEffectiveWeight() < 0.02) run.time = (walk.time / wDur) * rDur
    }
  })

  return (
    <group ref={ref}>
      <primitive object={scene} scale={SCALE} position={[0, FOOT_Y, 0]} />
    </group>
  )
}

export function AvatarModel() {
  return <GlbAvatar />
}

if (AVATAR_MODEL_URL) useGLTF.preload(AVATAR_MODEL_URL)
if (AVATAR_WALK_URL) useGLTF.preload(AVATAR_WALK_URL)
if (AVATAR_RUN_URL) useGLTF.preload(AVATAR_RUN_URL)
if (AVATAR_JUMP_URL) useGLTF.preload(AVATAR_JUMP_URL)
