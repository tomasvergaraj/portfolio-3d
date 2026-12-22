import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useAnimations } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sampleHeight } from './terrain'
import { petPos, pets } from './petState'
import { playerPos, playerMotion } from './playerState'
import { useStore } from '../store'
import { PetLabel } from './PetLabel'
import { popFactor } from './reveal'
import { ease, lerpAngle } from './damp'
import { collide, steer } from './obstacles'
import { addThing } from './interact'
import { hearts } from './Hearts'
import { petSfx } from '../audio/sound'

// Lo que hacen las tres mascotas. Por su cuenta deambulan: eligen un destino al azar,
// caminan hasta ahí y descansan. Además:
//   · al acariciarlas se giran, saltan de contentas y siguen un rato al avatar;
//   · vienen corriendo cuando suena el timbre de la casa (`come`);
//   · la perra persigue la pelota (`fetch`).
// Cada archivo (Bruna, Chanel, Pascual) pone su modelo y sus medidas.
const BODY_R = 0.35
const STUCK = 1.5 // s sin avanzar antes de elegir otro destino
const FADE = 0.25
const PET_R = 2.4 // distancia para acariciarla
const HAPPY = 1.6 // s de saltitos
const FOLLOW = 11 // s siguiendo al avatar
const FOLLOW_GAP = 1.9

const _dir = { x: 0, z: 0 }
const rand = ([a, b]) => a + Math.random() * (b - a)

export function usePet(id, clips, cfg) {
  const { kind, speed, animSpeed, wander, arrive, turn, pause, breathing, face = 0, reducedMotion } = cfg
  const group = useRef()
  const breath = useRef()
  const born = useRef(null)
  const walk = useRef(null)
  const { actions } = useAnimations(clips, group)
  const st = useRef({ mode: 'pause', tx: 0, tz: 0, timer: 1, walking: false, best: Infinity, stuck: 0, prev: 0 })
  const phase = useMemo(() => Math.random() * Math.PI * 2, [])

  const goTo = (mode, x, z, timer = 0) => {
    Object.assign(st.current, { mode, tx: x, tz: z, timer, best: Infinity, stuck: 0 })
  }
  const roam = () => {
    const a = Math.random() * Math.PI * 2
    const r = rand(wander)
    goTo('walk', Math.cos(a) * r, Math.sin(a) * r)
  }
  const rest = (timer) => Object.assign(st.current, { mode: 'pause', timer })

  const caress = () => {
    const p = petPos[id]
    if (st.current.mode === 'happy') return
    Object.assign(st.current, { mode: 'happy', timer: HAPPY })
    hearts(p.x, p.y + 1.1, p.z)
    petSfx(kind)
    useStore.getState().mark('mascotas', id)
  }

  useEffect(() => {
    pets[id] = {
      come: (x, z) => goTo('come', x, z, 16),
      fetch: (ball) => {
        goTo('fetch', ball.x, ball.z, 5)
        st.current.ball = ball
      },
    }
    const remove = addThing(`pet:${id}`, {
      pos: petPos[id],
      r: PET_R,
      act: caress,
      // Recién acariciada ya no lo ofrece: si te sigue, taparía la acción de un monumento.
      state: () => (st.current.mode === 'happy' || st.current.mode === 'follow' ? null : ''),
    })
    return () => {
      delete pets[id]
      remove()
    }
  }, [])

  useEffect(() => {
    const a = Object.values(actions)[0]
    walk.current = a
    a?.setLoop(THREE.LoopRepeat, Infinity)
    // Aparece en un punto al azar.
    const g = group.current
    const ang = Math.random() * Math.PI * 2
    const r = rand(wander)
    g.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r)
    collide(g.position, BODY_R)
    g.position.y = sampleHeight(g.position.x, g.position.z)
    g.rotation.y = Math.random() * Math.PI * 2
    st.current.timer = 0.6 + Math.random() * 1.6
    return () => a?.stop()
  }, [actions])

  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const a = walk.current
    const d = Math.min(dt, 0.05)
    const s = st.current
    const t = state.clock.elapsedTime

    // Asienta sobre el relieve y comparte su posición (para el zoom de cámara).
    g.position.y = sampleHeight(g.position.x, g.position.z)
    petPos[id].copy(g.position)

    // Respiración: marcada en reposo y tenue al caminar (ahí la marcha ya da vida).
    const still = s.mode === 'pause' || s.mode === 'happy'
    const b = (still ? 1 : 0.3) * breathing[0] * (0.5 + 0.5 * Math.sin(t * breathing[1] + phase))
    const k = popFactor(t - (born.current ??= t)) // aparece con un pop
    breath.current.scale.set((1 - b * 0.5) * k, (1 + b) * k, (1 - b * 0.5) * k)

    // Saltitos de contenta, cada vez más bajos.
    const joy = s.mode === 'happy' ? s.timer / HAPPY : 0
    breath.current.position.y = reducedMotion ? 0 : Math.abs(Math.sin((1 - joy) * Math.PI * 4)) * 0.34 * joy

    s.timer -= d
    const goal = plan(s, g, d)
    if (!goal) {
      if (a && s.walking) {
        a.fadeOut(FADE)
        s.walking = false
      }
      return
    }

    // Rodea la fuente, los monumentos, los árboles y las rocas.
    const { x: nx, z: nz } = steer(g.position, s.tx, s.tz, BODY_R, _dir)
    g.position.x += nx * speed * goal * d
    g.position.z += nz * speed * goal * d
    collide(g.position, BODY_R)
    const dist = Math.hypot(s.tx - g.position.x, s.tz - g.position.z)
    s.best = Math.min(s.best, dist)
    s.stuck = dist > s.best + 0.01 || dist === s.prev ? s.stuck + d : 0
    s.prev = dist
    if (s.stuck > STUCK && s.mode !== 'follow' && s.mode !== 'fetch') roam()
    g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(nx, nz) + face, ease(turn, d))
    if (a) {
      if (!s.walking) a.reset().fadeIn(FADE).play()
      a.setEffectiveTimeScale(animSpeed * (1 + (goal - 1) * 0.6))
      s.walking = true
    }
  })

  // Decide qué toca en este frame. Devuelve la rapidez (1 = su paso normal) hacia
  // (tx, tz), o 0 si está quieta.
  function plan(s, g, d) {
    if (s.mode === 'happy') {
      const to = Math.atan2(playerPos.x - g.position.x, playerPos.z - g.position.z) + face
      g.rotation.y = lerpAngle(g.rotation.y, to, ease(turn, d))
      if (s.timer <= 0) goTo('follow', playerPos.x, playerPos.z, FOLLOW)
      return 0
    }
    if (s.mode === 'pause') {
      if (s.timer <= 0) roam()
      return 0
    }
    if (s.mode === 'follow') {
      s.tx = playerPos.x
      s.tz = playerPos.z
      const gap = Math.hypot(s.tx - g.position.x, s.tz - g.position.z)
      if (s.timer <= 0) rest(1)
      if (gap < FOLLOW_GAP + (s.walking ? 0 : 0.6)) return 0
      return Math.min(1 + (gap - FOLLOW_GAP) * 0.35, 2.6)
    }
    if (s.mode === 'fetch') {
      s.tx = s.ball.x
      s.tz = s.ball.z
      if (s.timer <= 0 || Math.hypot(s.tx - g.position.x, s.tz - g.position.z) < 0.5) rest(rand(pause))
      return 2
    }
    if (Math.hypot(s.tx - g.position.x, s.tz - g.position.z) < arrive) {
      rest(s.mode === 'come' ? 5 : rand(pause))
      return 0
    }
    if (s.mode === 'come' && s.timer <= 0) rest(1)
    return s.mode === 'come' ? 2.2 : 1
  }

  return { group, breath, caress }
}

// Grupo con los eventos del puntero y la etiqueta con el nombre. Un clic acerca la
// cámara y la acaricia.
export function PetGroup({ id, name, pet, children }) {
  const [hovered, setHovered] = useState(false)
  const focused = useStore((s) => s.focusPet === id)
  const modalOpen = useStore((s) => s.active !== null)
  return (
    <group
      ref={pet.group}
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
        const { ready, entered, active, setFocusPet } = useStore.getState()
        if (!ready || !entered || active) return
        // Caminando, el zoom se soltaría al instante.
        if (!playerMotion.moving) setFocusPet(id)
        pet.caress()
      }}
    >
      <group ref={pet.breath}>{children}</group>
      <PetLabel name={name} show={(hovered || focused) && !modalOpen} />
    </group>
  )
}
