import React, { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { playerPos } from './playerState'
import { useStore } from '../store'
import { TIERS } from './Quality'
import {
  EffectComposer,
  DepthOfField,
  Bloom,
  Vignette,
  BrightnessContrast,
  HueSaturation,
  SMAA,
  ToneMapping,
} from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

// Postproceso: SMAA suaviza bordes (el Canvas va sin antialias), el bloom prende sobre
// lo que emite luz, el tone mapping cuida las luces altas y un gradeo leve con viñeta
// suave cierra la imagen.
// Con un panel o menú a pantalla completa, el mundo queda detrás de un desenfoque:
// se dibuja lo justo para que la cámara llegue a la estación y después se conserva
// el último cuadro. Así el panel se desplaza sin competir con la escena.
const FREEZE_AFTER = 1.6 // s de simulación

export function Effects() {
  const { dof, smaa } = TIERS[useStore((s) => s.quality)]
  const composer = useRef()
  const freeze = useRef({ t: 0, w: 0, h: 0 })

  // Punto de foco del DoF: sigue al avatar (su torso) cada frame, así el foco se
  // mantiene en el sujeto en seguimiento, en la órbita en reposo y al acercarse a
  // una estación, en vez de quedar clavado a una distancia fija.
  const focus = useRef(new THREE.Vector3(0, 1.3, 6))
  useFrame((_, dt) => {
    focus.current.set(playerPos.x, playerPos.y + 0.8, playerPos.z)
    const { active, coversOpen, ready } = useStore.getState()
    const covered = ready && (active !== null || coversOpen > 0)
    freeze.current.t = covered ? freeze.current.t + Math.min(dt, 0.05) : 0
  })
  useLayoutEffect(() => {
    const c = composer.current
    const render = c.render.bind(c)
    c.render = (dt) => {
      const { width, height } = c.getRenderer().domElement
      const f = freeze.current
      // Un cambio de tamaño borra el lienzo: en ese caso hay que redibujar igual.
      if (f.t > FREEZE_AFTER && f.w === width && f.h === height) return
      f.w = width
      f.h = height
      render(dt)
    }
    return () => {
      c.render = render
    }
  }, [])
  return (
    <EffectComposer ref={composer} disableNormalPass multisampling={0}>
      {/* Profundidad de campo MUY sutil: rango de foco amplio para que el avatar y
          casi toda la isla queden nítidos; solo el agua/horizonte lejano y el primer
          plano muy cercano se suavizan apenas. Desenfoque bajo para no "emborronar"
          al personaje. */}
      {dof && <DepthOfField target={focus.current} worldFocusRange={34} bokehScale={1.0} />}
      {smaa && <SMAA />}
      {/* Umbral sobre 1: solo brilla lo que emite luz, no una pared blanca al sol. */}
      <Bloom intensity={0.7} luminanceThreshold={1} luminanceSmoothing={0.25} mipmapBlur radius={0.7} />
      {/* El compositor desactiva el tone mapping del renderer: sin este efecto, todo lo
          que pasa de 1 se corta de golpe. NEUTRAL comprime solo las luces altas y
          respeta los colores de la paleta (AgX y ACES los lavan o los viran). */}
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <BrightnessContrast brightness={0} contrast={0.06} />
      <HueSaturation saturation={0.04} hue={0} />
      <Vignette offset={0.3} darkness={0.42} eskil={false} />
    </EffectComposer>
  )
}
