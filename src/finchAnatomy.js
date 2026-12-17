import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, PI, sin, cos } from './world.js'

function geometry(vertices, colors, indices) {
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}
const scales = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, side: T.DoubleSide })
function digit(points, radius, c, talon = false) {
  const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
  const count = talon ? 8 : 30,
    sides = 9
  const frames = path.computeFrenetFrames(count, false)
  const vertices = [],
    colors = [],
    indices = []
  const color = new T.Color(c)
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const plate = i % 3 === 1
    const joint = cos(t * 4 * PI)
    const r = radius * (talon ? 1.02 - t ** 1.58 : (1 - 0.39 * t + 0.12 * joint) * (plate ? 1 : 0.93))
    const light = talon ? 0.74 + t * 0.53 : (plate ? 0.8 : 1.17) + 0.12 * joint
    const p = path.getPointAt(t)
    for (let j = 0; j < sides; j++) {
      const theta = (j * 2 * PI) / sides
      const v = p
        .clone()
        .addScaledVector(frames.normals[i], r * cos(theta))
        .addScaledVector(frames.binormals[i], r * sin(theta))
      vertices.push(...v.toArray())
      colors.push(color.r * light, color.g * light, color.b * light)
      if (i) {
        const a = i * sides + j
        const b = i * sides + ((j + 1) % sides)
        indices.push(a - sides, b - sides, b, a - sides, b, a)
      }
    }
  }
  return geometry(vertices, colors, indices)
}

export function feet(root, male) {
  const shapes = []
  for (const s of [-1, 1]) {
    const u = s * (male ? 10.1 : 9.25)
    const twist = (male ? -1 : 1) * s
    const ankle = [u, 10.45, twist * 0.8]
    const bend = u + s * 0.82
    shapes.push(digit([[u * 0.86, 34, 1], [bend, 22, -3.37], [u, 16, -2], ankle], 1.66, 0x756563))
    // Three forward toes around a 9.4 mm radius branch and one opposing hallux.
    for (const toe of [-1, 0, 1]) {
      const offset = toe * 4.2
      const curl = toe === 0 ? 1.95 : 1.48 + 0.12 * twist
      const points = [ankle]
      for (let i = 1; i <= 7; i++) {
        const theta = (i * curl) / 7
        points.push([
          u + offset * sin((PI * 0.54 * i) / 7) + 0.45 * s,
          10.05 * cos(theta),
          10.05 * sin(theta),
        ])
      }
      shapes.push(digit(points, 0.966, 0x82706d))
      const [x, y, z] = points.at(-1)
      shapes.push(
        digit(
          [
            [x, y, z],
            [x + 0.18, y - 1.67, z - 0.01],
            [x + 0.12, y - 3.74, z - 1.39],
            [x, y - 4.33, z - 2.38],
          ],
          0.707,
          0x4a4141,
          true,
        ),
      )
    }
    const claw = [
      [u, 10.23, 0],
      [u - 0.86 * s, 8.2, -5.4],
      [u - s * 1.2, 3.4, -9.52],
      [u - s * 1.58, -1.2, -9.8],
    ]
    shapes.push(digit(claw, 1.18, 0x806d6a))
    shapes.push(digit([claw.at(-1), [u - s, -4, -9.15], [u - s, -6.36, -7.05]], 0.84, 0x433339, true))
  }
  root.add(new T.Mesh(mergeGeometries(shapes), scales))
}

const horn = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.35 })
// Deliberately non-circular. The arched culmen overhangs a short, narrower
// mandible, both meeting along the curved seam from the mouth to the tip.
export function bill(head, lower) {
  const vertices = [],
    colors = [],
    indices = []
  const length = lower ? 13.6 : 14.8
  const tint = new T.Color(lower ? 0x48434a : 0x35323a)
  const count = 32,
    sides = 28
  for (let i = 0; i <= count; i++) {
    const u = i / count
    const x = 16.4 + u * length
    const width = (lower ? 5.98 : 6.78) * Math.pow(1 - u ** 1.46, 0.72)
    const height = lower ? -4.92 * (1 - u ** 1.7) : 7.66 * (1 - u ** 2.39) ** 0.71
    const gape = 0.44 * sin(PI * u) - 1.5 * u ** 4
    for (let j = 0; j <= sides; j++) {
      const a = (j * PI) / sides
      const v = sin(a)
      const y = gape + v * height
      const z = cos(a) * width
      const nostril = Math.exp(-((u - 0.349) ** 2 * 490 + (v - 0.63) ** 2 * 105))
      vertices.push(x, y, z * (lower ? 1 : 1 - 0.14 * nostril))
      const glimmer = 0.134 * cos(a * 12 + u * 1.4) + 0.16 * cos(a * 6)
      const light = (0.47 + 0.52 * v + 0.61 * u + glimmer) * (lower ? 1 : 1 - 0.86 * nostril)
      colors.push(light * tint.r, light * tint.g, light * tint.b)
      const k = i * (sides + 1) + j
      if (i * j) indices.push(k - sides - 2, k - 1, k, k - sides - 2, k, k - sides - 1)
    }
  }
  const mandible = new T.Mesh(geometry(vertices, colors, indices), horn)
  mandible.position.y = lower ? -4.1 : -3.7
  head.add(mandible)
  return mandible
}
