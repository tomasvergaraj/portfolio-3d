import React from 'react'
import { useProfile } from '../../i18n'
import { TOOLS } from '../../data/profile'

export function Stack() {
  const { stack } = useProfile()
  return (
    <>
      <h1 className="ov-title">{stack.title}</h1>
      <p className="ov-lead">{stack.lead}</p>
      <div className="stack-grid">
        {TOOLS.map(({ lead, items }, i) => (
          <section key={stack.groups[i]}>
            <h2>{stack.groups[i]}</h2>
            <ul className="chips">
              {items.map((x, n) => (
                <li key={x} className={n < lead ? 'lead' : undefined}>
                  {x}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
