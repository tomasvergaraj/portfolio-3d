// Convierte una imagen a WebP, opcionalmente más chica.
//
// Uso:
//   npm i --no-save sharp
//   node scripts/to-webp.mjs <entrada> <salida.webp> [ladoMáximo] [calidad]
import sharp from 'sharp'
import { statSync } from 'node:fs'

const [IN, OUT, SIDE = 4096, Q = 90] = process.argv.slice(2)
if (!IN || !OUT) {
  console.error('Uso: node scripts/to-webp.mjs <entrada> <salida.webp> [ladoMáximo] [calidad]')
  process.exit(1)
}
const side = Number(SIDE)
await sharp(IN)
  .resize(side, side, { fit: 'inside', withoutEnlargement: true })
  .webp({ quality: Number(Q), smartSubsample: true, effort: 6 })
  .toFile(OUT)
console.log(`${IN} (${statSync(IN).size}) -> ${OUT} (${statSync(OUT).size} bytes)`)
