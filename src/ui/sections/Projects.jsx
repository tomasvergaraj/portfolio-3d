import React, { useState } from 'react'
import { useStore } from '../../store'
import { useProfile, useT } from '../../i18n'
import { GROUPS, PROJECTS } from '../../data/projects'

// Logo del producto sobre su propio fondo: los de trazo celeste se pierden en blanco.
export function ProjectLogo({ logo, size = 52 }) {
  const [failed, setFailed] = useState(false)
  const style = { width: size, height: size, background: logo.bg || '#fff' }
  return (
    <span className="pj-logo" style={style} aria-hidden="true">
      {logo.src && !failed ? (
        <img src={logo.src} alt="" style={{ transform: `scale(${logo.zoom || 1})` }} onError={() => setFailed(true)} />
      ) : (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4v16M7 20h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z" />
        </svg>
      )}
    </span>
  )
}

export const tagFor = (p, lang) => (lang === 'en' ? p.tag.replace(/\bIA\b/, 'AI') : p.tag)

// Enlace propio de cada ficha. Con un clic normal cambia la vista sin recargar; con
// Ctrl o el botón central se abre en otra pestaña, como cualquier enlace.
function ProjectLink({ slug, ...props }) {
  const open = useStore((s) => s.open)
  return (
    <a
      {...props}
      href={`#proyectos/${slug}`}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return
        e.preventDefault()
        open('proyectos', slug)
      }}
    />
  )
}

export function Projects() {
  const t = useT()
  const { projects } = useProfile()
  const lang = useStore((s) => s.lang)
  return (
    <>
      <h1 className="ov-title">{projects.title}</h1>
      <p className="ov-lead">{projects.lead}</p>
      {GROUPS.map((g) => (
        <section key={g} className={`pj-group is-${g}`}>
          <h2>{t.groups[g]}</h2>
          <ul>
            {PROJECTS.filter((p) => p.group === g).map((p) => (
              <li key={p.slug}>
                <ProjectLink slug={p.slug} className="pj">
                  {g === 'destacados' && p.shot && (
                    <img className="pj-shot" src={p.shot} alt="" width="1280" height="800" loading="lazy" />
                  )}
                  <span className="pj-row">
                    <ProjectLogo logo={p.logo} />
                    <span>
                      <b>{p.name}</b>
                      <small>{tagFor(p, lang)}</small>
                    </span>
                  </span>
                  <span className="pj-text">{p[lang].summary}</span>
                </ProjectLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
