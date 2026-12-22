import { playerPos, playerMotion } from './playerState'
import { useStore } from '../store'

// Cosas con las que se puede hacer algo de cerca (tecla F o su botón): mascotas,
// faroles y la pelota. Cada una registra dónde está, hasta dónde alcanza y qué hace;
// el Player busca la más cercana y la interfaz muestra el botón.
//
//   add('pet:bruna', { pos, r, act, state? })
//
// `pos` es un objeto vivo con x, z. `state()` (opcional) devuelve una variante para el
// texto ('on' / 'off'), o null si ahora no se puede usar.
const things = new Map()

export function addThing(id, thing) {
  things.set(id, thing)
  return () => things.delete(id)
}

// Monumentos: cada uno mira su contador y arranca su animación cuando cambia.
export const plays = { sobre: 0, proyectos: 0, stack: 0, experiencia: 0, contacto: 0 }

export function play(id) {
  plays[id]++
  useStore.getState().mark('curioso', id)
}

// Lo más cercano a `pos` que esté a su alcance, como 'id' o 'id|variante'. Junto a un
// monumento (`station`) y sin nada más a mano, su propia acción.
export function nearestThing(pos, station) {
  let best = null
  let bd = Infinity
  for (const [id, t] of things) {
    const d = Math.hypot(pos.x - t.pos.x, pos.z - t.pos.z)
    if (d > t.r || d >= bd) continue
    const state = t.state ? t.state() : ''
    if (state === null) continue
    bd = d
    best = state ? `${id}|${state}` : id
  }
  return best ?? (station ? `play:${station}` : null)
}

export function act(key) {
  if (!key) return
  const id = key.split('|')[0]
  if (id.startsWith('play:')) return play(id.slice(5))
  const t = things.get(id)
  if (!t) return
  lookAt(t.pos)
  t.act()
}

// El avatar se gira hacia lo que está usando y se inclina un instante.
export function lookAt(pos) {
  playerMotion.lookX = pos.x - playerPos.x
  playerMotion.lookZ = pos.z - playerPos.z
  playerMotion.look = 0.6
}
