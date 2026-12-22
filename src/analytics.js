import { inject, pageview } from '@vercel/analytics'
import { STATIONS } from './data/stations'
import { CONTACT } from './data/profile'
import { useStore } from './store'

// Estadísticas de Vercel (sin cookies ni datos personales). El sitio es una sola página,
// así que cada sección, proyecto o acción se informa como una ruta: /proyectos,
// /proyectos/nexo-factura, /explorar, /accion/cv… Hay que activarlas en el panel de
// Vercel (Analytics → Enable); mientras no lo estén, no se envía nada.
const visit = (path) => pageview({ path, route: path })

// Enlaces que interesa contar. Los demás externos van con su dominio.
const ACTIONS = [
  [CONTACT.cv, 'cv'],
  ['https://wa.me/', 'whatsapp'],
  ['mailto:', 'correo'],
  ['tel:', 'telefono'],
]
const actionFor = (href) => {
  const known = ACTIONS.find(([start]) => href.startsWith(start))
  if (known) return known[1]
  return /^https?:/.test(href) ? `sitio/${new URL(href).hostname.replace(/^www\./, '')}` : null
}

export const formSent = () => import.meta.env.PROD && visit('/accion/formulario')

export function startAnalytics() {
  if (!import.meta.env.PROD) return
  inject({ mode: 'production', disableAutoTrack: true })

  const pathFor = ({ active, project, entered }) => {
    const st = STATIONS.find((s) => s.id === active)
    return st ? `/${st.code}${project ? `/${project}` : ''}` : entered ? '/explorar' : '/'
  }
  // La primera vista se informa cuando la dirección ya se leyó (useDeepLinks).
  let last = null
  const send = () => {
    const path = pathFor(useStore.getState())
    if (path !== last) visit((last = path))
  }
  setTimeout(send)
  useStore.subscribe((s, prev) => {
    if (last && (s.active !== prev.active || s.project !== prev.project || s.entered !== prev.entered)) send()
  })
  document.addEventListener('click', (e) => {
    const href = e.target.closest?.('a[href]')?.getAttribute('href')
    const action = href && actionFor(href)
    if (action) visit(`/accion/${action}`)
  })
}
