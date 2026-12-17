import { lighter } from './detail.js'
import * as T from 'three'
import { V, PI, sin, cos, put, rod, plain, wood, block, range, random } from './world.js'

// Unit-length spray. A woody rachis, two opposed ranks of lateral twigs and
// a whorl of needles on each twig. The local Y axis follows the shoot.
function firSpray(stride) {
  const points = [],
    colors = []
  function triangle(a, b, c, shade, light) {
    points.push(...a, ...b, ...c)
    colors.push(shade, shade, shade, shade, shade, shade, light * 0.94, light, light * 0.81)
  }
  triangle([0.034, 0, 0], [-0.034, 0, 0], [0, 1, 0], 0.14, 0.51)
  triangle([0, 0, 0.083], [0, 0, -0.083], [0, 1, 0], 0.14, 0.42)
  const rankStep = stride === 1 ? 1 : 2
  for (const s of [-1, 1]) {
    for (let rank = 0; rank < 4; rank += rankStep) {
      const height = 0.018 + rank * 0.17 + (s + 1) * 0.032
      const width = (1 - height) * s
      const bend = sin(rank * 11 + s) * 0.31
      const reach = 0.38 - height * 0.18
      const tip = [width, height + reach, bend]
      triangle([0, height, -0.093], [0, height, 0.093], tip, 0.19, 0.45)
      triangle([0, height - 0.03, 0], [0, height + 0.12, 0], tip, 0.18, 0.53)
      for (let i = 0; i < 9; i += stride) {
        const u = i / 10,
          a = i * 2.4 + rank * 3.8,
          f = 0.28 * (1 - u * 0.63)
        const root = width * u,
          y = height + reach * u,
          z = bend * u
        triangle(
          [root, y - 0.026 * stride, z],
          [root, y + 0.035 * stride * rankStep, z],
          [root + width * 0.27 + cos(a) * f, y + 0.07 + sin(a) * f * 0.36, z + sin(a) * f],
          0.22 + 0.14 * u,
          0.74 + 0.47 * u + 0.25 * cos(a),
        )
      }
    }
  }
  for (let i = 0; i < 19; i += stride) {
    const t = i / 19,
      a = i * 2.4,
      r = 0.49 - t * 0.29,
      y = 0.58 + t * 0.35
    triangle(
      [0.1 * cos(a), y, -0.07 * sin(a)],
      [-0.1 * cos(a), y, 0.07 * sin(a)],
      [r * sin(a), y + 0.099, r * cos(a)],
      0.28,
      1.19,
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
const spray = lighter(firSpray(1), firSpray(3))
const foliage = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.9 })
const up = V(0, 1, 0)
export function sprig(a, b, width, tint, roll = 0) {
  const axis = V(...b).sub(V(...a))
  const rotation = new T.Quaternion().setFromUnitVectors(up, axis.clone().normalize())
  rotation.multiply(new T.Quaternion().setFromAxisAngle(up, roll))
  put(spray, foliage, tint, a, [width, axis.length(), width], rotation)
}

// A strand is a few millimetres thick. Leave out end caps inside the next
// socket or overlapping twig and keep the wire cross-section pentagonal.
const strand = new T.CylinderGeometry(1, 1, 1, 5, 1, true)
const berry = lighter(new T.SphereGeometry(1, 10, 7), new T.SphereGeometry(1, 6, 4))
export function bead(x, y, z, r, tint, material = plain) {
  put(berry, material, tint, [x, y, z], [r, r, r])
}
export function wire(a, b, r, tint, material = plain) {
  const axis = V(...b).sub(V(...a))
  const length = axis.length()
  const rotation = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
  put(
    strand,
    material,
    tint,
    a.map((v, i) => (v + b[i]) / 2),
    [r, length, r],
    rotation,
  )
}

export function spruce(x, y, z, h) {
  const phase = range(0, 6)
  const at = (t, a, k) => {
    const r = h * 0.31 * (1 - t) ** 0.79 * k
    return [x + r * cos(a), y + h * t, z + r * sin(a)]
  }
  rod([x, y, z], [x, y + h, z], 0.025 * h, 0x493129, wood, true)
  block(x, z, h * 0.15, h * 0.15, y - 0.3, y + h)
  // Draw these separately to keep the seed of other garden details stable.
  const shoots = Array.from({ length: 3500 }, () => [random(), random(), random()])
  const greens = [0x235f36, 0x387f46, 0x29844c, 0x519b52, 0x538a41]
  let index = 0
  for (let tier = 0; tier < 13; tier++) {
    const t = 0.131 + 0.065 * tier
    const count = 27 - tier
    for (let i = 0; i < count; i++) {
      const a = phase + tier * 2.4 + (i * 2 * PI) / count
      const reach = range(1.015, 1.191)
      const rise = 0.017 * sin(11 * a)
      const root = at(t + 0.046, a, 0)
      const elbow = at(t + rise - 0.016, a + 0.047, reach * 0.74)
      const tip = at(t + rise, a, reach)
      wire(root, elbow, 0.0035 * h, 0x543224, wood)
      wire(elbow, tip, 0.0019 * h, 0x543224, wood)
      const length = 1 - t * 0.48
      const roll = PI / 2 - a
      sprig(elbow, tip, 0.031 * h * length, greens[i % 5], roll)
      // New growth turns up at the tip while the inner twigs droop.
      sprig(tip, at(t + rise + 0.023, a, reach + 0.081), 0.014 * h, greens[3], roll)
      const fanSize = tier === 0 && i < 17 ? 14 : tier < 9 ? 13 : 12
      for (let j = 0; j < fanSize; j++) {
        const [u, v, w] = shoots[index++]
        const side = j % 2 === 0 ? 1 : -1
        const f = j / 13
        const offset = side * (0.13 + 0.15 * w) * (1 - 0.55 * f)
        const base =
          j < 8
            ? V(...root).lerp(V(...elbow), 0.38 + 0.08 * j)
            : V(...elbow).lerp(V(...tip), 0.05 + 0.16 * (j - 8))
        const drop = (0.044 + 0.028 * v) * length * (1 - f) - 0.021 * f
        const end = at(t + rise - drop, a + offset, reach * (0.64 + 0.35 * f + 0.07 * u))
        const tint = greens[Math.floor(v * greens.length)]
        sprig(base.toArray(), end, h * length * (0.031 + 0.012 * u), tint, roll + 0.47 * side)
      }
    }
  }
  for (let i = 0; i < 180; i++) {
    const t = range(0.901, 0.985)
    sprig(at(t, i, 0.17), at(t + 0.014, i, 1.15), h * 0.013, greens[i % 5], i)
  }
  return at
}
