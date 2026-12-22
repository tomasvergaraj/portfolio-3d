// Estado del mundo compartido sin re-renders. Lo escribe DayNight (daylight.js):
//   dusk   0 de día → 1 al atardecer y de noche (faroles, luciérnagas, mariposas)
//   night  0 con sol → 1 noche cerrada (ventanas, estrellas, pájaros)
//   light  color por el que se multiplica lo que no recibe luces (agua)
//   horizon / top  colores del cielo
import * as THREE from 'three'

export const worldState = {
  dusk: 0,
  night: 0,
  nightUniform: { value: 0 },
  light: new THREE.Color('#ffffff'),
  horizon: new THREE.Color('#dbeaf3'),
  top: new THREE.Color('#4f93dd'),
  sun: new THREE.Color('#ffdca0'),
}
