import React from 'react'

// Iconos de los logros, al mismo trazo que el resto de la interfaz.
const PATHS = {
  trofeo: ['M8 21h8', 'M12 17v4', 'M7 4h10v5a5 5 0 0 1-10 0V4Z', 'M17 5h3v2a3 3 0 0 1-3 3', 'M7 5H4v2a3 3 0 0 0 3 3'],
  explorador: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'm15.5 8.5-2 5-5 2 2-5 5-2Z'],
  mascotas: ['M12 20s-7-4.6-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.4 12 20 12 20Z'],
  paltas: ['M12 21c-3.6 0-6-2.5-6-5.8 0-2.7 1.7-4 2.5-6.6C9.2 6 10.2 3 12 3s2.8 3 3.5 5.6C16.3 11.2 18 12.5 18 15.2 18 18.5 15.6 21 12 21Z', 'M12 17.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z'],
  gol: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'm12 8 3.8 2.8-1.45 4.4h-4.7L8.2 10.8 12 8Z', 'M12 8V3.2', 'm15.8 10.8 4.7-1.4', 'm14.35 15.2 2.8 3.9', 'm9.65 15.2-2.8 3.9', 'M8.2 10.8 3.5 9.4'],
  faroles: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z'],
  curioso: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'm5.6 5.6 2.8 2.8', 'm15.6 15.6 2.8 2.8', 'm18.4 5.6-2.8 2.8', 'm8.4 15.6-2.8 2.8'],
}

export function AchievementIcon({ id, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[id].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
