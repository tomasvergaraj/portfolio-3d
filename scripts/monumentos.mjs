// Genera public/monumentos.glb: corre scripts/blender/monumentos.py y comprime el
// resultado con meshopt.
//
//   PYTHON=/ruta/python node scripts/monumentos.mjs
//
// Ese Python necesita Blender como módulo: python3 -m venv v && v/bin/pip install bpy
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
})
const dir = mkdtempSync(join(tmpdir(), 'monumentos-'))
const raw = join(dir, 'raw.glb')
mkdirSync(join(dir, 'src'))
copyFileSync('modelos-originales/House.glb', join(dir, 'src/House.glb'))
copyFileSync('modelos-originales/Fountain.obj', join(dir, 'src/Fountain.obj'))
console.log(
  execFileSync(process.env.PYTHON || 'python3', ['scripts/blender/monumentos.py', join(dir, 'src'), raw], { encoding: 'utf8' })
    .split('\n')
    .filter((l) => /triángulos|\[/.test(l))
    .join('\n')
)
const doc = await io.read(raw)
await doc.transform(weld(), dedup(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizeColor: 12 }))
await io.write('public/monumentos.glb', doc)
console.log('public/monumentos.glb', Math.round(statSync('public/monumentos.glb').size / 1024), 'KB')
