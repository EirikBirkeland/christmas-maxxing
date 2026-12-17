import * as T from 'three'
import { ground, noise, roadDistance } from './world.js'
import { distantSpruces } from './forest.js'

// The walkable patch ends at 64 m. Overlap its outer rows with a coarser,
// widening grid, carrying the hills down to the fjord on the south side.
const { smoothstep, lerp } = T.MathUtils
const edge = (x, z) => Math.max(Math.abs(x), Math.abs(z))
function elevation(x, z) {
  const r = edge(x, z)
  const blend = smoothstep(r, 64, 107)
  const local = ground(x, z) - (1 - smoothstep(r, 58, 64)) * 1.3
  const ridge = noise.noise(x * 0.014, z * 0.018, 48)
  const vein = noise.noise(x * 0.052, z * 0.047, 82)
  const crest = 19 + 36 * ridge + 6 * vein + 0.08 * (r - 80)
  const shore = 59 + 7 * Math.sin(0.072 * x) + 7 * vein
  const hills = lerp(crest, -12, smoothstep(z, shore - 13, shore + 5))
  return lerp(local, hills, blend) - 38 * smoothstep(z, 64, 77) * (1 - blend)
}

function ridgeMesh() {
  const radius = 102
  const side = radius * 2 + 1
  const points = [],
    faces = [],
    colors = []
  function offset(i) {
    return i * 2 + Math.sign(i) * Math.max(0, Math.abs(i) - 46) ** 2 * 0.068
  }
  for (let row = -radius; row <= 39; row++) {
    const z = offset(row)
    for (let col = -radius; col <= radius; col++) {
      const x = offset(col)
      const y = elevation(x, z)
      const i = points.length / 3
      points.push(x, y, z)
      const shade = 1 - smoothstep(edge(x, z), 62, 139) * (0.38 + 0.32 * noise.noise(x * 0.09, z * 0.13, 52))
      colors.push(0.82 * shade, 0.9 * shade, shade)
      if (row === -radius || col === -radius) continue
      if (edge(x - 1, z - 1) < 58) continue
      faces.push(i - side - 1, i - 1, i - side, i - 1, i, i - side)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
}

// A single instanced stand of snow-laden crowns. An independent seed keeps
// the garden and its paths identical whether or not the player jumps.
function treeline() {
  let seed = 34529
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const trees = distantSpruces(4200)
  const stamp = new T.Object3D()
  const tint = new T.Color()
  let count = 0
  for (let $_ = 0; $_ < 14500 && count < trees.count; $_++) {
    const x = (random() - 0.5) * 430
    const z = random() * 275 - 213
    const r = Math.hypot(x, z)
    if (r < 45 || (z < 60 && z > -73 && roadDistance(x, z) < 3.8)) continue
    if (random() < smoothstep(r, 127, 215)) continue
    if (noise.noise(x * 0.039, z * 0.032, 19) + random() < 0.36) continue
    const y = elevation(x, z)
    if (y < -3 || y > 31) continue
    const h = 5 + random() * 9
    stamp.position.set(x, y - 1.5, z)
    stamp.scale.set(h, h, h)
    stamp.rotation.y = random() * 6.28
    stamp.updateMatrix()
    trees.setMatrixAt(count, stamp.matrix)
    trees.setColorAt(count, tint.setScalar(0.72 + 0.36 * random()))
    count++
  }
  trees.count = count
  return trees
}

export function highlands() {
  const group = new T.Group()
  group.add(ridgeMesh(), treeline())
  group.visible = false
  return group
}
