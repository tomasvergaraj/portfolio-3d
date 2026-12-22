import React, { useLayoutEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { PetGroup, usePet } from './usePet'

// "Pascual": el gato de la isla. Lo que hace está en usePet.
const URL = '/pascual.glb'
const TARGET_H = 1.1 // alto objetivo del gato (auto-escala desde el bbox)

// Carácter (ver usePet).
const PET = {
  kind: 'cat',
  speed: 2.1,
  animSpeed: 1.1,
  wander: [4, 16],
  arrive: 0.6,
  turn: 7.7,
  pause: [1.5, 4.5],
  breathing: [0.04, 1.9],
}

export function Pascual({ reducedMotion }) {
  const { scene, animations } = useGLTF(URL)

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

  const pet = usePet('pascual', animations, { ...PET, reducedMotion })

  return (
    <PetGroup id="pascual" name="Pascual" pet={pet}>
      <group scale={scale}>
        <primitive object={scene} position={[0, lift, 0]} />
      </group>
    </PetGroup>
  )
}
