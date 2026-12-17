import * as T from 'three'

// Keep the full and simplified meshes ready so a switch doesn't rebuild the
// scenery. Instances share the same materials, transforms and animations.
const alternatives = new Map()
export function lighter(full, reduced) {
  alternatives.set(full, reduced)
  return full
}

// Snow and firs can reuse the original vertices, UVs and lighting.
export function reindex(full, indices) {
  const reduced = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(full.attributes)) reduced.setAttribute(name, attribute)
  reduced.setIndex(indices)
  return lighter(full, reduced)
}

export function geometryDetail(scene) {
  const switches = []
  scene.traverse((mesh) => {
    const full = mesh.geometry
    if (alternatives.has(full)) switches.push({ mesh, full, reduced: alternatives.get(full) })
  })
  return (detail) => {
    for (const { mesh, full, reduced } of switches) mesh.geometry = detail === 2 ? reduced : full
  }
}
