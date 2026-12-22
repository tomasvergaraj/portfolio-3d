import React, { useLayoutEffect, useMemo } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { PetGroup, usePet } from './usePet'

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

// Carácter (ver usePet): trote de perro, algo más vivo que el de los gatos.
const PET = {
  kind: 'dog',
  speed: 2.7, // u/s
  animSpeed: 1.25, // velocidad del clip de caminar
  wander: [5, 17], // a qué distancia del centro pasea
  arrive: 0.7,
  turn: 9, // rapidez de giro (1/s)
  pause: [1.2, 4], // s de descanso
  breathing: [0.045, 1.8], // amplitud y ritmo
  face: -Math.PI / 2,
}

export function Bruna({ reducedMotion }) {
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
  const furTex = useTexture(FUR_TEX)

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

  const pet = usePet('bruna', clips, { ...PET, reducedMotion })

  return (
    <PetGroup id="bruna" name="Bruna" pet={pet}>
      <group scale={SCALE} rotation={[0, FACE_OFFSET, 0]}>
        <primitive object={scene} />
      </group>
    </PetGroup>
  )
}
