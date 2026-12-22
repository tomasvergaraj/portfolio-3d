// Aligera un GLB con esqueleto: decima la malla CONSERVANDO los pesos de skin y
// recomprime sus texturas a WebP.
//
// La decimación solo elige un subconjunto de los vértices originales (no crea ni
// mueve ninguno), así que cada vértice mantiene sus huesos, pesos, normal y UV.
// Lo que deforma a estos modelos es volver a cuantizar posiciones, y aquí no se hace.
//
// Uso:
//   npm i --no-save sharp
//   node scripts/simplify-skinned.mjs <entrada.glb> <salida.glb> <triángulos> [--tex=1024] [--q=88]
// Con 0 triángulos no toca la malla (solo recomprime texturas). Con --sin-texturas
// las quita y conserva las UV, para modelos que reciben su mapa en runtime.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { weld, dedup, prune, resample, compactPrimitive } from '@gltf-transform/functions'
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'

const [IN, OUT, TARGET] = process.argv.slice(2)
const opt = (name, def) => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? def)
const TEX = opt('tex', 1024)
const Q = opt('q', 88)
const NO_TEX = process.argv.includes('--sin-texturas')
if (!IN || !OUT || !TARGET) {
  console.error('Uso: node scripts/simplify-skinned.mjs <in.glb> <out.glb> <triángulos> [--tex=1024] [--q=88]')
  process.exit(1)
}

// Copia un atributo a Float32 (des-normalizado) para el simplificador.
function toFloat(attr) {
  const n = attr.getElementSize()
  const out = new Float32Array(attr.getCount() * n)
  const el = []
  for (let i = 0; i < attr.getCount(); i++) out.set(attr.getElement(i, el), i * n)
  return out
}

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(IN)
await doc.transform(dedup(), weld(), resample())

const prims = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
const total = prims.reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
let after = 0
for (const p of Number(TARGET) > 0 ? prims : []) {
  const pos = toFloat(p.getAttribute('POSITION'))
  const count = pos.length / 3
  // Normales y UV pesan en el error: protege silueta, sombreado y costuras.
  const nor = toFloat(p.getAttribute('NORMAL'))
  const uv = toFloat(p.getAttribute('TEXCOORD_0'))
  const attrs = new Float32Array(count * 5)
  for (let i = 0; i < count; i++) {
    attrs.set(nor.subarray(i * 3, i * 3 + 3), i * 5)
    attrs.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3)
  }
  const idx = new Uint32Array(p.getIndices().getArray())
  const want = Math.round((idx.length / 3) * (Number(TARGET) / total)) * 3
  const [out, err] = MeshoptSimplifier.simplifyWithAttributes(
    idx, pos, 3, attrs, 5, [0.4, 0.4, 0.4, 0.8, 0.8], null, want, 1, []
  )
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(out).setBuffer(p.getIndices().getBuffer()))
  compactPrimitive(p)
  after += out.length / 3
  console.log(`  malla: ${idx.length / 3} -> ${out.length / 3} tris, vértices ${count} -> ${p.getAttribute('POSITION').getCount()}, error ${err.toFixed(4)}`)
}
if (NO_TEX) for (const tex of doc.getRoot().listTextures()) tex.dispose()
await doc.transform(prune({ keepAttributes: true }))

for (const tex of doc.getRoot().listTextures()) {
  const img = await sharp(tex.getImage())
    .resize(TEX, TEX, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: Q, smartSubsample: true, effort: 6 })
    .toBuffer()
  tex.setImage(new Uint8Array(img)).setMimeType('image/webp')
}
if (doc.getRoot().listTextures().length) doc.createExtension(EXTTextureWebP).setRequired(true)
doc.createExtension(EXTMeshoptCompression).setRequired(true)
await io.write(OUT, doc)
console.log(`${IN} -> ${OUT}: ${Math.round(total)} -> ${Math.round(after || total)} triángulos`)
