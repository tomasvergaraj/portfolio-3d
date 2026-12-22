import React from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { STATIONS } from '../data/stations'
import { StationIcon } from '../world/StationIcon'

// Las cinco secciones, siempre a la vista: en la barra superior en pantallas anchas y
// abajo en las angostas. También con las teclas 1 a 5.
export function Nav() {
  const t = useT()
  const active = useStore((s) => s.active)
  const nearby = useStore((s) => s.nearby)
  const open = useStore((s) => s.open)
  return (
    <nav className="nav" aria-label={t.nav}>
      {STATIONS.map((s, i) => (
        <button
          key={s.id}
          className={nearby === s.id && !active ? 'near' : undefined}
          style={{ '--pc': s.color }}
          aria-current={active === s.id ? 'page' : undefined}
          aria-keyshortcuts={String(i + 1)}
          onClick={() => open(s.id)}
        >
          <StationIcon id={s.id} size={18} />
          <span>{t.sections[s.id]}</span>
        </button>
      ))}
    </nav>
  )
}
