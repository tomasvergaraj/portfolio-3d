import React, { useRef, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { readInput } from '../controls/input'
import { useStore } from '../store'
import { STATIONS, stationPosition } from '../data/stations'
import { AvatarModel, AVATAR_MODEL_URL } from './AvatarModel'
import { ModelBoundary } from './ModelBoundary'
import { playerPos, playerMotion } from './playerState'
import { petPos } from './petState'
import { sampleHeight } from './terrain'
import { collide, steer } from './obstacles'
import { AVATAR_R, WALK_LIMIT, cancelWalk, walkTarget } from './autopilot'
import { ease, lerpAngle } from './damp'
import { nearestThing } from './interact'
import { panelInset } from '../ui/panelInset'

const SPEED = 6.4
const SPRINT_MULT = 1.85 // velocidad al correr (Shift / joystick a fondo)
// Salto: instantáneo (se dispara en el acto, sin anticipación). La altura y la pose
// las maneja el avatar reconstruyendo el root motion del clip (playerMotion.jumpY);
// aquí solo la aplicamos al cuerpo, así pose y altura van perfectamente alineadas.
// Inercia: rapidez (1/s) con que la velocidad alcanza la deseada al partir y al
// frenar. Corta, para que el control siga siendo directo.
const ACCEL = 9
const BRAKE = 13
const TURN = 13 // rapidez de giro del avatar
const INTERACT_R = 3.6
// Radio de "zona" de cada estación: más amplio que el de interacción, para que la
// notificación de llegada aparezca al acercarse, antes del prompt de "Entrar".
const ZONE_R = 6.4
const CAM_OFFSET = new THREE.Vector3(0, 10, 20.5)
// Cuánto sobre el avatar mira la cámara: más alto, más cielo y horizonte.
const LOOK_UP = 3.1
// Parallax: cuánto se desplaza la cámara siguiendo el puntero (sensación folio).
const PARALLAX_POS = new THREE.Vector2(2.6, 1.1) // desplazamiento de la cámara (x, y)
const PARALLAX_LOOK = new THREE.Vector2(1.1, 0.5) // desplazamiento del punto mirado
const USE_AVATAR_MODEL = !!AVATAR_MODEL_URL
// Altura de la superficie caminable de la isla (tapa de pasto en y≈0.7). El
// avatar y el perro se asientan sobre ella; antes quedaban hundidos en el suelo.
const GROUND_Y = 0.7

const smooth = (p) => p * p * (3 - 2 * p)

// Portada: la cámara mira la isla desde afuera, con un vaivén lento. Al entrar vuela
// desde ahí hasta la posición de juego (o hasta la sección elegida).
const COVER_R = 37
const COVER_Y = 14.5
const COVER_LOOK = new THREE.Vector3(0, 2.2, 0)
const INTRO_DUR = 2.2

// Cámara en reposo: tras unos segundos sin moverse, órbita lenta del mundo.
const IDLE_DELAY = 12 // s sin moverse para empezar a orbitar
const ORBIT_R = 33
const ORBIT_Y = 17
const ORBIT_SPEED = 0.06 // rad/s

// Plano de cámara de cada estación: `from` y `look` respecto a su centro. Cada uno
// según la forma del monumento (la torre, desde abajo; el buzón, de cerca).
const SHOTS = {
  sobre: { from: [6.2, 4.2, 7.0], look: [0, 1.9, -0.4] },
  proyectos: { from: [-4.0, 3.2, 6.4], look: [0, 1.9, 0] },
  experiencia: { from: [4.4, 3.2, 10.4], look: [0, 3.2, 0] },
  stack: { from: [5.6, 3.6, 8.6], look: [0, 2.3, 0] },
  contacto: { from: [-4.2, 3.4, 5.2], look: [0, 1.8, 0] },
}
// Cuánto del alto de la imagen ocupa un monumento en su plano, con algo de aire.
const FILL = 0.78
const DEFAULT_SHOT = { from: [0, 8, 8.6], look: [0, 2.4, 0] }

// Al abrir una sección lejana (menú, minimapa, enlace) el avatar viaja también: se
// traslada cuando el panel ya tapó el mundo, y al cerrar está junto a la estación.
const TRAVEL_AFTER = 0.6 // s con el panel abierto
const STAND_R = 2.7 // distancia al centro de la estación

// Posiciones precalculadas de las estaciones (para la proximidad).
const STATION_POS = STATIONS.map((s) => {
  const [x, , z] = stationPosition(s.angle)
  return { id: s.id, x, z }
})

// Vectores temporales reutilizados por la cámara (evita basura por frame).
const _camDesired = new THREE.Vector3()
const _lookDesired = new THREE.Vector3()
const _dir = { x: 0, z: 0 }
const _from = new THREE.Vector3()
const _fromLook = new THREE.Vector3()

// Avatar de primitivas: sirve de fallback mientras carga el modelo 3D o si no
// está disponible.
function PrimitiveBody() {
  return (
    <>
      {/* Cuerpo */}
      <mesh castShadow position={[0, 1, 0]}>
        <capsuleGeometry args={[0.45, 0.7, 8, 16]} />
        <meshStandardMaterial color="#2f6bff" roughness={0.6} />
      </mesh>
      {/* Cabeza */}
      <mesh castShadow position={[0, 1.95, 0]}>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshStandardMaterial color="#ffe0c2" roughness={0.8} />
      </mesh>
      {/* Ojos (frente +z) */}
      <mesh position={[0.15, 2, 0.36]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#16202e" />
      </mesh>
      <mesh position={[-0.15, 2, 0.36]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#16202e" />
      </mesh>
      {/* Pelo */}
      <mesh castShadow position={[0, 2.18, -0.04]}>
        <sphereGeometry args={[0.44, 20, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3a2a1c" roughness={1} />
      </mesh>
    </>
  )
}

function Avatar({ groupRef, bodyRef }) {
  return (
    <group ref={groupRef} position={[0, GROUND_Y - 0.2, 6]}>
      <group ref={bodyRef}>
        {/* Avatar: modelo 3D real si hay uno configurado (con fallback a
            primitivas mientras carga o si falla); si no, primitivas. */}
        {AVATAR_MODEL_URL ? (
          <ModelBoundary fallback={<PrimitiveBody />}>
            <Suspense fallback={<PrimitiveBody />}>
              <AvatarModel />
            </Suspense>
          </ModelBoundary>
        ) : (
          <PrimitiveBody />
        )}
      </group>
      {/* El asentado en el suelo lo da la sombra direccional (castShadow) */}
    </group>
  )
}

export function Player({ reducedMotion = false }) {
  const groupRef = useRef()
  const bodyRef = useRef()
  const lastNearby = useRef(null)
  const lastZone = useRef(null)
  const walk = useRef(0)
  // Espacio pulsado el frame anterior, para disparar el salto solo en el flanco.
  const prevJump = useRef(false)
  const intro = useRef({ started: false, t: 0 })
  const shift = useRef({ x: 0, y: 0 }) // corrimiento de la imagen, en px
  const vel = useRef({ x: 0, z: 0 })
  const blocked = useRef(0) // s que el piloto automático lleva sin avanzar
  const openFor = useRef(0) // s con un panel abierto
  const idle = useRef({ t: 0, orbiting: false, a: 0 })
  // Punto al que mira la cámara, interpolado para transiciones suaves.
  // Se inicia en el objetivo del avatar para no barrer al cargar.
  const lookAt = useRef(new THREE.Vector3(0, GROUND_Y + 0.5, 6))

  useFrame((state, dt) => {
    const g = groupRef.current
    if (!g) return
    // dt puede dispararse tras un cambio de pestaña; lo acotamos.
    const d = Math.min(dt, 0.05)

    const { active, entered } = useStore.getState()
    // El juego parte cuando la isla está lista y el visitante dejó la portada.
    const ready = useStore.getState().ready && entered
    const frozen = active !== null || !ready
    const input = readInput()
    const jumpHeld = !frozen && input.jump

    // Velocidad deseada: el teclado o el joystick mandan; si no hay entrada, se sigue
    // el destino marcado con un clic, rodeando obstáculos y frenando al llegar.
    if (frozen || input.moving) cancelWalk()
    let wx = 0
    let wz = 0
    if (!frozen && input.moving) {
      const speed = SPEED * (input.sprint ? SPRINT_MULT : 1)
      wx = input.x * speed
      wz = input.z * speed
    } else if (walkTarget.active) {
      const dist = Math.hypot(walkTarget.x - g.position.x, walkTarget.z - g.position.z)
      if (dist < 0.15 || blocked.current > 0.6) {
        cancelWalk()
      } else {
        const speed = Math.min(SPEED * (walkTarget.run ? SPRINT_MULT : 1), dist * 4 + 0.5)
        steer(g.position, walkTarget.x, walkTarget.z, AVATAR_R, _dir)
        wx = _dir.x * speed
        wz = _dir.z * speed
      }
    }
    // Con intención de moverse (aunque recién esté partiendo).
    const moving = wx !== 0 || wz !== 0

    // Zoom a una mascota (clic): se mantiene hasta que te muevas. Al moverte se
    // suelta y la cámara vuelve a seguir al avatar.
    const focusPet = useStore.getState().focusPet
    if (moving && focusPet) useStore.getState().clearFocusPet()
    const petActive = focusPet && !moving ? focusPet : null

    const v = vel.current
    const kv = ease(moving ? ACCEL : BRAKE, d)
    v.x += (wx - v.x) * kv
    v.z += (wz - v.z) * kv
    if (!moving && Math.hypot(v.x, v.z) < 0.05) v.x = v.z = 0
    const px0 = g.position.x
    const pz0 = g.position.z
    g.position.x += v.x * d
    g.position.z += v.z * d
    // Límite circular de la isla y objetos sólidos (se desliza por el borde).
    const r = Math.hypot(g.position.x, g.position.z)
    if (r > WALK_LIMIT) {
      g.position.x *= WALK_LIMIT / r
      g.position.z *= WALK_LIMIT / r
    }
    collide(g.position, AVATAR_R)
    if (moving) {
      g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(wx, wz), ease(TURN, d))
      playerMotion.look = 0
    } else if (playerMotion.look > 0) {
      // Se gira hacia lo que está usando.
      playerMotion.look -= d
      g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(playerMotion.lookX, playerMotion.lookZ), ease(TURN, d))
    }

    // Velocidad real tras las colisiones: empujando contra algo, el avatar se detiene
    // en vez de caminar en el lugar.
    const real = d > 0 ? Math.hypot(g.position.x - px0, g.position.z - pz0) / d : 0
    playerMotion.speed += (Math.min(real, SPEED * SPRINT_MULT) - playerMotion.speed) * ease(18, d)
    blocked.current = walkTarget.active && playerMotion.speed < 0.4 ? blocked.current + d : 0

    // Viaje con la sección: el avatar aparece junto a la estación abierta.
    const station = active ? STATION_POS.find((s) => s.id === active) : null
    openFor.current = station && ready ? openFor.current + d : 0
    if (
      station &&
      openFor.current > TRAVEL_AFTER &&
      Math.hypot(g.position.x - station.x, g.position.z - station.z) > INTERACT_R
    ) {
      const len = Math.hypot(station.x, station.z) || 1
      g.position.x = station.x - (station.x / len) * STAND_R
      g.position.z = station.z - (station.z / len) * STAND_R
      collide(g.position, AVATAR_R)
      g.rotation.y = Math.atan2(-station.x, -station.z)
      v.x = v.z = playerMotion.speed = 0
    }
    // Asienta el avatar sobre el relieve: el grupo sigue la altura del terreno
    // (las lomas) y el salto lo añade aparte el cuerpo (bodyRef + jumpY), así
    // pose y altura van alineadas tanto en plano como en cuesta.
    g.position.y = sampleHeight(g.position.x, g.position.z) - 0.2
    // Salto: en el flanco de pulsación de espacio (y si no está ya saltando) avisamos
    // al avatar con un nuevo jumpId; él reproduce el clip y reconstruye la altura.
    if (jumpHeld && !prevJump.current && !playerMotion.jumping && !frozen) playerMotion.jumpId++
    prevJump.current = jumpHeld

    // Comparte la posición y el movimiento para otros sistemas (pasto, polvo…)
    playerPos.copy(g.position)
    playerMotion.moving = playerMotion.speed > 0.4
    if (playerMotion.moving && !useStore.getState().walked) useStore.getState().setWalked()
    playerMotion.sprint = playerMotion.speed > SPEED * 1.2

    // Balanceo al caminar (más rápido y marcado al correr) + altura del salto. Con
    // el avatar real el balanceo lo da su clip; la altura del salto la reconstruye el
    // avatar (playerMotion.jumpY) y aquí la aplicamos al cuerpo.
    walk.current += moving ? d * (playerMotion.sprint ? 16 : 10) : 0
    if (bodyRef.current) {
      let y = playerMotion.jumpY
      if (!USE_AVATAR_MODEL) {
        const amp = playerMotion.sprint ? 0.17 : 0.12
        y += moving ? Math.abs(Math.sin(walk.current)) * amp : 0
      }
      bodyRef.current.position.y = y
      // Se inclina un instante al usar algo.
      bodyRef.current.rotation.x = Math.sin((Math.max(playerMotion.look, 0) / 0.6) * Math.PI) * 0.22
    }

    // Cámara: persigue al avatar, y al abrir una sección hace un dolly suave
    // hacia el monumento de esa estación (y vuelve al cerrar). El lookAt también
    // se interpola para que la transición entrar/salir no salte.
    const cam = state.camera
    const { width: w, height: h } = state.size
    // En pantallas verticales la cámara se aleja, para que quepan los costados.
    let pull = THREE.MathUtils.clamp(1.6 - cam.aspect * 0.6, 1, 1.35)
    // Junto a un panel, el monumento tiene que caber en la parte libre.
    if (station)
      pull = THREE.MathUtils.clamp(Math.max(1.75 - ((w - panelInset.x) / h) * 0.6, (h / (h - panelInset.y)) * FILL), 1, 2.2)

    // Corre la imagen para centrarla en lo que el panel (o el texto de la portada)
    // deja libre, sin mover la cámara.
    const wide = cam.aspect > 1
    const sx = entered ? panelInset.x : wide ? -w * 0.36 : 0
    const sy = entered ? panelInset.y : wide ? 0 : h * 0.46
    const ks = entered ? ease(5, d) : 1
    const off = shift.current
    off.x += (sx - off.x) * ks
    off.y += (sy - off.y) * ks
    if (Math.abs(off.x) + Math.abs(off.y) > 0.5) cam.setViewOffset(w, h, off.x / 2, off.y / 2, w, h)
    else if (cam.view?.enabled) cam.clearViewOffset()

    // Inactividad: cuenta el tiempo sin moverse (y sin panel/zoom) para orbitar.
    if (moving || active || petActive || playerMotion.look > 0) idle.current.t = 0
    else idle.current.t += Math.min(dt, 0.4)
    const introDone = intro.current.t >= INTRO_DUR
    const wantOrbit = !reducedMotion && ready && introDone && !station && !petActive && idle.current.t > IDLE_DELAY
    if (wantOrbit && !idle.current.orbiting) {
      // Empieza la órbita desde el ángulo actual de la cámara (transición suave).
      idle.current.orbiting = true
      idle.current.a = Math.atan2(cam.position.x, cam.position.z)
    } else if (!wantOrbit) {
      idle.current.orbiting = false
    }

    if (station) {
      const { from, look } = SHOTS[station.id] || DEFAULT_SHOT
      const cx = station.x + from[0] * pull
      const cz = station.z + from[2] * pull
      // Nunca por debajo de una loma.
      _camDesired.set(cx, Math.max(GROUND_Y + from[1] * pull, sampleHeight(cx, cz) + 1.6), cz)
      _lookDesired.set(station.x + look[0], GROUND_Y + look[1], station.z + look[2])
    } else if (petActive) {
      // Acercamiento a la mascota: dolly más corto y bajo, mirándola de cerca.
      const p = petPos[petActive]
      _camDesired.set(p.x + CAM_OFFSET.x * 0.5, CAM_OFFSET.y * 0.6, p.z + CAM_OFFSET.z * 0.5)
      _lookDesired.set(p.x, p.y + 0.55, p.z)
    } else if (idle.current.orbiting) {
      idle.current.a += d * ORBIT_SPEED
      _camDesired.set(Math.sin(idle.current.a) * ORBIT_R, ORBIT_Y, Math.cos(idle.current.a) * ORBIT_R)
      _lookDesired.set(0, 2.5, 0)
    } else {
      _camDesired.set(
        g.position.x + CAM_OFFSET.x * pull,
        CAM_OFFSET.y * pull,
        g.position.z + CAM_OFFSET.z * pull
      )
      _lookDesired.set(g.position.x, g.position.y + LOOK_UP, g.position.z)
    }

    // Parallax de puntero: desplaza sutilmente cámara y punto mirado siguiendo el
    // mouse (state.pointer va de -1 a 1). Solo en seguimiento/órbita —nunca con un
    // panel abierto ni durante la intro— y se anula con prefers-reduced-motion.
    if (!reducedMotion && !station && !petActive && ready && introDone) {
      const px = THREE.MathUtils.clamp(state.pointer.x, -1, 1)
      const py = THREE.MathUtils.clamp(state.pointer.y, -1, 1)
      _camDesired.x += px * PARALLAX_POS.x
      _camDesired.y += py * PARALLAX_POS.y
      _lookDesired.x += px * PARALLAX_LOOK.x
      _lookDesired.y += py * PARALLAX_LOOK.y
    }

    if (!ready) {
      const a = -0.2 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.1) * 0.2)
      const r = COVER_R * (wide ? 1 : 1.35)
      cam.position.set(Math.sin(a) * r, COVER_Y, Math.cos(a) * r)
      lookAt.current.copy(COVER_LOOK)
      cam.lookAt(lookAt.current)
    } else if (reducedMotion && !introDone) {
      // Movimiento reducido: sin vuelo de entrada.
      intro.current.t = INTRO_DUR
      cam.position.copy(_camDesired)
      lookAt.current.copy(_lookDesired)
      cam.lookAt(lookAt.current)
    } else if (intro.current.t < INTRO_DUR) {
      // Vuelo de entrada: de la portada a la posición de juego.
      if (!intro.current.started) {
        intro.current.started = true
        _from.copy(cam.position)
        _fromLook.copy(lookAt.current)
      }
      intro.current.t += Math.min(dt, 0.4) // tiempo real (acotado) → ~constante
      const p = smooth(Math.min(intro.current.t / INTRO_DUR, 1))
      cam.position.lerpVectors(_from, _camDesired, p)
      // En arco: se eleva un poco a medio camino antes de asentarse.
      cam.position.y += Math.sin(p * Math.PI) * 4
      lookAt.current.lerpVectors(_fromLook, _lookDesired, p)
      cam.lookAt(lookAt.current)
    } else {
      const ease = 1 - Math.pow(0.001, d) // suavizado estable ante saltos de dt
      cam.position.lerp(_camDesired, station ? ease * 0.9 : ease)
      lookAt.current.lerp(_lookDesired, station ? ease * 0.9 : ease)
      cam.lookAt(lookAt.current)
    }

    // Proximidad a estaciones
    let nearest = null
    let nd = INTERACT_R
    for (const s of STATION_POS) {
      const dist = Math.hypot(g.position.x - s.x, g.position.z - s.z)
      if (dist < nd) {
        nd = dist
        nearest = s.id
      }
    }
    if (nearest !== lastNearby.current) {
      lastNearby.current = nearest
      useStore.getState().setNearby(nearest)
    }

    // Lo que se puede usar desde aquí (tecla F). Antes del primer paso no se ofrece, para
    // que lo primero que se lea sea cómo moverse.
    const { walked, setThing } = useStore.getState()
    setThing(frozen || !walked ? null : nearestThing(g.position, nearest))

    // Zona de llegada (radio más amplio que el de interacción): al cruzar hacia
    // la zona de una estación dispara una notificación transitoria. Solo en el
    // flanco de entrada; si sales y vuelves, se dispara de nuevo.
    let zone = null
    let zd = ZONE_R
    for (const s of STATION_POS) {
      const dist = Math.hypot(g.position.x - s.x, g.position.z - s.z)
      if (dist < zd) {
        zd = dist
        zone = s.id
      }
    }
    if (zone !== lastZone.current) {
      lastZone.current = zone
      // Con un panel abierto (viaje) no se avisa: ya está adentro.
      if (zone && !active) useStore.getState().notify(zone)
    }
  })

  return <Avatar groupRef={groupRef} bodyRef={bodyRef} />
}
