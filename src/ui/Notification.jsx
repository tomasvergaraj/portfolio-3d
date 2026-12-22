import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { EASE } from './motion'
import { STATIONS } from '../data/stations'
import { PALTAS } from '../data/achievements'
import { StationIcon } from '../world/StationIcon'
import { AchievementIcon } from './AchievementIcon'

// Aviso breve arriba al centro: llegada a una zona (idea de las "zones" del folio de
// Bruno Simon), palta encontrada o gol. Es informativo y se va solo a los segundos.
const DISMISS_MS = 2800

export function Notification() {
  const t = useT()
  const notice = useStore((s) => s.notice)
  const active = useStore((s) => s.active)
  const clearNotice = useStore((s) => s.clearNotice)
  const station = notice?.kind === 'zona' ? STATIONS.find((s) => s.id === notice.id) : null
  const look = station
    ? { color: station.color, icon: <StationIcon id={station.id} size={18} color="#fff" />, small: t.arrived, big: t.sections[station.id] }
    : notice?.kind === 'palta'
      ? { color: '#558a45', icon: <AchievementIcon id="paltas" />, small: t.paltaFound, big: t.paltaCount(notice.id, PALTAS) }
      : { color: '#2f6bff', icon: <AchievementIcon id="gol" />, small: t.goal, big: t.goals(notice?.id) }

  // Auto-descarta tras unos segundos. El `notice.n` en las dependencias reinicia
  // el temporizador si llega un aviso nuevo antes de que se cierre el anterior.
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(clearNotice, DISMISS_MS)
    return () => clearTimeout(t)
  }, [notice, clearNotice])

  return (
    <div className="notice-wrap" aria-live="polite">
      <AnimatePresence>
        {notice && active === null && (
          <motion.div
            key={notice.n}
            className="notice"
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <span className="notice-dot" style={{ background: look.color }}>
              {look.icon}
            </span>
            <span className="notice-text">
              <small>{look.small}</small>
              <b>{look.big}</b>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
