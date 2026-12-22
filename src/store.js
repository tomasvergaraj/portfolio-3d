import { create } from 'zustand'
import { ACHIEVEMENTS } from './data/achievements'

// Nivel gráfico inicial: los equipos táctiles o modestos parten en 'medium'. De ahí
// solo baja, si los fps no alcanzan (ver world/Quality.jsx).
const initialQuality = () => {
  if (typeof window === 'undefined') return 'high'
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  const modest = (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4
  return touch || modest ? 'medium' : 'high'
}

// Idioma: ?lang= en la dirección manda; si no, el último elegido. Parte en español.
const initialLang = () => {
  if (typeof window === 'undefined') return 'es'
  const asked = new URLSearchParams(window.location.search).get('lang')
  if (asked === 'en' || asked === 'es') return asked
  try {
    return localStorage.getItem('nx-lang') === 'en' ? 'en' : 'es'
  } catch {
    return 'es'
  }
}

// Logros de visitas anteriores. Lo que no calce con la lista actual se descarta.
const noneFound = () => Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, []]))
const savedFound = () => {
  const found = noneFound()
  try {
    const saved = JSON.parse(localStorage.getItem('nx-logros'))
    for (const a of ACHIEVEMENTS) if (Array.isArray(saved?.[a.id])) found[a.id] = [...new Set(saved[a.id])].slice(0, a.total)
  } catch {}
  return found
}

// Estado compartido entre el mundo 3D (que escribe la proximidad) y la
// interfaz React (que reacciona). Mantener esto fuera de los componentes
// evita re-renderizar el lienzo en cada frame.
export const useStore = create((set, get) => ({
  // id de la estación dentro del radio de interacción, o null
  nearby: null,
  // lo que se puede usar de cerca con F ('pet:bruna', 'lamp:2|off', 'play:stack'), o null
  thing: null,
  // aviso breve: { kind, id, n } o null. kind 'zona' (llegada a una estación), 'palta'
  // o 'gol'; `n` crece en cada aviso para reiniciar la animación si se repite.
  notice: null,
  _noticeN: 0,
  // id de la estación con el panel abierto, o null
  active: null,
  // slug del proyecto con la ficha abierta (dentro de Proyectos), o null
  project: null,
  // true cuando el visitante dejó la portada (o llegó directo a una sección)
  entered: false,
  lang: initialLang(),
  // avance de cada logro (data/achievements.js): ids de lo ya encontrado. Se guarda
  // entre visitas. Idea del folio de Bruno Simon: recompensar el recorrer el mundo.
  found: savedFound(),
  // último logro completado, o null. El toast observa su cambio.
  unlocked: null,
  // progreso de carga 0–100 y bandera de listo
  progress: 0,
  ready: false,
  // contador de celebraciones: la ráfaga de confeti observa su cambio. Sale sobre el
  // avatar, o en `confettiAt` ({ x, y, z }).
  confettiN: 0,
  confettiAt: null,
  // mascota enfocada por la cámara (zoom al hacer clic), o null
  focusPet: null,
  // true desde el primer paso del avatar (oculta la pista táctil)
  walked: false,
  // nº de menús de la interfaz abiertos (Logros, Ayuda…).
  // Mientras sea > 0, el mundo 3D oculta las etiquetas flotantes que, al dibujarse
  // con <Html> en el DOM, se colarían por encima de cualquier menú.
  menusOpen: 0,
  // true si el panel abierto tapa casi todo el mundo: deja de redibujarse.
  covered: false,
  // nivel gráfico: 'high' | 'medium' | 'low'
  quality: initialQuality(),

  setNearby: (id) => {
    if (get().nearby !== id) set({ nearby: id })
  },
  setThing: (thing) => {
    if (get().thing !== thing) set({ thing })
  },
  notify: (id, kind = 'zona') =>
    set((s) => ({ notice: { kind, id, n: s._noticeN + 1 }, _noticeN: s._noticeN + 1 })),
  clearNotice: () => set({ notice: null }),
  // Abre una sección, y opcionalmente la ficha de un proyecto dentro de Proyectos.
  open: (id, project = null) => {
    set({ active: id, project, entered: true })
    get().mark('explorador', id)
  },
  close: () => {
    if (get().active !== null) set({ active: null, project: null, covered: false })
  },
  enter: () => set({ entered: true }),
  setCovered: (covered) => {
    if (get().covered !== covered) set({ covered })
  },
  setLang: (lang) => {
    try {
      localStorage.setItem('nx-lang', lang)
    } catch {}
    set({ lang })
  },
  // Suma algo a un logro; al completarlo se anuncia (App.jsx). Repetir no cuenta.
  mark: (ach, item) => {
    const { found } = get()
    if (found[ach].includes(item)) return
    const list = [...found[ach], item]
    const done = list.length === ACHIEVEMENTS.find((a) => a.id === ach).total
    set({ found: { ...found, [ach]: list }, ...(done && { unlocked: ach }) })
  },
  resetFound: () => set({ found: noneFound(), unlocked: null }),
  setProgress: (p) => set({ progress: p }),
  setReady: () => set({ ready: true }),
  celebrate: (at = null) => set((s) => ({ confettiN: s.confettiN + 1, confettiAt: at })),
  setWalked: () => set({ walked: true }),
  setFocusPet: (id) => set({ focusPet: id }),
  clearFocusPet: () => {
    if (get().focusPet !== null) set({ focusPet: null })
  },
  // Registro de menús abiertos (par enter/exit, robusto a menús simultáneos).
  enterMenu: () => set((s) => ({ menusOpen: s.menusOpen + 1 })),
  exitMenu: () => set((s) => ({ menusOpen: Math.max(0, s.menusOpen - 1) })),
  setQuality: (quality) => set({ quality }),
}))

useStore.subscribe((s, prev) => {
  if (s.found === prev.found) return
  try {
    localStorage.setItem('nx-logros', JSON.stringify(s.found))
  } catch {}
})

// En desarrollo, exponemos el store para que el script de captura (Playwright)
// pueda abrir paneles de forma determinista. No afecta a producción.
if (import.meta.env?.DEV && typeof window !== 'undefined') {
  window.__store = useStore
}
