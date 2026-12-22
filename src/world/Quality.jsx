import React, { useEffect, useState } from 'react'
import { PerformanceMonitor } from '@react-three/drei'
import { useStore } from '../store'

// Tres niveles gráficos. En pantallas táctiles la resolución se mantiene en
// 'medium' (son pocos píxeles y se nota más la borrosidad).
const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches

export const TIERS = {
  high: { dpr: [1, 1.5], shadow: 2048, dof: true, smaa: true },
  medium: { dpr: [1, TOUCH ? 1.5 : 1.25], shadow: 1024, dof: false, smaa: true },
  low: { dpr: 1, shadow: 1024, dof: false, smaa: false },
}
const LOWER = { high: 'medium', medium: 'low' }

const SETTLE_MS = 7000 // deja pasar la entrada y la llegada de las mascotas
const bounds = () => [45, 60]

// Baja un nivel cuando los fps quedan bajo 45 de forma sostenida (~2,5 s). Nunca
// vuelve a subir: alternar niveles se notaría más que quedarse en el de abajo. No
// mide con un panel abierto, porque ahí el mundo está pausado.
export function AdaptiveQuality() {
  const quality = useStore((s) => s.quality)
  const setQuality = useStore((s) => s.setQuality)
  const playing = useStore((s) => s.ready && s.active === null && s.coversOpen === 0)
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setArmed(true), SETTLE_MS)
    return () => {
      clearTimeout(t)
      setArmed(false)
    }
  }, [playing])

  if (!armed || !LOWER[quality]) return null
  return <PerformanceMonitor key={quality} bounds={bounds} onDecline={() => setQuality(LOWER[quality])} />
}
