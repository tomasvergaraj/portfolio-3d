import React, { useLayoutEffect, useMemo } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { PetGroup, usePet } from './usePet'

// "Chanel": una gata que deambula por la isla con su animación de caminar real.
// Mismo comportamiento errante que Pascual y Bruna: elige destinos al azar, camina
// hacia ellos y al llegar descansa, repitiendo. Respira en reposo (escala no
// uniforme sutil). Al pasar el mouse muestra su nombre; al hacer clic la cámara
// hace zoom hacia ella.
//
// El modelo viene de un FBX de Meshy (mismo pipeline Unreal que la perra). Se
// convirtió a GLB y se comprimió (scripts/convert-chanel → optimize-avatar →
// retex-chanel → public/chanel-v2.glb). La textura base son SUS COLORES
// ORIGINALES (atigrados) horneados como PNG SIN PÉRDIDA a 1536: el JPEG metía
// bloques 8x8 ("colores cuadrados") sobre el pelaje camo de alta frecuencia, y
// bajar la resolución/aplanar el manto lo empeoraba. Como la perra, el clip
// "Unreal Take" trae pistas de ESCALA en los
// huesos (Hips con escala constante) que ENCOGEN al animar → se eliminan abajo y
// la marcha se conserva (traslación + rotación).
// Nombre versionado (-v3): fuerza recarga del asset (useGLTF y el navegador
// cachean por URL; al cambiar la textura, el archivo viejo quedaba en caché).
// v4 = color base GRADUADO hacia la gata real (tabby marrón cálida con marcas
// oscuras): scripts/make-chanel-tabby (warm + saturación + contraste + rolloff de
// altas luces) sobre el atlas suavizado. (El patrón es camo de Meshy, no rayas
// clásicas: es lo más cercano sin repintar la textura a mano.)
// v5 = la misma malla decimada de 145K a 11K triángulos (scripts/simplify-skinned).
const URL = '/chanel-v5.glb'
// Mapas de detalle de Meshy (normal + rugosidad): SIN ellos, los parches del
// color base se ven planos y "cuadrados"; CON ellos el pelaje recupera el detalle
// orgánico (pelo) del modelo original. Se aplican en runtime sobre las UVs del GLB.
const NORMAL_URL = '/chanel_normal.webp'
const ROUGH_URL = '/chanel_rough.webp'
// El bbox de bind incluye la cola levantada → infla el alto. TARGET_H ajusta el
// tamaño en el mundo (la gata es algo más pequeña que la perra y que Pascual).
const TARGET_H = 1.05 // alto objetivo de la gata (auto-escala desde el bbox de bind)

// El sol cálido del mundo (intensity 1.7) + el bloom (umbral 0.68) quemaban los
// parches CLAROS de su pelaje atigrado → se veía "disparejo"/amarillo en el mundo
// (aunque en luz neutra está bien). Atenuamos el albedo para que el patrón original
// se lea sin quemarse, como en la textura original.
const ALBEDO = 0.6 // multiplicador de color del manto (1 = textura tal cual)

// Carácter (ver usePet): paso de gato, algo más calmo que la perra.
const PET = {
  kind: 'cat',
  speed: 1.9,
  animSpeed: 1.1,
  wander: [4, 16],
  arrive: 0.6,
  turn: 7.7,
  pause: [1.6, 4.8],
  breathing: [0.04, 2.0],
}

export function Chanel({ reducedMotion }) {
  // Una sola instancia: escena directa (clonar un skinned mesh rompe el esqueleto).
  const { scene, animations } = useGLTF(URL)
  // Quita las pistas de escala del clip (encogían a la gata al caminar); conserva
  // traslación y rotación, que dan la marcha.
  const clips = useMemo(
    () =>
      animations.map((c) => {
        const cl = c.clone()
        cl.tracks = cl.tracks.filter((t) => !t.name.endsWith('.scale'))
        return cl
      }),
    [animations]
  )
  const [normalTex, roughTex] = useTexture([NORMAL_URL, ROUGH_URL])

  // Auto-ajuste: escala a TARGET_H y apoya las patas en el suelo (bbox de bind).
  const { scale, lift } = useMemo(() => {
    scene.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(scene)
    const size = new THREE.Vector3()
    box.getSize(size)
    const s = TARGET_H / (size.y || 1)
    return { scale: s, lift: -box.min.y }
  }, [scene])

  useLayoutEffect(() => {
    // Los mapas se aplican sobre las UVs del GLB (convención glTF → flipY=false) y
    // en espacio lineal (no son color). El normal da el relieve del pelo; el de
    // rugosidad rompe el brillo en clústers, devolviendo el aspecto orgánico.
    for (const t of [normalTex, roughTex]) {
      t.flipY = false
      t.colorSpace = THREE.NoColorSpace
      t.needsUpdate = true
    }
    scene.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true
        o.receiveShadow = false
        o.frustumCulled = false
        // Color base ya horneado en el GLB; le sumamos normal + rugosidad de Meshy
        // para el detalle de pelo (sin ellos se ve plano/"cuadrado"). Clonamos el
        // material para no tocar la caché de useGLTF.
        if (o.material) {
          o.material = o.material.clone()
          o.material.metalness = 0
          o.material.roughness = 1
          o.material.roughnessMap = roughTex
          o.material.normalMap = normalTex
          o.material.normalScale = new THREE.Vector2(0.7, 0.7)
          o.material.color.setScalar(ALBEDO) // atenúa para no quemarse bajo el sol
          o.material.needsUpdate = true
        }
      }
    })
  }, [scene, normalTex, roughTex])

  const pet = usePet('chanel', clips, { ...PET, reducedMotion })

  return (
    <PetGroup id="chanel" name="Chanel" pet={pet}>
      <group scale={scale}>
        <primitive object={scene} position={[0, lift, 0]} />
      </group>
    </PetGroup>
  )
}
