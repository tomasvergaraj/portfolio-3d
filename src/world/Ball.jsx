import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MATTE, P } from './palette'
import { kit } from './kit'
import { ISLAND_R, SHORE_R, WATER_Y, sampleHeight } from './terrain'
import { obstacles, setObstacles } from './obstacles'
import { playerPos, playerMotion } from './playerState'
import { petPos, pets } from './petState'
import { popFactor, revealFactor } from './reveal'
import { addThing } from './interact'
import { WALK_LIMIT, walkTo } from './autopilot'
import { useStore } from '../store'
import { bounceSfx, fanfare, kickSfx, splashSfx } from '../audio/sound'

// La cancha: una pelota que se patea al chocarla o con F, y un arco. La física es
// propia y mínima (una esfera sobre el relieve, contra círculos y tres redes): un
// motor completo pesaría más que todo el resto del código.
const R = 0.34
const START = { x: 11.5, z: 5.2 }
export const GOAL = { x: 11.5, z: 0.1, w: 3, h: 1.55, d: 1.1 } // la boca mira a +z
const GRAVITY = 16
const ROLL = 0.95 // roce al rodar (1/s)
const REACH = 2.2 // distancia para patearla con F
const BEACH_SLOPE = 3.71 / 11 // igual que la arena de Island

const ground = (x, z) => {
  const r = Math.hypot(x, z)
  return r < ISLAND_R ? sampleHeight(x, z) : 0.45 - (r - ISLAND_R) * BEACH_SLOPE
}

// Redes del arco, vistas desde arriba: [x1, z1, x2, z2].
const L = GOAL.x - GOAL.w / 2
const RT = GOAL.x + GOAL.w / 2
const B = GOAL.z - GOAL.d
const NETS = [[L, GOAL.z, L, B], [RT, GOAL.z, RT, B], [L, B, RT, B]]

function ballGeometry() {
  const g = new THREE.IcosahedronGeometry(R, 3)
  const p = g.attributes.position
  const tips = new THREE.IcosahedronGeometry(1, 0).attributes.position
  const colors = new Float32Array(p.count * 3)
  const mid = new THREE.Vector3()
  const v = new THREE.Vector3()
  const ink = new THREE.Color(P.ink)
  const cream = new THREE.Color('#fbf6ec')
  for (let i = 0; i < p.count; i += 3) {
    mid.set(0, 0, 0)
    for (let k = 0; k < 3; k++) mid.add(v.fromBufferAttribute(p, i + k))
    mid.normalize()
    let near = -1
    for (let k = 0; k < tips.count; k++) near = Math.max(near, mid.dot(v.fromBufferAttribute(tips, k)))
    for (let k = 0; k < 3; k++) (near > 0.945 ? ink : cream).toArray(colors, (i + k) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}

function goalGeometries() {
  const { w, h, d } = GOAL
  const y0 = -0.2
  const k = kit()
  const white = '#fbf6ec'
  for (const x of [-w / 2, w / 2]) {
    k.cyl(0.07, 0.07, h - y0, 8, white, [x, y0, 0])
    k.cyl(0.035, 0.035, h * 0.72 - y0, 6, P.stone, [x, y0, -d])
  }
  k.box(w + 0.14, 0.13, 0.13, white, [0, h - 0.07, 0])
  // Red: cuadrícula de líneas en el fondo, los costados y el techo inclinado.
  const pts = []
  const line = (...p) => pts.push(...p)
  const hb = h * 0.72
  const step = 0.3
  for (let x = -w / 2; x <= w / 2 + 0.01; x += step) line(x, 0, -d, x, hb, -d, x, hb, -d, x, h, 0)
  for (let y = step; y <= hb + 0.01; y += step) line(-w / 2, y, -d, w / 2, y, -d)
  for (const f of [0.33, 0.67]) line(-w / 2, h + (hb - h) * f, -d * f, w / 2, h + (hb - h) * f, -d * f)
  for (const x of [-w / 2, w / 2]) {
    for (let y = step; y <= hb + 0.01; y += step) line(x, y, 0, x, y, -d)
    for (const f of [0.33, 0.67]) line(x, 0, -d * f, x, h + (hb - h) * f, -d * f)
  }
  const net = new THREE.BufferGeometry()
  net.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  return { frame: k.build(), net }
}

const _axis = new THREE.Vector3()
const _q = new THREE.Quaternion()

export function Ball() {
  const ref = useRef()
  const goalRef = useRef()
  const geometry = useMemo(ballGeometry, [])
  const goal = useMemo(goalGeometries, [])
  const pos = useMemo(() => new THREE.Vector3(START.x, 0, START.z), [])
  const s = useRef({ vx: 0, vy: 0, vz: 0, wait: 0, still: 0, touch: 0, scored: 0, goals: 0, born: null }).current

  // El arco es sólido para quien camina; la pelota lo trata aparte (`net`).
  useLayoutEffect(() => {
    setObstacles('goal', [-1.05, 0, 1.05].map((x) => ({ x: GOAL.x + x, z: GOAL.z - 0.5, r: 0.55, net: true })))
  }, [])

  const reset = () => {
    pos.set(START.x, ground(START.x, START.z) + R, START.z)
    Object.assign(s, { vx: 0, vy: 0, vz: 0, wait: 0, still: 0, scored: 0, born: null })
  }

  const kick = (dx, dz, power, lift) => {
    const l = Math.hypot(dx, dz) || 1
    s.vx = (dx / l) * power
    s.vz = (dz / l) * power
    s.vy = lift
    s.touch = 0.25
    kickSfx(Math.min(power / 13, 1))
  }

  useEffect(() => {
    reset()
    return addThing('ball', {
      pos,
      r: REACH,
      state: () => (s.wait > 0 || s.scored > 0 || Math.hypot(s.vx, s.vz) > 5 ? null : ''),
      act: () => {
        let dx = pos.x - playerPos.x
        let dz = pos.z - playerPos.z
        const l = Math.hypot(dx, dz) || 1
        dx /= l
        dz /= l
        // Ayuda de puntería: si ya apunta más o menos al arco, va al arco.
        const gx = GOAL.x - pos.x
        const gz = GOAL.z - pos.z
        const gl = Math.hypot(gx, gz) || 1
        if (gz < 0 && gl < 14 && (dx * gx + dz * gz) / gl > 0.6) {
          dx += (gx / gl - dx) * 0.85
          dz += (gz / gl - dz) * 0.85
        }
        kick(dx, dz, 12.5, 3)
        if (petPos.bruna.distanceTo(pos) < 16) pets.bruna?.fetch(pos)
      },
    })
  }, [])

  const step = (d) => {
    const x0 = pos.x
    const z0 = pos.z
    s.vy -= GRAVITY * d
    pos.x += s.vx * d
    pos.y += s.vy * d
    pos.z += s.vz * d
    const floor = ground(pos.x, pos.z) + R
    let rolling = false
    if (pos.y <= floor) {
      pos.y = floor
      if (s.vy < -1.4) bounceSfx(-s.vy / 8)
      s.vy = s.vy < -1.4 ? -s.vy * 0.5 : 0
      rolling = s.vy === 0
      // Cae por las lomas y se frena de a poco.
      const e = 0.2
      const gx = (ground(pos.x + e, pos.z) - ground(pos.x - e, pos.z)) / (2 * e)
      const gz = (ground(pos.x, pos.z + e) - ground(pos.x, pos.z - e)) / (2 * e)
      s.vx -= gx * GRAVITY * 0.55 * d
      s.vz -= gz * GRAVITY * 0.55 * d
      const k = Math.exp(-ROLL * d)
      s.vx *= k
      s.vz *= k
      if (Math.hypot(s.vx, s.vz) < 0.25 && Math.hypot(gx, gz) < 0.12) s.vx = s.vz = 0
    } else if (pos.y < floor + 0.05) rolling = true

    const push = (nx, nz, depth, bounce) => {
      pos.x += nx * depth
      pos.z += nz * depth
      const into = s.vx * nx + s.vz * nz
      if (into >= 0) return
      s.vx -= nx * into * (1 + bounce)
      s.vz -= nz * into * (1 + bounce)
      if (into < -2) bounceSfx(-into / 10)
    }
    const height = pos.y - R - ground(pos.x, pos.z)
    for (const o of obstacles()) {
      if (o.net || height > 2) continue
      const dx = pos.x - o.x
      const dz = pos.z - o.z
      const dist = Math.hypot(dx, dz) || 1e-4
      if (dist < o.r + R) push(dx / dist, dz / dist, o.r + R - dist, 0.55)
    }
    if (height < GOAL.h) {
      for (const [ax, az, bx, bz] of NETS) {
        const ex = bx - ax
        const ez = bz - az
        const u = THREE.MathUtils.clamp(((pos.x - ax) * ex + (pos.z - az) * ez) / (ex * ex + ez * ez), 0, 1)
        const dx = pos.x - ax - ex * u
        const dz = pos.z - az - ez * u
        const dist = Math.hypot(dx, dz) || 1e-4
        const r = R + 0.04
        if (dist < r) push(dx / dist, dz / dist, r - dist, u === 0 ? 0.5 : 0.1)
      }
    }
    // Gol: cruza la línea entre los palos y bajo el travesaño.
    if (!s.scored && z0 > GOAL.z - R && pos.z <= GOAL.z - R && Math.abs(pos.x - GOAL.x) < GOAL.w / 2 && height + R < GOAL.h) {
      s.scored = 2.4
      const store = useStore.getState()
      s.goals++
      // El primero lo anuncia el logro; los siguientes, un aviso breve.
      if (store.found.gol.length) {
        store.notify(s.goals, 'gol')
        store.celebrate({ x: GOAL.x, y: 2.6, z: GOAL.z })
        fanfare()
      } else store.mark('gol', 'gol')
    }
    // Rueda según lo que avanzó.
    const mx = pos.x - x0
    const mz = pos.z - z0
    const moved = Math.hypot(mx, mz)
    if (moved > 1e-5) {
      _axis.set(mz / moved, 0, -mx / moved)
      ref.current.quaternion.premultiply(_q.setFromAxisAngle(_axis, (moved / R) * (rolling ? 1 : 0.6)))
    }
  }

  // La empuja quien la choca. Con carrera sale más fuerte y se levanta un poco.
  const shove = (from, reach, vx, vz, speed) => {
    const dx = pos.x - from.x
    const dz = pos.z - from.z
    const dist = Math.hypot(dx, dz) || 1e-4
    if (dist > reach || pos.y - from.y > 1.7) return
    pos.x = from.x + (dx / dist) * reach
    pos.z = from.z + (dz / dist) * reach
    if (s.touch > 0 || speed < 0.6) return
    // Sale entre hacia donde va quien empuja y el punto de contacto.
    kick(vx * 0.65 + dx / dist, vz * 0.65 + dz / dist, 1.5 + speed * 1.1, speed > 8 ? 2.6 : 0.5)
  }

  const last = useRef({ x: 0, z: 0, bx: 0, bz: 0 }).current
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime
    goalRef.current.scale.setScalar(revealFactor(t, Math.hypot(GOAL.x, GOAL.z)))
    if (!useStore.getState().ready) return
    s.touch -= d

    if (s.wait > 0) {
      // Se fue al agua: reaparece en la cancha.
      s.wait -= d
      if (s.wait <= 0) reset()
    } else {
      const speed = playerMotion.speed
      const lx = playerPos.x - last.x
      const lz = playerPos.z - last.z
      const ll = Math.hypot(lx, lz) || 1
      if (!playerMotion.jumping) shove(playerPos, R + 0.5, lx / ll, lz / ll, speed)
      const b = petPos.bruna
      const bs = Math.hypot(b.x - last.bx, b.z - last.bz) / Math.max(d, 1e-3)
      if (pets.bruna && bs > 1 && bs < 9)
        shove(b, R + 0.45, (b.x - last.bx) / (bs * d), (b.z - last.bz) / (bs * d), Math.min(bs, 4))

      const moving = s.vx || s.vz || s.vy || pos.y > ground(pos.x, pos.z) + R + 0.01
      if (moving) for (let i = 0; i < 3; i++) step(d / 3)

      const r = Math.hypot(pos.x, pos.z)
      s.still = s.vx || s.vz ? 0 : s.still + d
      if (r > SHORE_R && pos.y < WATER_Y + 0.1) {
        splashSfx()
        s.wait = 1.4
      } else if (s.scored > 0 ? (s.scored -= d) <= 0 : r > WALK_LIMIT + 0.6 && s.still > 2.5) reset()
    }
    last.x = playerPos.x
    last.z = playerPos.z
    last.bx = petPos.bruna.x
    last.bz = petPos.bruna.z

    ref.current.position.copy(pos)
    ref.current.scale.setScalar(s.wait > 0 ? Math.max(s.wait - 1, 0) * 2.5 : popFactor(t - (s.born ??= t)))
  })

  return (
    <>
      <mesh
        ref={ref}
        geometry={geometry}
        material={MATTE}
        castShadow
        scale={0}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'auto')}
        onClick={(e) => {
          // El avatar corre hacia ella y la patea al llegar.
          e.stopPropagation()
          const { ready, active } = useStore.getState()
          if (!ready || active) return
          const dx = pos.x - playerPos.x
          const dz = pos.z - playerPos.z
          const l = Math.hypot(dx, dz) || 1
          walkTo(pos.x + (dx / l) * 0.8, pos.z + (dz / l) * 0.8, playerPos, true)
        }}
      />
      <group ref={goalRef} position={[GOAL.x, sampleHeight(GOAL.x, GOAL.z), GOAL.z]} scale={0}>
        <mesh geometry={goal.frame} material={MATTE} castShadow />
        <lineSegments geometry={goal.net}>
          <lineBasicMaterial color="#ffffff" transparent opacity={0.75} />
        </lineSegments>
      </group>
    </>
  )
}
