import { useSyncExternalStore } from 'react'

// Bajo este ancho la interfaz es la compacta: barra inferior y panel que sube.
// El mismo corte está en styles.css.
export const COMPACT = '(max-width: 899px)'
export const TOUCH = '(pointer: coarse)'

export function useMedia(query) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches
  )
}
