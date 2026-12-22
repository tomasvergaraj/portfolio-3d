import React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../store'
import { useProfile, useT } from '../i18n'
import { EASE } from './motion'
import { Minimap } from './Minimap'
import { Achievements } from './Achievements'
import { AudioToggle } from './AudioToggle'
import { Nav } from './Nav'
import { Help } from './Help'
import { LangButton } from './Cover'

// Tras un clic con el mouse el foco no se queda en el botón: si no, la barra
// espaciadora volvería a pulsarlo en vez de saltar.
const releaseFocus = (e) => {
  if (e.detail > 0) e.target.closest('button')?.blur()
}

export function Hud({ webgl }) {
  const t = useT()
  const p = useProfile()
  const entered = useStore((s) => s.entered)
  const nearby = useStore((s) => s.nearby)
  const active = useStore((s) => s.active)
  const ready = useStore((s) => s.ready)
  const open = useStore((s) => s.open)
  const close = useStore((s) => s.close)
  const walked = useStore((s) => s.walked)
  if (!entered) return null
  const playing = webgl && ready && !active

  return (
    <div className={`hud${active ? ' is-reading' : ''}`} onClick={releaseFocus}>
      <header className="topbar">
        <div className="topbar-left">
          <button className="brand" onClick={close} aria-label={`${p.name} · ${t.backToWorld}`}>
            <img src="/logo.webp" alt="" width="34" height="34" />
            <span className="who">
              <b>{p.name}</b>
              <span>{p.role}</span>
            </span>
          </button>
          <Achievements />
        </div>
        <Nav />
        <div className="topbar-right">
          <LangButton className="lang-btn" />
          <AudioToggle />
          <Help />
        </div>
      </header>

      {/* Pista de controles: se va con el primer paso; después queda en el botón "?" */}
      <AnimatePresence>
        {playing && !walked && !nearby && (
          <motion.p
            className="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 2.4 } }}
            exit={{ opacity: 0 }}
          >
            <span className="desk-only">
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd> {t.hintDesk}
            </span>
            <span className="touch-only">{t.hintTouch}</span>
          </motion.p>
        )}
      </AnimatePresence>

      {/* Prompt de proximidad */}
      <AnimatePresence>
        {playing && nearby && (
          <motion.button
            key={nearby}
            className="prompt"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.22, ease: EASE }}
            onClick={() => open(nearby)}
          >
            <span>
              {t.enter} <b>{t.sections[nearby]}</b>
            </span>
            <kbd className="desk-only">E</kbd>
          </motion.button>
        )}
      </AnimatePresence>

      {playing && <Minimap />}
    </div>
  )
}
