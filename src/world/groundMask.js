import * as THREE from 'three'
import { obstacles, obstaclesVersion } from './obstacles'
import { STATIONS } from '../data/stations'

// Sombra de contacto y luz de los faroles sobre el suelo. La sombra va en UNA textura
// que cubre la isla vista desde arriba (oclusión alrededor de cada objeto sólido). El
// pasto y los caminos la leen por posición, así sigue el relieve sin mallas ni draw
// calls extra. Se pinta sola a partir del registro de obstáculos. La luz de los faroles
// se calcula aparte, en el shader, porque cada uno se enciende por su cuenta.
const SIZE = 1024
const SPAN = 56 // u de mundo que cubre

let texture = null
let painted = -1

// Un farol por estación: x, z e intensidad (la escribe Lanterns).
const LAMP_R = 4.2 // radio que ilumina
export const lampLights = STATIONS.map(() => new THREE.Vector3())

function blob(g, x, z, r, color, strength, core) {
  const k = SIZE / SPAN
  const px = (x + SPAN / 2) * k
  const pz = (z + SPAN / 2) * k
  const grad = g.createRadialGradient(px, pz, 0, px, pz, r * k)
  for (const [at, f] of [[0, 1], [core, 1], [core + (1 - core) * 0.35, 0.55], [core + (1 - core) * 0.7, 0.16], [1, 0]]) {
    grad.addColorStop(at, `rgba(${color},${strength * f})`)
  }
  g.fillStyle = grad
  g.fillRect(px - r * k, pz - r * k, 2 * r * k, 2 * r * k)
}

function maskTexture() {
  if (!texture) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIZE
    texture = new THREE.CanvasTexture(canvas)
    texture.flipY = false
    texture.anisotropy = 4
  }
  return texture
}

// Repinta si cambió el registro.
export function updateGroundMask() {
  if (painted === obstaclesVersion()) return
  painted = obstaclesVersion()
  const tex = maskTexture()
  const g = tex.image.getContext('2d')
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = '#000'
  g.fillRect(0, 0, SIZE, SIZE)
  g.globalCompositeOperation = 'lighter'
  for (const o of obstacles()) {
    if (o.net) continue
    const r = o.r + 0.75
    blob(g, o.x, o.z, r, '255,0,0', 0.85, (o.r * 0.8) / r)
    if (o.canopy) blob(g, o.x, o.z, o.canopy, '255,0,0', 0.3, 0.2)
  }
  tex.needsUpdate = true
}

// Hace que un material estándar lea la máscara.
export function groundShaded(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGround = { value: maskTexture() }
    shader.uniforms.uLamps = { value: lampLights }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGroundUv;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 groundPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          groundPos = instanceMatrix * groundPos;
        #endif
        vGroundUv = (modelMatrix * groundPos).xz / ${SPAN.toFixed(1)} + 0.5;`
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vGroundUv;\nuniform sampler2D uGround;\nuniform vec3 uLamps[${lampLights.length}];`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 groundMask = texture2D(uGround, vGroundUv).rgb;
        vec3 groundBase = diffuseColor.rgb;
        diffuseColor.rgb *= 1.0 - 0.62 * groundMask.r;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float lampGlow = 0.0;
        for (int i = 0; i < ${lampLights.length}; i++) {
          float q = 1.0 - min(distance((vGroundUv - 0.5) * ${SPAN.toFixed(1)}, uLamps[i].xy) / ${LAMP_R.toFixed(1)}, 1.0);
          lampGlow += q * sqrt(q) * uLamps[i].z;
        }
        totalEmissiveRadiance += mix(groundBase, vec3(0.42), 0.45) * vec3(1.0, 0.6, 0.27) * lampGlow * 1.35;`
      )
  }
  material.customProgramCacheKey = () => 'ground'
  return material
}
