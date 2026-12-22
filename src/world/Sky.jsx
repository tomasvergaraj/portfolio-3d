import React, { useMemo } from 'react'
import * as THREE from 'three'
import { worldState } from './worldState'

// Domo de cielo con gradiente vertical (cenit → horizonte). Reemplaza al color
// plano del fondo y da profundidad atmosférica sin depender del HDRI del CDN.
// Es un ShaderMaterial propio, así que la niebla de la escena no lo afecta:
// el horizonte queda claro y los objetos lejanos funden hacia él.
// Los colores vienen de worldState (hora del día); de noche aparecen las estrellas.
export function Sky({ exponent = 0.62 }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: worldState.top },
          uHorizon: { value: worldState.horizon },
          uNight: worldState.nightUniform,
          uExponent: { value: exponent },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldPosition;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPosition = wp.xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uHorizon;
          uniform float uExponent;
          uniform float uNight;
          varying vec3 vWorldPosition;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          void main() {
            vec3 dir = normalize(vWorldPosition);
            float h = dir.y;
            float t = pow(clamp(h, 0.0, 1.0), uExponent);
            vec3 col = mix(uHorizon, uTop, t);
            if (uNight > 0.3 && h > 0.0) {
              vec3 cell = floor(dir * 90.0);
              float seed = hash(cell);
              float d = length(fract(dir * 90.0) - 0.5);
              float star = step(0.985, seed) * smoothstep(0.35, 0.0, d) * smoothstep(0.02, 0.25, h);
              col += star * smoothstep(0.3, 1.0, uNight) * (0.5 + 0.7 * hash(cell + 7.0));
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [exponent]
  )

  return (
    <mesh material={material} scale={200} frustumCulled={false}>
      <sphereGeometry args={[1, 32, 16]} />
    </mesh>
  )
}
