import { create } from 'zustand'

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

// Estado compartido entre el mundo 3D (que escribe la proximidad) y la
// interfaz React (que reacciona). Mantener esto fuera de los componentes
// evita re-renderizar el lienzo en cada frame.
export const useStore = create((set, get) => ({
  // id de la estación dentro del radio de interacción, o null
  nearby: null,
  // notificación de llegada a una zona: { id, n } o null. `n` es un contador que
  // crece en cada aviso para reiniciar la animación al re-entrar a la misma zona.
  notice: null,
  _noticeN: 0,
  // id de la estación con el panel abierto, o null
  active: null,
  // slug del proyecto con la ficha abierta (dentro de Proyectos), o null
  project: null,
  // true cuando el visitante dejó la portada (o llegó directo a una sección)
  entered: false,
  lang: initialLang(),
  // ids de las secciones ya abiertas (visitadas) en esta sesión. Cuando se
  // visitan todas, se desbloquea el logro de exploración (idea del folio de
  // Bruno Simon: recompensar el explorar el mundo entero).
  visited: [],
  // contador del logro: 0 = bloqueado; 1 = desbloqueado. El toast observa su cambio.
  achievementN: 0,
  // progreso de carga 0–100 y bandera de listo
  progress: 0,
  ready: false,
  // contador de celebraciones (Konami): la ráfaga de confeti observa su cambio
  confettiN: 0,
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
  notify: (id) => set((s) => ({ notice: { id, n: s._noticeN + 1 }, _noticeN: s._noticeN + 1 })),
  clearNotice: () => set({ notice: null }),
  // Abre una sección, y opcionalmente la ficha de un proyecto dentro de Proyectos.
  open: (id, project = null) =>
    set((s) => ({
      active: id,
      project,
      entered: true,
      visited: s.visited.includes(id) ? s.visited : [...s.visited, id],
    })),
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
  // Desbloquea el logro una sola vez (idempotente).
  unlockAchievement: () => set((s) => (s.achievementN === 0 ? { achievementN: 1 } : {})),
  setProgress: (p) => set({ progress: p }),
  setReady: () => set({ ready: true }),
  celebrate: () => set((s) => ({ confettiN: s.confettiN + 1 })),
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

// En desarrollo, exponemos el store para que el script de captura (Playwright)
// pueda abrir paneles de forma determinista. No afecta a producción.
if (import.meta.env?.DEV && typeof window !== 'undefined') {
  window.__store = useStore
}
