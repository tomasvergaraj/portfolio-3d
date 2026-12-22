import React, { useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { EASE } from './motion'
import { STATIONS } from '../data/stations'
import { projectBySlug } from '../data/projects'
import { BrandIcon } from './BrandIcon'
import { panelInset } from './panelInset'
import { COMPACT, useMedia } from './useMedia'
import { About } from './sections/About'
import { Projects } from './sections/Projects'
import { ProjectDetail } from './sections/ProjectDetail'
import { Stack } from './sections/Stack'
import { Experience } from './sections/Experience'
import { Contact } from './sections/Contact'

const CONTENT = { sobre: About, proyectos: Projects, stack: Stack, experiencia: Experience, contacto: Contact }

// Panel de lectura. En pantallas anchas va al costado, sin tapar el monumento; en las
// angostas sube desde abajo y se desliza sobre él. No es modal: la barra de secciones
// sigue disponible, y lo que queda tapado se oculta para que no reciba el Tab.
export function StationPanel() {
  const active = useStore((s) => s.active)
  return <AnimatePresence>{active && <Panel key="panel" />}</AnimatePresence>
}

function Panel() {
  const t = useT()
  const active = useStore((s) => s.active)
  const project = useStore((s) => s.project)
  const open = useStore((s) => s.open)
  const close = useStore((s) => s.close)
  const setCovered = useStore((s) => s.setCovered)
  const reduce = useReducedMotion()
  const compact = useMedia(COMPACT)
  const scroller = useRef()
  // Mientras se anima la salida ya no hay sección activa: se conserva la última.
  const last = useRef({ active, project })
  if (active) last.current = { active, project }
  const view = last.current
  const i = STATIONS.findIndex((s) => s.id === view.active)
  const Content = CONTENT[view.active]

  // El foco entra al panel al abrirlo y en cada cambio de vista, y al cerrar vuelve
  // a donde estaba (si venía del teclado; ver releaseFocus en Hud).
  const [from] = useState(() => document.activeElement)
  // Al volver de una ficha, la lista queda donde estaba.
  const listTop = useRef(0)
  const shown = useRef({})
  useLayoutEffect(() => {
    const el = scroller.current
    if (!active) {
      if (el.contains(document.activeElement) && from?.isConnected) from.focus({ preventScroll: true })
      return
    }
    const back = active === 'proyectos' && !project && shown.current.project
    el.scrollTop = back ? listTop.current : 0
    shown.current = { active, project }
    el.focus({ preventScroll: true })
  }, [active, project, from])

  // Cuánto tapa el panel, para que la cámara centre el monumento en lo que queda.
  useLayoutEffect(() => {
    const el = scroller.current
    const measure = () => {
      const pad = compact ? parseFloat(getComputedStyle(el).paddingTop) : 0
      panelInset.x = compact ? 0 : window.innerWidth - el.offsetLeft
      panelInset.y = compact ? window.innerHeight - pad : 0
    }
    measure()
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      panelInset.x = panelInset.y = 0
    }
  }, [compact])

  const onScroll = (e) => {
    const el = e.currentTarget
    if (active === 'proyectos' && !project) listTop.current = el.scrollTop
    // En pantallas angostas, al deslizar la hoja termina de tapar el mundo.
    setCovered(compact && el.scrollTop > panelTop(el) * 0.8)
  }

  const hidden = reduce ? { opacity: 0 } : compact ? { opacity: 0, y: 120 } : { opacity: 0, x: 60 }
  const step = (n) => STATIONS[(i + n + STATIONS.length) % STATIONS.length].id
  const prev = step(-1)
  const next = step(1)
  const name = view.project ? projectBySlug(view.project).name : t.sections[view.active]

  return (
    <>
      {/* Clic en el mundo: cierra */}
      <div className="panel-out" onClick={close} />
      <motion.div
        ref={scroller}
        className="panel"
        role="dialog"
        aria-label={name}
        tabIndex={-1}
        initial={hidden}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={hidden}
        transition={{ duration: reduce ? 0.2 : 0.42, ease: EASE }}
        onScroll={onScroll}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="panel-card">
          <div className="panel-bar">
            {view.project ? (
              <button className="text-btn" onClick={() => open('proyectos')}>
                <BrandIcon id="arrow-left" size={18} />
                {t.allProjects}
              </button>
            ) : (
              <span />
            )}
            <button className="panel-close" onClick={close} aria-label={t.close}>
              <BrandIcon id="close" size={20} strokeWidth={2} />
            </button>
          </div>

          <div className="panel-body stagger" key={`${view.active}/${view.project}`}>
            {view.project ? <ProjectDetail slug={view.project} /> : <Content />}
          </div>

          {/* La siguiente sección, sin volver a la isla */}
          <div className="panel-nav">
            <button onClick={() => open(prev)}>
              <BrandIcon id="arrow-left" size={18} />
              <span>
                <small>{t.prev}</small>
                {t.sections[prev]}
              </span>
            </button>
            <button onClick={() => open(next)}>
              <span>
                <small>{t.next}</small>
                {t.sections[next]}
              </span>
              <BrandIcon id="arrow-right" size={18} />
            </button>
          </div>
        </div>
      </motion.div>
    </>
  )
}

const panelTop = (el) => parseFloat(getComputedStyle(el).paddingTop) || 1
