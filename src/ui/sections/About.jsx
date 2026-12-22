import React from 'react'
import { useProfile } from '../../i18n'
import { rich } from '../rich'
import { CvButton } from './Contact'

export function About() {
  const { about } = useProfile()
  return (
    <>
      <h1 className="ov-title">{about.title}</h1>
      {about.paragraphs.map((p) => (
        <p className="ov-lead" key={p.slice(0, 20)}>
          {rich(p)}
        </p>
      ))}
      <dl className="fact-row">
        {about.facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="cta-section">
        <div>
          <h2>{about.cta.title}</h2>
          <p>{about.cta.text}</p>
        </div>
        <CvButton />
      </div>
    </>
  )
}
