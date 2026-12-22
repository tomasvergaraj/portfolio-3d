// Genera public/og-isla.jpg (1200×630), la imagen que sale al compartir el enlace:
// la isla con el nombre y el rol encima. Con el sitio corriendo (npm run dev):
//
//   node scripts/og.mjs [http://localhost:5173]
import { chromium } from 'playwright'
import { PROFILE } from '../src/data/profile.js'

const url = process.argv[2] || 'http://localhost:5173'
const { name, role, pitch } = PROFILE.es
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined, // por si Playwright no trae el suyo
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', locale: 'es-CL' })
await page.goto(`${url}/?hora=11`)
await page.waitForFunction(() => window.__store?.getState().ready, null, { timeout: 45000, polling: 200 })
await page.locator('.cover-go').click()
await page.waitForTimeout(5000)
await page.evaluate(() => {
  // Encuadre propio: la isla cargada a la derecha, para dejar espacio al texto.
  const gl = window.__gl
  const render = gl.render.bind(gl)
  gl.render = (scene, camera) => {
    if (camera.isPerspectiveCamera && scene.isScene) {
      camera.position.set(1, 13.5, 33)
      camera.lookAt(1, 2.2, 0)
      camera.setViewOffset(1200, 630, -235, 0, 1200, 630)
      camera.updateMatrixWorld()
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
    }
    return render(scene, camera)
  }
})
await page.addStyleTag({
  content: `#root > *:not(:has(canvas)), .tag { display: none !important }
  .og { position: fixed; inset: 0; z-index: 99; display: flex; flex-direction: column; justify-content: center; padding: 0 64px;
    background: linear-gradient(90deg, #fbf8f2 0%, #fbf8f2f5 26%, #fbf8f2b0 38%, #fbf8f200 52%); }
  .og h1 { font: 700 82px/0.98 'Space Grotesk'; letter-spacing: -0.03em; color: #17202e; margin: 0; width: 400px }
  .og b { font: 600 32px 'Space Grotesk'; color: #2f6bff; margin: 22px 0 12px }
  .og p { font: 400 22px/1.5 Inter, system-ui; color: #46505e; margin: 0; width: 400px }`,
})
await page.evaluate(([n, r, t]) => {
  const el = document.createElement('div')
  el.className = 'og'
  for (const [tag, text] of [['h1', n], ['b', r], ['p', t]]) el.appendChild(document.createElement(tag)).textContent = text
  document.body.appendChild(el)
}, [name, role, pitch])
await page.waitForTimeout(2500)
await page.screenshot({ path: 'public/og-isla.jpg', type: 'jpeg', quality: 86 })
await browser.close()
