import React from 'react'
import { Instance, preloadModel } from './props'

// ─────────────────────────────────────────────────────────────────────────
// Monumento 3D por estación: { url, h } donde h es el alto objetivo (u). El
// modelo se auto-escala a esa altura y se apoya en el suelo. Si una estación no
// está en el mapa, StationMarker usa su monumento propio (Monuments.jsx).
const STATION_MODEL = {
  sobre: { url: '/House.glb', h: 2.8 },
  contacto: { url: '/Mailbox.glb', h: 2.5 },
}

const GROUND_Y = 0.72

export function StationModel({ id }) {
  const m = STATION_MODEL[id]
  if (!m) return null
  // El grupo de StationMarker ya está en la posición de la estación (y=0); aquí
  // solo apoyamos el modelo sobre el suelo en el origen local (+lift opcional).
  return (
    <Instance url={m.url} position={[0, 0, 0]} targetH={m.h} rot={m.rot} groundY={GROUND_Y + (m.lift || 0)} />
  )
}

export const STATION_MODEL_URLS = Object.values(STATION_MODEL).map((m) => m.url)

for (const url of STATION_MODEL_URLS) preloadModel(url)
