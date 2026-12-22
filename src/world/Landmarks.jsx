import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../store'
import { useT } from '../i18n'
import { PALTAS } from '../data/achievements'
import { doorbell } from '../audio/sound'
import { addThing } from './interact'
import { KIOSK, hint } from './kiosk'
import { signs } from './kit'
import { useModel } from './models'
import { Windows } from './Monuments'
import { paltaGeometry } from './Paltas'
import { MATTE, P } from './palette'
import { revealFactor } from './reveal'
import { sampleHeight } from './terrain'

// Lo que no es una sección: la fuente de la plaza y el kiosco de paltas.

export function Fountain() {
  const geometry = useModel('Fuente')
  const ref = useRef()
  useFrame((state) => ref.current.scale.setScalar(revealFactor(state.clock.elapsedTime, 0)))
  return <mesh ref={ref} geometry={geometry} material={MATTE} position={[0, 0.72, 0]} scale={0} castShadow receiveShadow />
}

// El cajón del mesón muestra las paltas que se han juntado.
const _o = new THREE.Object3D()
const LAMPS = [-1.05, 1.05].map((x) => [x, 1.75, 0.56, 0.13, 0.2])

export function Kiosk() {
  const geometry = useModel('Kiosco')
  const { kiosk } = useT()
  const sign = useMemo(
    () => signs([{ text: kiosk, bg: P.ink, fg: P.cream, w: 1.6, h: 0.36, at: [0, 2.94, 0.065] }]),
    [kiosk]
  )
  const palta = useMemo(paltaGeometry, [])
  const n = useStore((s) => s.found.paltas.length)
  const ref = useRef()
  const crate = useRef()
  const y = useMemo(() => sampleHeight(KIOSK.x, KIOSK.z), [])

  useEffect(() => {
    for (let i = 0; i < PALTAS; i++) {
      _o.position.set(-0.8 + (i % 4) * 0.32, 1.08, 0.08 + Math.floor(i / 4) * 0.25)
      _o.rotation.set(-0.9, (i * 2.1) % 0.7, 0)
      _o.scale.setScalar(0.42)
      _o.updateMatrix()
      crate.current.setMatrixAt(i, _o.matrix)
    }
    crate.current.count = n
    crate.current.instanceMatrix.needsUpdate = true
  }, [n])

  useEffect(
    () =>
      addThing('kiosk', {
        pos: KIOSK,
        r: 3.2,
        // Con todas juntadas ya no queda nada que buscar.
        state: () => (useStore.getState().found.paltas.length >= PALTAS || hint.t < hint.dur ? null : ''),
        act: () => {
          hint.t = 0
          doorbell()
        },
      }),
    []
  )
  useFrame((state) => {
    ref.current.scale.setScalar(revealFactor(state.clock.elapsedTime, Math.hypot(KIOSK.x, KIOSK.z)))
  })

  return (
    <group ref={ref} position={[KIOSK.x, y, KIOSK.z]} rotation={[0, KIOSK.turn, 0]} scale={0}>
      <mesh geometry={geometry} material={MATTE} castShadow receiveShadow />
      <mesh geometry={sign.geometry} material={sign.material} />
      <instancedMesh ref={crate} args={[palta, MATTE, PALTAS]} frustumCulled={false} />
      <Windows items={LAMPS} />
    </group>
  )
}
