import * as THREE from 'three'

// Paleta del mundo: diez colores y un solo tipo de material (mate, de caras planas).
// Los colores intensos quedan reservados para lo interactivo: los faros de las
// estaciones, que salen de data/stations.jsx.
export const P = {
  leaf: '#7fae52',
  leafDark: '#3f6f3c', // follaje del palto
  trunk: '#8b6448',
  wood: '#b98a5c',
  stone: '#b4aca0',
  path: '#dccfb4',
  cream: '#f3e9d8',
  roof: '#c9634a',
  ink: '#333b47',
  water: '#6fb7cf',
}

// El único material de los props: el color va en los vértices.
export const MATTE = new THREE.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 0.95,
  metalness: 0,
})

// Colores de los modelos descargados, por nombre de material de cada archivo.
const REMAP = {
  '/Tree.glb': { mat9: P.leaf, mat20: P.trunk },
  '/House.glb': {
    Main: P.roof,
    Walls: P.cream,
    Stone: P.stone,
    Wood: P.trunk,
    Wood_Light: P.wood,
  },
  '/Resource_Rock_1.fbx': { Stone: P.stone },
}

// Lleva un modelo al material y la paleta del mundo (una vez por origen).
const done = new WeakSet()
export function restyle(source, url) {
  if (done.has(source)) return source
  done.add(source)
  const map = REMAP[url]
  source.traverse((o) => {
    if (!o.isMesh) return
    const next = (m) =>
      new THREE.MeshStandardMaterial({
        name: m.name,
        color: map?.[m.name] ?? m.color,
        map: m.map,
        roughness: 0.95,
        flatShading: true,
      })
    o.material = Array.isArray(o.material) ? o.material.map(next) : next(o.material)
  })
  return source
}
