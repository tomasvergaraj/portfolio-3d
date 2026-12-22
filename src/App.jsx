import React, { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import { Scene } from './world/Scene'
import { TIERS } from './world/Quality'
import { Cover } from './ui/Cover'
import { Hud } from './ui/Hud'
import { Joystick } from './ui/Joystick'
import { StationPanel } from './ui/StationPanel'
import { Notification } from './ui/Notification'
import { Achievement } from './ui/Achievement'
import { TOUCH, useMedia } from './ui/useMedia'
import { useKeyboard } from './controls/useKeyboard'
import { useKonami } from './controls/useKonami'
import { useDeepLinks } from './useDeepLinks'
import { fanfare } from './audio/sound'
import { useStore } from './store'

// Sin WebGL 2 no hay isla, pero la portada y las secciones funcionan igual.
function hasWebgl() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

export default function App() {
  useKeyboard()
  useDeepLinks()
  // Easter egg: el código Konami suelta una ráfaga de confeti + fanfarria.
  useKonami(() => {
    useStore.getState().celebrate()
    fanfare()
  })
  const reduce = useReducedMotion()
  const [webgl] = useState(hasWebgl)
  const unlocked = useStore((s) => s.unlocked)
  const quality = useStore((s) => s.quality)
  const touch = useMedia(TOUCH)

  // Logro completado: aviso (ui/Achievement.jsx), confeti y fanfarria.
  useEffect(() => {
    if (!unlocked) return
    useStore.getState().celebrate()
    fanfare()
  }, [unlocked])

  // Muestra los controles táctiles (joystick) o los de teclado; ver styles.css.
  useEffect(() => {
    document.body.classList.toggle('has-touch', touch)
  }, [touch])

  return (
    <>
      {webgl && (
        <Canvas
          aria-hidden="true"
          shadows="soft"
          dpr={TIERS[quality].dpr}
          camera={{ position: [0, 12.5, 22], fov: 42, near: 0.1, far: 260 }}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          onPointerMissed={() => useStore.getState().clearFocusPet()}
        >
          <Suspense fallback={null}>
            <Scene reducedMotion={reduce} />
          </Suspense>
        </Canvas>
      )}

      <Cover webgl={webgl} />
      <Hud webgl={webgl} />
      <StationPanel />
      <Joystick />
      <Notification />
      <Achievement />
    </>
  )
}
