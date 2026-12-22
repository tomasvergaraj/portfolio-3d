import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

// Monumentos, casa, fuente y kiosco: un solo archivo modelado en Blender por
// scripts/blender/monumentos.py, con el color y la sombra de contacto en los vértices.
// Cada pieza es una malla para el material MATTE.
export const MODELS_URL = '/monumentos.glb'
useGLTF.preload(MODELS_URL)

const cache = new WeakMap()

// Geometría de una pieza: 'Casa', 'Fuente', 'Escritorio', 'Taller', 'Brazo', 'Modulo',
// 'Torre' o 'Kiosco'. El archivo guarda enteros con la escala en el nodo; aquí se
// aplica esa escala, para trabajar en unidades del mundo.
export function useModel(name) {
  const { nodes } = useGLTF(MODELS_URL)
  return useMemo(() => {
    const node = nodes[name]
    let g = cache.get(node)
    if (!g) {
      node.updateWorldMatrix(true, false)
      const src = node.geometry.attributes.position
      const pos = new Float32Array(src.count * 3)
      const v = new THREE.Vector3()
      for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix4(node.matrixWorld).toArray(pos, i * 3)
      g = new THREE.BufferGeometry()
      g.setIndex(node.geometry.index)
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.setAttribute('color', node.geometry.attributes.color)
      g.computeVertexNormals()
      cache.set(node, g)
    }
    return g
  }, [nodes, name])
}
