import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useT } from '../i18n'
import { SITE_2D } from '../data/profile'
import { EASE } from './motion'
import { TOUCH, useMedia } from './useMedia'
import { useMenuOverlay } from './useMenuOverlay'
import { BrandIcon } from './BrandIcon'
import { LangButton } from './Cover'

// Cierra un desplegable al pulsar fuera de él o con Escape.
export function useDismiss(ref, open, close) {
  useEffect(() => {
    if (!open) return
    const out = (e) => !ref.current?.contains(e.target) && close()
    const esc = (e) => e.key === 'Escape' && close()
    window.addEventListener('pointerdown', out)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', out)
      window.removeEventListener('keydown', esc)
    }
  }, [ref, open, close])
}

// Botón "?": controles, idioma y versión 2D.
export function Help() {
  const t = useT()
  const touch = useMedia(TOUCH)
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useMenuOverlay(open)
  useDismiss(ref, open, () => setOpen(false))
  return (
    <div className="pop-host" ref={ref}>
      <button className="icon-btn" aria-label={t.help} title={t.help} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M8.6 8.8a3.5 3.5 0 1 1 5 3.6c-1.1.6-1.6 1.2-1.6 2.6" />
          <path d="M12 19h.01" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="pop pop-right"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <h2>{t.helpTitle}</h2>
            {touch ? (
              <ul className="help-tips">
                {t.helpTouch.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <dl className="help-keys">
                {t.helpDesk.map(([ks, what]) => (
                  <div key={what}>
                    <dt>{ks.map((k) => (k === '–' ? ' – ' : <kbd key={k}>{k}</kbd>))}</dt>
                    <dd>{what}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="help-links">
              <LangButton />
              <a href={SITE_2D}>
                {t.fast}
                <BrandIcon id="arrow-up-right" size={14} />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
