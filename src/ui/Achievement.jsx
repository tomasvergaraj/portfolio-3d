import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { EASE } from './motion'
import { ACHIEVEMENTS } from '../data/achievements'
import { AchievementIcon } from './AchievementIcon'

// Aviso de logro completado: flota sobre todo —incluido un panel abierto—, con acento
// dorado, y se va solo. Acompaña al confeti y la fanfarria (ver App.jsx).
const DISMISS_MS = 5600

export function Achievement() {
  const t = useT()
  const id = useStore((s) => s.unlocked)
  const all = useStore((s) => ACHIEVEMENTS.every((a) => s.found[a.id].length >= a.total))
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!id) return
    setShow(true)
    const t = setTimeout(() => setShow(false), DISMISS_MS)
    return () => clearTimeout(t)
  }, [id])

  return (
    <div className="ach-wrap" aria-live="polite">
      <AnimatePresence>
        {show && id && (
          <motion.div
            key={id}
            className="ach"
            role="status"
            initial={{ opacity: 0, y: -22, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.97 }}
            transition={{ duration: 0.42, ease: EASE }}
          >
            <span className="ach-badge">
              <AchievementIcon id={id} size={20} />
            </span>
            <span className="ach-text">
              <small>{all ? t.allUnlocked : t.unlockedToast}</small>
              <b>
                {t.logros[id][0]} · {t.logros[id][2]}
              </b>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
