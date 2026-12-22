import React from 'react'
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { projectBySlug } from '../../data/projects'
import { BrandIcon } from '../BrandIcon'
import { ProjectLogo, tagFor } from './Projects'

export function ProjectDetail({ slug }) {
  const t = useT()
  const lang = useStore((s) => s.lang)
  const p = projectBySlug(slug)
  const x = p[lang]
  const ext = { target: '_blank', rel: 'noopener noreferrer' }
  return (
    <>
      <div className="pj-head">
        <ProjectLogo logo={p.logo} size={64} />
        <div>
          <h1>{p.name}</h1>
          <p>{tagFor(p, lang)}</p>
        </div>
      </div>
      <p className="ov-lead">{x.summary}</p>
      <div className="pj-links">
        {p.live && (
          <a className="btn-primary" href={p.live} {...ext}>
            {p.demo ? t.demo : t.visit}
            <BrandIcon id="external" size={16} />
            <span className="sr-only">{t.newTab}</span>
          </a>
        )}
        {p.repo && (
          <a className="btn-secondary" href={p.repo} {...ext}>
            <BrandIcon id="github" size={17} />
            {t.repo}
            <span className="sr-only">{t.newTab}</span>
          </a>
        )}
      </div>
      {p.shot && (
        <figure className="pj-figure">
          <img src={p.shot} alt={`${t.shot} ${p.name}`} width="1280" height="800" />
          {p.demoData && <figcaption>{t.demoData}</figcaption>}
        </figure>
      )}
      <section className="pj-sec">
        <h2>{t.problem}</h2>
        <p>{x.problem}</p>
      </section>
      <section className="pj-sec">
        <h2>{t.solution}</h2>
        <p>{x.solution}</p>
      </section>
      {x.status && (
        <section className="pj-sec">
          <h2>{t.status}</h2>
          <ul>
            {x.status.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="pj-sec">
        <h2>{t.features}</h2>
        <ul>
          {x.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </section>
      <section className="pj-sec">
        <h2>{t.roleLabel}</h2>
        <p>{p.role[lang]}</p>
      </section>
      <section className="pj-sec">
        <h2>{t.tools}</h2>
        <ul className="chips">
          {p.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
