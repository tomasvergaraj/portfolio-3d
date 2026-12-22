import { useEffect } from 'react'
import { useStore } from './store'
import { STATIONS } from './data/stations'
import { projectBySlug } from './data/projects'
import { STRINGS } from './i18n'
import { PROFILE } from './data/profile'

// La sección abierta vive en la dirección: #proyectos, #proyectos/nexo-factura… Así
// cada sección y cada proyecto tiene un enlace propio, y el botón Atrás del navegador
// vuelve a la vista anterior (o a la isla).
//
// Cada vista abierta agrega una entrada al historial, con `home`: a cuántas entradas
// de distancia está la isla. Cerrar el panel retrocede esa distancia, en vez de
// agregar otra entrada. Si se llegó directo a una sección no hay isla detrás, y
// cerrar reemplaza la entrada actual.

const parse = (hash) => {
  const [key, slug] = (hash || '').replace(/^#/, '').toLowerCase().split('/')
  const st = key && STATIONS.find((s) => s.id === key || s.code === key)
  if (!st) return { active: null, project: null }
  return { active: st.id, project: st.id === 'proyectos' && projectBySlug(slug) ? slug : null }
}

const hashFor = ({ active, project }) => {
  const st = STATIONS.find((s) => s.id === active)
  return st ? `#${st.code}${project ? `/${project}` : ''}` : ''
}

const titleFor = ({ active, project, lang }) => {
  const { name, role } = PROFILE[lang]
  if (!active) return `${name} — ${role}`
  return `${project ? projectBySlug(project).name : STRINGS[lang].sections[active]} — ${name}`
}

export function useDeepLinks() {
  useEffect(() => {
    const { history, location } = window

    // Dirección → store (carga inicial, Atrás/Adelante, enlace editado a mano).
    const read = () => {
      const { active, project } = parse(location.hash)
      const s = useStore.getState()
      if (!active) s.close()
      else if (s.active !== active || s.project !== project) s.open(active, project)
    }

    // Store → dirección.
    const write = (s) => {
      document.title = titleFor(s)
      document.documentElement.lang = s.lang
      const want = hashFor(s)
      if (want === hashFor(parse(location.hash))) return
      const home = history.state?.home
      if (want) {
        const inHome = !parse(location.hash).active
        history.pushState({ home: inHome ? 1 : home ? home + 1 : undefined }, '', want)
      } else if (home) {
        history.go(-home)
      } else {
        history.replaceState(null, '', location.pathname + location.search)
      }
    }

    read()
    write(useStore.getState())
    const stop = useStore.subscribe((s, prev) => {
      if (s.active !== prev.active || s.project !== prev.project || s.lang !== prev.lang) write(s)
    })
    window.addEventListener('popstate', read)
    return () => {
      stop()
      window.removeEventListener('popstate', read)
    }
  }, [])
}
