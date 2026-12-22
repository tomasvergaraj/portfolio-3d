import React, { useRef, useState, useEffect, useMemo, useLayoutEffect } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sampleHeight } from './terrain'
import { petPos } from './petState'
import { useStore } from '../store'
import { PetLabel } from './PetLabel'
import { popFactor } from './reveal'
import { ease, lerpAngle } from './damp'
import { collide, steer } from './obstacles'

// "Pascual": un gato que deambula por la isla con su animación de caminar REAL.
// Aparece en posición aleatoria, elige destinos al azar, camina hacia ellos (clip
// de caminar activo) y al llegar se detiene un rato (clip en fade-out → pose
// neutra), repitiendo. Al pasar el mouse muestra su nombre; al hacer clic la
// cámara hace zoom hacia él.
const URL = '/pascual.glb'
const TARGET_H = 1.1 // alto objetivo del gato (auto-escala desde el bbox)
const FACE_OFFSET = 0 // el modelo ya mira a +z = la dirección de avance (verificado)

const WALK_SPEED = 2.1 // u/s
const ANIM_TS = 1.1 // velocidad del clip de caminar
const WANDER_MIN = 4
const WANDER_MAX = 16
const ARRIVE = 0.6
const TURN = 7.7 // rapidez de giro (1/s)
const BODY_R = 0.35
const STUCK = 1.5 // s sin avanzar antes de elegir otro destino
const FADE = 0.25
const PAUSE_MIN = 1.5
const PAUSE_MAX = 4.5

const _dir = { x: 0, z: 0 }

export function Pascual() {
  const group = useRef()
  const { scene, animations } = useGLTF(URL)
  const { actions } = useAnimations(animations, group)
  const walk = useRef(null)
  const breath = useRef()
  const born = useRef(null)
  const st = useRef({ mode: 'pause', tx: 0, tz: 0, timer: 1, walking: false })
  const phase = useMemo(() => Math.random() * Math.PI * 2, [])
  const [hovered, setHovered] = useState(false)
  const focused = useStore((s) => s.focusPet === 'pascual')
  const modalOpen = useStore((s) => s.active !== null)

  // Auto-ajuste: escala a TARGET_H y apoya los pies en el suelo (bbox de bind).
  const { scale, lift } = useMemo(() => {
    scene.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(scene)
    const size = new THREE.Vector3()
    box.getSize(size)
    const s = TARGET_H / (size.y || 1)
    return { scale: s, lift: -box.min.y }
  }, [scene])

  useLayoutEffect(() => {
    scene.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true
        o.receiveShadow = false
        o.frustumCulled = false
        // Phong, como en su FBX original: sin luz de entorno. Con el material
        // estándar del GLB, el HDRI azulado le tiñe el pelaje gris de violeta.
        if (!o.material.isMeshPhongMaterial) {
          o.material = new THREE.MeshPhongMaterial({
            map: o.material.map,
            specular: '#ffffff',
            shininess: 0,
          })
        }
      }
    })
  }, [scene])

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
    // Aparición en posición aleatoria del mapa, mirando hacia un lado al azar.
    const ang = Math.random() * Math.PI * 2
    const r = WANDER_MIN + Math.random() * (WANDER_MAX - WANDER_MIN)
    const sx = Math.cos(ang) * r
    const sz = Math.sin(ang) * r
    group.current?.position.set(sx, sampleHeight(sx, sz), sz)
    if (group.current) collide(group.current.position, BODY_R)
    if (group.current) group.current.rotation.y = Math.random() * Math.PI * 2
    st.current.timer = 0.5 + Math.random() * 1.5 // breve pausa inicial
    return () => a?.stop()
  }, [actions])

  useFrame((state, dt) => {
    const g = group.current
    const a = walk.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    const s = st.current
    const t = state.clock.elapsedTime

    // Asienta al gato sobre el relieve y comparte su posición (para el zoom).
    g.position.y = sampleHeight(g.position.x, g.position.z)
    petPos.pascual.copy(g.position)

    // Respiración: leve sube/baja del pecho, marcada en reposo (que no se sienta
    // estático) y tenue al caminar.
    if (breath.current) {
      const rest = s.mode === 'pause' ? 1 : 0.3
      const b = rest * 0.04 * (0.5 + 0.5 * Math.sin(t * 1.9 + phase))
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
    g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(nx, nz) + FACE_OFFSET, ease(TURN, d))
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
        useStore.getState().setFocusPet('pascual')
      }}
    >
      <group ref={breath}>
        <group scale={scale}>
          <primitive object={scene} position={[0, lift, 0]} rotation={[0, 0, 0]} />
        </group>
      </group>
      <PetLabel name="Pascual" show={(hovered || focused) && !modalOpen} />
    </group>
  )
}
