import * as THREE from 'three'

// Une las piezas de un modelo SIN esqueleto en la menor cantidad de mallas posible:
// una por tipo de material, con el color de cada pieza horneado en los vértices.
// Cada malla cuesta un draw call (dos si proyecta sombra), y varios modelos traen
// decenas de piezas diminutas: el computador de Proyectos son 83 mallas para 1.052
// triángulos. El resultado se ve igual.
//
// La geometría se une una sola vez por modelo de origen y se comparte entre todas
// sus instancias (árboles, rocas…).
const cache = new WeakMap()
const _v = new THREE.Vector3()
const _c = new THREE.Color()
const _n = new THREE.Matrix3()

// Dos piezas se pueden unir si su material solo difiere en el color.
const signature = (m, flat) =>
  [
    m.type, flat, m.map?.uuid, m.normalMap?.uuid, m.emissiveMap?.uuid,
    m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness,
    m.shininess, m.specular?.getHex(), m.transparent, m.opacity, m.alphaTest,
    m.side, m.toneMapped, m.depthWrite,
  ].join('|')

function build(source) {
  source.updateMatrixWorld(true)
  const buckets = new Map()

  source.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry
    const { position, normal, uv, color } = g.attributes
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    const total = g.index ? g.index.count : position.count
    const groups = Array.isArray(o.material) ? g.groups : [{ start: 0, count: total, materialIndex: 0 }]
    const mirrored = o.matrixWorld.determinant() < 0
    _n.getNormalMatrix(o.matrixWorld)

    for (const { start, count, materialIndex } of groups) {
      const m = mats[materialIndex]
      if (!m) continue
      const flat = !!m.flatShading || !normal
      const key = signature(m, flat)
      let b = buckets.get(key)
      if (!b) buckets.set(key, (b = { m, flat, pos: [], nor: [], uv: [], col: [], idx: [] }))

      const remap = new Map()
      const end = Math.min(start + count, total)
      for (let i = start; i + 2 < end; i += 3) {
        for (const k of mirrored ? [0, 2, 1] : [0, 1, 2]) {
          const src = g.index ? g.index.getX(i + k) : i + k
          let dst = remap.get(src)
          if (dst === undefined) {
            dst = b.pos.length / 3
            remap.set(src, dst)
            _v.fromBufferAttribute(position, src).applyMatrix4(o.matrixWorld)
            b.pos.push(_v.x, _v.y, _v.z)
            if (normal) _v.fromBufferAttribute(normal, src).applyMatrix3(_n).normalize()
            else _v.set(0, 1, 0)
            b.nor.push(_v.x, _v.y, _v.z)
            b.uv.push(uv ? uv.getX(src) : 0, uv ? uv.getY(src) : 0)
            _c.copy(m.color)
            if (m.vertexColors && color) {
              _c.r *= color.getX(src)
              _c.g *= color.getY(src)
              _c.b *= color.getZ(src)
            }
            b.col.push(_c.r, _c.g, _c.b)
          }
          b.idx.push(dst)
        }
      }
    }
  })

  return [...buckets.values()].map((b) => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3))
    if (b.m.map || b.m.normalMap || b.m.emissiveMap) {
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2))
    }
    geometry.setIndex(b.idx)
    geometry.computeBoundingSphere()
    const material = b.m.clone()
    material.color.set('#ffffff') // el color va en los vértices
    material.vertexColors = true
    material.flatShading = b.flat
    return { geometry, material }
  })
}

// Partes unidas [{ geometry, material }] de un modelo estático (con caché).
export function mergedParts(source) {
  let parts = cache.get(source)
  if (!parts) cache.set(source, (parts = build(source)))
  return parts
}
