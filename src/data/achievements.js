import { STATIONS } from './stations'

// Logros de la isla: cuántas cosas distintas pide cada uno. Los textos están en
// src/i18n.js (`logros`). Para sumar un avance: useStore.getState().mark(id, cosa).
export const PALTAS = 8
export const ACHIEVEMENTS = [
  { id: 'explorador', total: STATIONS.length, color: '#c98a3e' }, // secciones abiertas
  { id: 'mascotas', total: 3, color: '#e0607e' }, // Bruna, Chanel y Pascual
  { id: 'paltas', total: PALTAS, color: '#558a45' }, // paltas escondidas
  { id: 'gol', total: 1, color: '#2f6bff' },
  { id: 'faroles', total: STATIONS.length, color: '#d99a2b' }, // hay uno por camino
  { id: 'curioso', total: STATIONS.length, color: '#7a5bb5' }, // monumentos en acción
]
