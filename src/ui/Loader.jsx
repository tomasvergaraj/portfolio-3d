import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../store'

// Sin ningún avance durante este tiempo damos la carga por detenida y entramos
// igual: lo que falte aparece con su alternativa. Mientras avance, se espera.
const STALL_MS = 15000

export function Loader() {
  // Avance de los recursos esenciales (lo publica world/Essentials.jsx).
  const progress = useStore((s) => s.progress)
  const ready = useStore((s) => s.ready)
  const setReady = useStore((s) => s.setReady)

  useEffect(() => {
    // Con todo listo, un respiro corto para evitar parpadeos.
    const t = setTimeout(setReady, progress >= 100 ? 450 : STALL_MS)
    return () => clearTimeout(t)
  }, [progress, setReady])

  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          className="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            className="loader-mark"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <img src="/logo.webp" alt="Tomás Vergara" />
          </motion.div>
          <div className="loader-text">Cargando el mundo…</div>
          <div className="loader-bar">
            <i style={{ width: `${Math.round(progress)}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
