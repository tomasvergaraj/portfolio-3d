import React, { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { useDismiss } from './Help'
import { EASE } from './motion'
import { ACHIEVEMENTS } from '../data/achievements'
import { AchievementIcon } from './AchievementIcon'
import { useMenuOverlay } from './useMenuOverlay'

// Logros (idea del folio de Bruno Simon: recompensar explorar). Un botón con cuántos
// van y, al pulsarlo, la lista con lo que pide cada uno: es también la guía de todo lo
// que se puede hacer en la isla.
export function Achievements() {
  const t = useT()
  const found = useStore((s) => s.found)
  const reset = useStore((s) => s.resetFound)
  const [panel, setPanel] = useState(false)
  // Con el panel de logros abierto, oculta las etiquetas flotantes del mundo 3D.
  useMenuOverlay(panel)
  const ref = useRef()
  useDismiss(ref, panel, () => setPanel(false))
  const total = ACHIEVEMENTS.length
  const done = ACHIEVEMENTS.filter((a) => found[a.id].length >= a.total).length
  const complete = done === total

  return (
    <div className="ach-hud" ref={ref}>
      <button
        className={`ach-btn${complete ? ' is-complete' : ''}`}
        onClick={() => setPanel((v) => !v)}
        aria-label={`${t.achievements}: ${t.unlockedCount(done, total)}`}
        aria-expanded={panel}
        title={t.achievements}
      >
        <AchievementIcon id="trofeo" size={17} />
        <motion.span key={done} className="ach-btn-count" initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ duration: 0.3, ease: EASE }}>
          {done}/{total}
        </motion.span>
      </button>

      <AnimatePresence>
        {panel && (
          <motion.div
            className="ach-pop"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="ach-pop-head">
              <span className={`ach-pop-medal${complete ? ' is-complete' : ''}`}>
                <AchievementIcon id="trofeo" />
              </span>
              <span className="ach-pop-meta">
                <b>{t.achievements}</b>
                <small>{complete ? t.allUnlocked : t.unlockedCount(done, total)}</small>
              </span>
            </div>
            <ul className="ach-list">
              {ACHIEVEMENTS.map((a) => {
                const n = found[a.id].length
                const on = n >= a.total
                return (
                  <li key={a.id} className={on ? 'is-on' : ''}>
                    <span className="ach-li-dot" style={on ? { background: a.color } : undefined}>
                      <AchievementIcon id={a.id} size={17} />
                    </span>
                    <span className="ach-li-name">
                      <b>{t.logros[a.id][0]}</b>
                      <small>{t.logros[a.id][1]}</small>
                    </span>
                    <span className="ach-li-count">{on ? '✓' : `${n}/${a.total}`}</span>
                  </li>
                )
              })}
            </ul>
            {ACHIEVEMENTS.some((a) => found[a.id].length > 0) && (
              <button className="ach-reset" onClick={reset}>
                {t.resetFound}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
