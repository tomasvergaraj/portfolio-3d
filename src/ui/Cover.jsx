import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../store'
import { useT, useProfile } from '../i18n'
import { SITE_2D } from '../data/profile'
import { BrandIcon } from './BrandIcon'

// Sin ningún avance durante este tiempo damos la carga por detenida y entramos
// igual: lo que falte aparece con su alternativa. Mientras avance, se espera.
const STALL_MS = 15000

// Portada: quién soy y dos caminos, ver proyectos o explorar la isla. Se puede leer y
// usar desde el primer momento, mientras el mundo carga detrás. La misma portada va
// como HTML estático en index.html (ver vite.config.js), con las mismas clases.
export function Cover({ webgl }) {
  const t = useT()
  const p = useProfile()
  // Avance de los recursos esenciales (lo publica world/Essentials.jsx).
  const progress = useStore((s) => s.progress)
  const ready = useStore((s) => s.ready)
  const setReady = useStore((s) => s.setReady)
  const entered = useStore((s) => s.entered)
  const active = useStore((s) => s.active)
  const enter = useStore((s) => s.enter)
  const open = useStore((s) => s.open)

  useEffect(() => {
    if (!webgl) return
    // Con todo listo, un respiro corto para evitar parpadeos.
    const id = setTimeout(setReady, progress >= 100 ? 450 : STALL_MS)
    return () => clearTimeout(id)
  }, [progress, setReady, webgl])

  const bar = (
    <span className="load-bar" role="progressbar" aria-label={t.loading} aria-valuenow={Math.round(progress)}>
      <i style={{ transform: `scaleX(${progress / 100})` }} />
    </span>
  )

  return (
    <>
      <AnimatePresence>
        {!ready && <motion.div key="sky" className="sky" exit={{ opacity: 0 }} transition={{ duration: 0.7 }} />}
      </AnimatePresence>

      {/* Ya eligió entrar, pero la isla todavía no está */}
      {webgl && entered && !ready && !active && (
        <div className="load-pill" role="status">
          {t.loading}
          {bar}
        </div>
      )}

      <AnimatePresence initial={false}>
        {!entered && (
          <motion.main key="cover" className="cover" exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.4 }}>
            <div className="cover-in">
              <h1>{p.name}</h1>
              <p className="cover-role">{p.role}</p>
              <p className="cover-pitch">{p.pitch}</p>
              <div className="cover-act">
                <button className="btn-primary" onClick={() => open('proyectos')}>
                  {t.seeProjects}
                </button>
                {webgl && (
                  <button className="btn-secondary cover-go" onClick={enter}>
                    {t.explore}
                    {!ready && bar}
                  </button>
                )}
              </div>
              {!webgl && <p className="cover-note">{t.noWebgl}</p>}
              <div className="cover-links">
                <LangButton />
                <a href={SITE_2D}>
                  {t.fast}
                  <BrandIcon id="arrow-up-right" size={14} />
                </a>
              </div>
            </div>
          </motion.main>
        )}
      </AnimatePresence>
    </>
  )
}

export function LangButton({ className }) {
  const t = useT()
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  const other = lang === 'es' ? 'en' : 'es'
  return (
    <button className={className} lang={other} aria-label={t.otherLangLabel} onClick={() => setLang(other)}>
      {t.otherLang}
    </button>
  )
}
