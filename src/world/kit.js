import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Constructor de props: junta piezas simples, cada una con su color, en UNA
// geometría para el material MATTE. Un monumento completo cuesta un draw call.
const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _c = new THREE.Color()

export function kit() {
  const parts = []
  const api = {
    // `at` es el centro de la base de la pieza; `rot` gira en torno a ese punto.
    add(geometry, color, at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry
      _m.compose(
        new THREE.Vector3(...at),
        _q.setFromEuler(_e.set(...rot)),
        new THREE.Vector3(...scale)
      )
      g.applyMatrix4(_m)
      g.deleteAttribute('uv')
      const n = g.attributes.position.count
      const colors = new Float32Array(n * 3)
      _c.set(color)
      for (let i = 0; i < n; i++) _c.toArray(colors, i * 3)
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      parts.push(g)
      return api
    },
    box: (w, h, d, color, at, rot) =>
      api.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, at, rot),
    cyl: (top, bottom, h, sides, color, at, rot) =>
      api.add(new THREE.CylinderGeometry(top, bottom, h, sides).translate(0, h / 2, 0), color, at, rot),
    ball: (r, color, at, scale, rot) =>
      api.add(new THREE.IcosahedronGeometry(r, 1), color, at, rot, scale),
    build() {
      const g = mergeGeometries(parts)
      g.computeVertexNormals()
      g.computeBoundingSphere()
      return g
    },
  }
  return api
}

// Rótulos: dibuja cada texto en una fila de una misma textura y devuelve las placas
// unidas en una geometría. `items`: [{ text, bg, fg, w, h, at, rotY }].
const ROW_W = 512
const ROW_H = 128

export function signs(items) {
  const canvas = document.createElement('canvas')
  canvas.width = ROW_W
  canvas.height = ROW_H * items.length
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8

  const draw = () => {
    const g = canvas.getContext('2d')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    items.forEach(({ text, bg, fg, w, h }, i) => {
      g.fillStyle = bg
      g.fillRect(0, i * ROW_H, ROW_W, ROW_H)
      // La placa no tiene la proporción de la fila: se compensa para no deformar.
      const squash = ROW_W / ROW_H / (w / h)
      let size = 76
      g.font = `600 ${size}px "Space Grotesk", system-ui, sans-serif`
      const wide = g.measureText(text).width * squash
      if (wide > ROW_W * 0.88) size *= (ROW_W * 0.88) / wide
      g.font = `600 ${size}px "Space Grotesk", system-ui, sans-serif`
      g.fillStyle = fg
      g.save()
      g.translate(ROW_W / 2, (i + 0.53) * ROW_H)
      g.scale(squash, 1)
      g.fillText(text, 0, 0)
      g.restore()
    })
    texture.needsUpdate = true
  }
  draw()
  // La tipografía puede llegar después que el mundo.
  document.fonts?.load('600 76px "Space Grotesk"').then(draw, () => {})

  const geometry = mergeGeometries(
    items.map(({ w, h, at, rotY = 0 }, i) => {
      const p = new THREE.PlaneGeometry(w, h)
      const uv = p.attributes.uv
      for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / items.length)
      return p.rotateY(rotY).translate(...at)
    })
  )
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 })
  return { geometry, material }
}
