import React from 'react'
import { useProfile } from '../../i18n'

export function Experience() {
  const { experience } = useProfile()
  return (
    <>
      <h1 className="ov-title">{experience.title}</h1>
      <ol className="timeline">
        {experience.items.map((x) => (
          <li key={x.org}>
            <p className="when">{x.when}</p>
            <div>
              <h2>{x.role}</h2>
              <p className="org">{x.org}</p>
              <p>{x.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
