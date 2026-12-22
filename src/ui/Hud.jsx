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
import { act } from '../world/interact'

// 'pet:bruna' → "Acariciar a Bruna"; 'lamp:2|off' → "Encender el farol".
const thingText = (t, thing) => {
  const [id, state] = thing.split('|')
  const [kind, which] = id.split(':')
  if (kind === 'pet') return t.act.pet(which[0].toUpperCase() + which.slice(1))
  return kind === 'play' ? t.act.play[which] : t.act[kind + (state ?? '')]
}

// Tras un clic con el mouse el foco no se queda en el botón: si no, la barra
// espaciadora volvería a pulsarlo en vez de saltar.
const releaseFocus = (e) => {
  if (e.detail > 0) e.target.closest('button')?.blur()
}

const PROMPT = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 14 },
  transition: { duration: 0.22, ease: EASE },
}

export function Hud({ webgl }) {
  const t = useT()
  const p = useProfile()
  const entered = useStore((s) => s.entered)
  const nearby = useStore((s) => s.nearby)
  const thing = useStore((s) => s.thing)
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
        {playing && !walked && !nearby && !thing && (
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

      {/* Lo que se puede hacer desde aquí: entrar a la sección y usar lo que hay a mano */}
      <div className="prompts">
        <AnimatePresence mode="popLayout">
          {playing && nearby && (
            <motion.button key={nearby} className="prompt" {...PROMPT} onClick={() => open(nearby)}>
              <span>
                {t.enter} <b>{t.sections[nearby]}</b>
              </span>
              <kbd className="desk-only">E</kbd>
            </motion.button>
          )}
          {playing && thing && (
            <motion.button key={thing.split('|')[0]} className="prompt prompt-act" {...PROMPT} onClick={() => act(thing)}>
              <span>{thingText(t, thing)}</span>
              <kbd className="desk-only">F</kbd>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {playing && <Minimap />}
    </div>
  )
}
