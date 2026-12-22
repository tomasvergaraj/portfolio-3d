import React, { Suspense, useRef, useEffect } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { Island } from './Island'
import { Paving } from './Paving'
import { Horizon } from './Horizon'
import { Instance } from './props'
import { ModelBoundary } from './ModelBoundary'
import { Sky } from './Sky'
import { Water } from './Water'
import { FountainSpray } from './FountainSpray'
import { Scenery } from './Scenery'
import { Player } from './Player'
import { FootTrail } from './FootTrail'
import { Motes } from './Motes'
import { MoveMarker } from './MoveMarker'
import { AudioReactor } from './AudioReactor'
import { Pascual } from './Pascual'
import { Bruna } from './Bruna'
import { Chanel } from './Chanel'
import { StationMarker } from './StationMarker'
import { Effects } from './Effects'
import { Leaves, DayNight, Butterflies, Fireflies, Birds } from './Ambiance'
import { Lanterns } from './Lanterns'
import { Confetti } from './Confetti'
import { Ball } from './Ball'
import { Paltas } from './Paltas'
import { Hearts } from './Hearts'
import { Dust } from './Dust'
import { Essentials, ENV_URL, FOUNTAIN_URL } from './Essentials'
import { AdaptiveQuality, TIERS } from './Quality'
import { beginReveal } from './reveal'
import { useStore } from '../store'
import { STATIONS, stationPosition } from '../data/stations'

export function Scene({ reducedMotion = false }) {
  const keyLight = useRef()
  const hemi = useRef()
  // En dev exponemos el renderer para medir draw calls/triángulos (perf).
  const { gl } = useThree()
  useEffect(() => {
    if (import.meta.env?.DEV && typeof window !== 'undefined') window.__gl = gl
  }, [gl])
  const { shadow } = TIERS[useStore((s) => s.quality)]
  // El mapa de sombras no cambia de tamaño solo: hay que descartar el anterior.
  useEffect(() => {
    const s = keyLight.current.shadow
    s.map?.dispose()
    s.map = null
  }, [shadow])
  // Las mascotas empiezan a descargarse cuando lo esencial ya llegó, para no
  // competir por la conexión.
  const petsIn = useStore((s) => s.progress >= 100 || s.ready)
  // Arranca el reveal de entrada cuando el mundo queda listo (los props brotan).
  useFrame((state) => {
    if (useStore.getState().ready) beginReveal(state.clock.elapsedTime)
  })
  return (
    <>
      {/* Domo de cielo con gradiente (cenit → horizonte) y niebla afinada al
          horizonte para que isla y agua fundan suavemente en la distancia. */}
      <color attach="background" args={['#dbeaf3']} />
      <Sky />
      <fog attach="fog" args={['#dbeaf3', 70, 165]} />

      {/* Iluminación analítica con dirección y temperatura: funciona aunque el
          HDRI no cargue. Key cálida (sol) + relleno frío opuesto que modela las
          formas low-poly; ambiente bajo para conservar contraste. */}
      <hemisphereLight ref={hemi} args={['#dbeaf3', '#a4bf86', 0.72]} />
      <directionalLight
        ref={keyLight}
        position={[16, 13, 7]}
        intensity={1.7}
        color="#fff1d4"
        castShadow
        shadow-mapSize={[shadow, shadow]}
        shadow-bias={-0.0005}
        shadow-camera-near={1}
        shadow-camera-far={82}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
      />
      {/* Relleno frío desde el lado opuesto: separa las siluetas del fondo */}
      <directionalLight position={[-12, 9, -10]} intensity={0.3} color="#dbe4f2" />

      {/* Iluminación basada en imagen para reflejos suaves. El HDRI se sirve desde
          public/ (no de un CDN) y va dentro del boundary: si no carga, la escena
          sigue con sus luces analíticas en vez de caerse la app completa. */}
      <ModelBoundary fallback={null}>
        <Suspense fallback={null}>
          <Environment files={ENV_URL} />
        </Suspense>
      </ModelBoundary>

      {/* Informa al loader cuándo está listo lo esencial del mundo */}
      <Essentials />

      <Island />

      <Paving />
      <Horizon />

      {/* Fuente en el centro de la plaza, con su chorro de agua */}
      <ModelBoundary fallback={null}>
        <Suspense fallback={null}>
          <Instance url={FOUNTAIN_URL} position={[0, 0, 0]} targetH={2.6} />
        </Suspense>
      </ModelBoundary>
      <FountainSpray position={[0, 0, 0]} reducedMotion={reducedMotion} />

      {/* La sombra de contacto de lo que está quieto va pintada en el suelo
          (groundMask). Las figuras que se mueven usan solo la sombra direccional: un
          charco que las siguiera se veía como una mancha. */}

      <Water animate={!reducedMotion} />
      <Scenery />

      {STATIONS.map((st) => (
        <StationMarker key={st.id} station={st} position={stationPosition(st.angle)} reducedMotion={reducedMotion} />
      ))}

      <Player reducedMotion={reducedMotion} />
      <FootTrail reducedMotion={reducedMotion} />
      <MoveMarker reducedMotion={reducedMotion} />
      <AudioReactor />

      {/* Mascotas que deambulan por la isla: Pascual (gato), Bruna (perra) y
          Chanel (gata) */}
      {petsIn &&
        [Pascual, Bruna, Chanel].map((Pet, i) => (
          <ModelBoundary key={i} fallback={null}>
            <Suspense fallback={null}>
              <Pet reducedMotion={reducedMotion} />
            </Suspense>
          </ModelBoundary>
        ))}
      <Dust />

      {/* Motas que flotan en el aire y captan la luz: dan vida y un aire cálido
          al mundo. Se congelan con prefers-reduced-motion. */}
      <Motes
        count={42}
        scale={[44, 12, 44]}
        position={[0, 6, 0]}
        size={3}
        speed={reducedMotion ? 0 : 0.35}
        opacity={0.5}
        color="#fff3d6"
      />

      {/* Hojas que caen y ciclo de luz suave (día/noche) */}
      <Leaves reducedMotion={reducedMotion} />
      <DayNight keyRef={keyLight} hemiRef={hemi} reducedMotion={reducedMotion} />

      {/* Faroles de la plaza: encienden con el atardecer (cohesión con el ciclo
          día/noche, las luciérnagas y la hora dorada). Los postes son escenografía
          siempre; la luz cálida sube con `dusk`. */}
      <Lanterns />

      {/* Para jugar: pelota y arco, paltas escondidas y los corazones de las mascotas */}
      <Ball />
      <Paltas reducedMotion={reducedMotion} />
      <Hearts />

      {/* Confeti (logros, goles y el código Konami): inactivo salvo durante la ráfaga */}
      <Confetti />

      {/* Criaturas ambientales (se ocultan con reduced-motion) */}
      {!reducedMotion && (
        <>
          <Butterflies />
          <Fireflies />
          <Birds />
        </>
      )}

      <Effects />
      <AdaptiveQuality />
    </>
  )
}
