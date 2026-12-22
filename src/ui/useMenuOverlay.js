import { useEffect } from 'react'
import { useStore } from '../store'

// Marca un menú/overlay de UI como abierto mientras `open` sea true. Sirve para
// que el mundo 3D oculte las etiquetas flotantes de las secciones (dibujadas con
// <Html> en el DOM), que si no se colarían por encima del menú. Cualquier menú
// nuevo sólo tiene que llamar a este hook con su estado de apertura. `covers`
// indica que tapa toda la pantalla (el mundo se pausa detrás).
export function useMenuOverlay(open, covers = false) {
  useEffect(() => {
    if (!open) return
    const { enterMenu, exitMenu } = useStore.getState()
    enterMenu(covers)
    return () => exitMenu(covers)
  }, [open, covers])
}
