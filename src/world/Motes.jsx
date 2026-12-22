import React, { useLayoutEffect, useRef } from 'react'
import { Sparkles } from '@react-three/drei'

// Motas de luz que flotan. El shader original de drei calcula el brillo como
// 0.05 / distancia al centro: en el píxel central da infinito y el bloom lo expandía
// a un destello blanco de pantalla completa (intermitente). Hacia el borde, además,
// daba valores negativos. Aquí se acota a 0–1.
const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vOpacity;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float strength = clamp(0.05 / max(d, 0.04) - 0.1, 0.0, 1.0);
    gl_FragColor = vec4(vColor, strength * vOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function Motes(props) {
  const ref = useRef()
  useLayoutEffect(() => {
    ref.current.material.fragmentShader = FRAGMENT
    ref.current.material.needsUpdate = true
  }, [])
  return <Sparkles ref={ref} {...props} />
}
