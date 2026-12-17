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

// Keep the edges of a deformed grid, including its UV seam, while skipping
// intermediate rows. Adjacent patches still meet at the same outer vertices.
export function sparseGrid(shape, columns, rows, across, down) {
  const indices = []
  const width = columns + 1
  for (let row = 0; row < rows; row += down) {
    const next = Math.min(rows, row + down)
    for (let column = 0; column < columns; column += across) {
      const right = Math.min(columns, column + across)
      const a = row * width + column
      const b = next * width + column
      const c = next * width + right
      const d = row * width + right
      indices.push(a, b, d, b, c, d)
    }
  }
  return reindex(shape, indices)
}

// A pleat, chair leg or snow cap is drawn many times. Reuse the original
// shading normals even on the cheaper version of its silhouette.
function simplifyInstances(shape) {
  const { type, parameters } = shape
  if (type === 'LatheGeometry' && parameters.segments >= 16) {
    sparseGrid(
      shape,
      parameters.points.length - 1,
      parameters.segments,
      1,
      Math.floor(parameters.segments / 8),
    )
  }
  if (type === 'PlaneGeometry' || type === 'SphereGeometry') {
    const { widthSegments, heightSegments } = parameters
    if (widthSegments >= 12 && heightSegments >= 6) {
      const step = type === 'PlaneGeometry' ? 3 : 2
      sparseGrid(shape, widthSegments, heightSegments, step, step)
    }
  }
}

export function geometryDetail(scene) {
  const switches = []
  scene.traverse((mesh) => {
    const full = mesh.geometry
    if (mesh.isInstancedMesh && !alternatives.has(full)) simplifyInstances(full)
    if (alternatives.has(full)) switches.push({ mesh, full, reduced: alternatives.get(full) })
  })
  return (detail) => {
    for (const { mesh, full, reduced } of switches) mesh.geometry = detail === 2 ? reduced : full
  }
}
