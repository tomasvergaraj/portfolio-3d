import { useEffect } from 'react'
import { keys } from './input'
import { useStore } from '../store'
import { STATIONS } from '../data/stations'
import { act } from '../world/interact'

// True si el foco está en un campo editable (formulario de contacto, etc.).
// Ahí el teclado pertenece al campo: hay que dejar pasar el espacio, w/a/s/d,
// etc. con su comportamiento nativo en vez de mover al avatar o saltar.
function isTypingTarget(el) {
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

const MOVE = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']

// Escucha el teclado a nivel de ventana. Las teclas de movimiento alimentan el set
// compartido; E/Enter abre la estación cercana, F usa lo que está a mano, 1 a 5 van
// directo a una sección y Escape cierra.
export function useKeyboard() {
  useEffect(() => {
    const down = (e) => {
      const k = e.key.toLowerCase()

      // Mientras se escribe en un campo, el teclado es del campo. Sólo dejamos
      // pasar Escape (para poder cerrar el panel desde cualquier lugar).
      if (k !== 'escape' && isTypingTarget(e.target)) return
      // Atajos del navegador (Ctrl+1, Alt+flecha…): no son nuestros.
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const { nearby, thing, active, entered, open, close } = useStore.getState()

      if (k === 'escape') return close()

      const station = STATIONS[Number(k) - 1]
      if (station && !e.repeat) return open(station.id)

      // Con la portada o un panel a la vista, el resto del teclado es de la página:
      // flechas y espacio desplazan el contenido.
      if (!entered || active) return

      // Enter y espacio sobre un botón enfocado activan ese botón.
      const onControl = !!e.target.closest?.('button, a')

      if (k === 'e' || (k === 'enter' && !onControl)) {
        if (nearby) {
          e.preventDefault()
          open(nearby)
        }
        return
      }

      if (k === 'f' && !e.repeat) return act(thing)

      // Salto (barra espaciadora). preventDefault evita el scroll de la página.
      if (k === ' ' && !onControl) {
        e.preventDefault()
        keys.add(' ')
        return
      }

      if (MOVE.includes(k)) keys.add(k)
    }

    const up = (e) => {
      keys.delete(e.key.toLowerCase())
    }

    // Si la ventana pierde el foco, soltamos todas las teclas para no
    // quedar "caminando" solos.
    const blur = () => keys.clear()

    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
}
