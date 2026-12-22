import React, { useRef, useState, useEffect, useMemo, useLayoutEffect } from 'react'
import { useGLTF, useAnimations, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sampleHeight } from './terrain'
import { petPos } from './petState'
import { useStore } from '../store'
import { PetLabel } from './PetLabel'
import { popFactor } from './reveal'
import { ease, lerpAngle } from './damp'
import { collide, steer } from './obstacles'

// "Bruna": una perra que deambula por la isla con su animación de caminar real
// (modelo antiguo dog_walk.glb). Mismo comportamiento errante que Pascual: elige
// destinos al azar, camina hacia ellos y al llegar descansa, repitiendo. Al pasar
// el mouse muestra su nombre; al hacer clic la cámara hace zoom hacia ella.
const URL = '/dog-v2.glb'
// El Armature del glb trae un scale interno de 0.01: el bbox del skinned mesh no
// es fiable, así que la escala se fija a mano. El clip "Unreal Take" tenía el
// hueso raíz (Hips) con escala constante 0.76 → la perra se ENCOGÍA al caminar y
// recuperaba tamaño en reposo. Quitamos las pistas de escala del clip (abajo) y
// compensamos la escala (320 × 0.76 ≈ 243) para conservar el tamaño bueno.
const SCALE = 243
// El modelo mira a +x; restamos π/2 al rumbo para que el hocico apunte al avance.
const FACE_OFFSET = Math.PI / 2
// Textura de pelaje editada (scripts/make-dog-fur.mjs): el gris del pelaje se
// aplanó a un tono uniforme (sin las líneas oscuras de lomo/cabeza) PERO se
// conservaron los naranjas (orejas/hocico/patas) y los ojos. La usamos como mapa
// de color, apagando el emisivo (que volvía a dibujar las líneas) y en mate.
const FUR_TEX = '/dog_fur.webp'

const WALK_SPEED = 2.7 // u/s (trote de perro, algo más vivo que el gato)
const ANIM_TS = 1.25 // velocidad del clip de caminar
const WANDER_MIN = 5
const WANDER_MAX = 17
const ARRIVE = 0.7
const TURN = 9 // rapidez de giro (1/s)
const BODY_R = 0.35
const STUCK = 1.5 // s sin avanzar antes de elegir otro destino
const FADE = 0.25
const PAUSE_MIN = 1.2
const PAUSE_MAX = 4

const _dir = { x: 0, z: 0 }

export function Bruna() {
  const group = useRef()
  const breath = useRef()
  const born = useRef(null)
  // Una sola instancia: escena directa (clonar un skinned mesh rompe el esqueleto).
  const { scene, animations } = useGLTF(URL)
  // Quita las pistas de escala del clip (la de Hips encogía a la perra al
  // caminar); conserva traslación y rotación, que dan la marcha.
  const clips = useMemo(
    () =>
      animations.map((c) => {
        const cl = c.clone()
        cl.tracks = cl.tracks.filter((t) => !t.name.endsWith('.scale'))
        return cl
      }),
    [animations]
  )
  const { actions } = useAnimations(clips, group)
  const furTex = useTexture(FUR_TEX)
  const walk = useRef(null)
  const st = useRef({ mode: 'pause', tx: 0, tz: 0, timer: 1, walking: false })
  const phase = useMemo(() => Math.random() * Math.PI * 2, [])
  const [hovered, setHovered] = useState(false)
  const focused = useStore((s) => s.focusPet === 'bruna')
  const modalOpen = useStore((s) => s.active !== null)

  useLayoutEffect(() => {
    // La textura editada respeta la convención glTF (sin voltear, color sRGB).
    furTex.flipY = false
    furTex.colorSpace = THREE.SRGBColorSpace
    furTex.needsUpdate = true
    scene.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true
        o.receiveShadow = false
        o.frustumCulled = false
        // El detalle del pelaje (líneas) venía en el mapa de color base Y en un
        // mapa EMISIVO (factor blanco) que lo sumaba por encima sin importar la
        // luz. Usamos la textura editada (pelaje gris uniforme, conservando
        // naranjas y ojos) como color, APAGAMOS el emisivo y vamos en mate.
        // Clonamos el material para no tocar la caché de useGLTF.
        if (o.material) {
          o.material = o.material.clone()
          o.material.map = furTex
          o.material.emissiveMap = null
          if (o.material.emissive) o.material.emissive.set('#000000')
          o.material.metalness = 0
          o.material.roughness = 1
          o.material.color.set('#ffffff')
          o.material.needsUpdate = true
        }
      }
    })
  }, [scene, furTex])

  const pickTarget = () => {
    const ang = Math.random() * Math.PI * 2
    const r = WANDER_MIN + Math.random() * (WANDER_MAX - WANDER_MIN)
    st.current.tx = Math.cos(ang) * r
    st.current.tz = Math.sin(ang) * r
    st.current.best = Infinity
    st.current.stuck = 0
  }

  useEffect(() => {
    const a = Object.values(actions)[0]
    walk.current = a
    a?.setLoop(THREE.LoopRepeat, Infinity)
    // Aparece en un punto al azar (distinto del gato para que no nazcan juntos).
    const ang = Math.random() * Math.PI * 2
    const r = WANDER_MIN + Math.random() * (WANDER_MAX - WANDER_MIN)
    const sx = Math.cos(ang) * r
    const sz = Math.sin(ang) * r
    group.current?.position.set(sx, sampleHeight(sx, sz), sz)
    if (group.current) collide(group.current.position, BODY_R)
    if (group.current) group.current.rotation.y = Math.random() * Math.PI * 2
    st.current.timer = 0.6 + Math.random() * 1.6
    return () => a?.stop()
  }, [actions])

  useFrame((state, dt) => {
    const g = group.current
    const a = walk.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    const s = st.current
    const t = state.clock.elapsedTime

    // Asienta sobre el relieve y comparte su posición (para el zoom de cámara).
    g.position.y = sampleHeight(g.position.x, g.position.z)
    petPos.bruna.copy(g.position)

    // Respiración: leve sube/baja del pecho, marcada en reposo (que no se sienta
    // estática) y tenue al caminar (ahí la marcha ya da vida).
    if (breath.current) {
      const rest = s.mode === 'pause' ? 1 : 0.3
      const b = rest * 0.045 * (0.5 + 0.5 * Math.sin(t * 1.8 + phase))
      const k = popFactor(t - (born.current ??= t)) // aparece con un pop
      breath.current.scale.set((1 - b * 0.5) * k, (1 + b) * k, (1 - b * 0.5) * k)
    }

    if (s.mode === 'pause') {
      if (a && s.walking) {
        a.fadeOut(FADE)
        s.walking = false
      }
      s.timer -= d
      if (s.timer <= 0) {
        pickTarget()
        s.mode = 'walk'
      }
      return
    }

    const dx = s.tx - g.position.x
    const dz = s.tz - g.position.z
    const dist = Math.hypot(dx, dz)
    if (dist < ARRIVE) {
      s.mode = 'pause'
      s.timer = PAUSE_MIN + Math.random() * (PAUSE_MAX - PAUSE_MIN)
      return
    }
    // Rodea la fuente, los monumentos, los árboles y las rocas.
    const { x: nx, z: nz } = steer(g.position, s.tx, s.tz, BODY_R, _dir)
    g.position.x += nx * WALK_SPEED * d
    g.position.z += nz * WALK_SPEED * d
    collide(g.position, BODY_R)
    s.best = Math.min(s.best, dist)
    s.stuck = dist > s.best + 0.01 || dist === s.prev ? s.stuck + d : 0
    s.prev = dist
    if (s.stuck > STUCK) pickTarget()
    g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(nx, nz) - Math.PI / 2, ease(TURN, d))
    if (a && !s.walking) {
      a.reset().fadeIn(FADE).play()
      a.setEffectiveTimeScale(ANIM_TS)
      s.walking = true
    }
  })

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
      onClick={(e) => {
        e.stopPropagation()
        useStore.getState().setFocusPet('bruna')
      }}
    >
      <group ref={breath}>
        <group scale={SCALE} rotation={[0, FACE_OFFSET, 0]}>
          <primitive object={scene} />
        </group>
      </group>
      <PetLabel name="Bruna" show={(hovered || focused) && !modalOpen} />
    </group>
  )
}
