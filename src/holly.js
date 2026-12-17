import { lighter } from './detail.js'
import * as T from 'three'
import { V, PI, cos, sin, random, range, ground, block, put, wood, bulb, gold } from './world.js'
import { powder } from './snowman.js'
import { wire } from './christmasSpruce.js'

// A branch has two ranks of cupped, serrated leaves. Midribs catch the
// nearby bulbs. The darker, lower pairs sit in the shade of the shoot.
function holly(stride) {
  const points = [],
    colors = [],
    faces = []
  function leaf(root, a, h, length) {
    const forward = V(cos(a), h, sin(a)).normalize()
    const across = V(-sin(a), 0, cos(a))
    const start = points.length / 3
    const edges =
      stride === 1 ? [0.02, 0.36, 0.26, 0.49, 0.31, 0.46, 0.24, 0.31, 0.01] : [0.02, 0.43, 0.36, 0.35, 0.01]
    edges.forEach((width, i) => {
      const t = i / (edges.length - 1)
      for (const side of [-1, 0, 1]) {
        const point = root.clone().addScaledVector(forward, length * t)
        point.addScaledVector(across, length * width * side)
        point.y += length * (0.19 * sin(PI * t) - 0.3 * width * Math.abs(side) + 0.05 * side * sin(a * 11))
        points.push(...point.toArray())
        const light = 0.42 + root.y * 0.57 + t * 0.26
        colors.push((side ? 0.52 : 1.03) * light, light, (side ? 0.82 : 0.6) * light)
      }
      if (i) {
        const k = start + 3 * i
        faces.push(k - 3, k, k + 1, k - 3, k + 1, k - 2, k - 2, k + 1, k + 2, k - 2, k + 2, k - 1)
      }
    })
  }
  for (let i = 0; i < 12; i += stride) {
    const a = i * 2.4
    const t = i / 12
    leaf(V(0, t, 0), a, 0.28 + 0.45 * sin(i * 3.7) + t * 0.45, 0.59 - 0.21 * t)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}
const spray = lighter(holly(1), holly(2))
const wax = new T.MeshStandardMaterial({
  emissive: 0x07170c,
  roughness: 0.37,
  vertexColors: true,
  side: T.DoubleSide,
})
const leafTones = [0x41915c, 0x428346, 0x3c7c41, 0x3b805e, 0x408246]
const berry = new T.SphereGeometry(1, 7, 4)
const scarlet = [0xc80919, 0xe71f2a, 0x9d0d18, 0xcd2331]

function cluster(root, end, width, index) {
  const direction = end.clone().sub(root)
  const length = direction.length()
  const tilt = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), direction.normalize())
  tilt.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), index * 3.79))
  wire(root.toArray(), end.toArray(), width * 0.029, 0x543d22, wood)
  put(spray, wax, leafTones[index % 5], root.toArray(), [width, length, width], tilt)
  if (index % 3 === 0) return
  const r = Math.min(0.021, 0.094 * width)
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4
    const p = end.clone().addScaledVector(direction, j * r * 0.64)
    p.x += r * cos(a)
    p.z += r * sin(a)
    put(berry, gold, scarlet[(index + j) % 4], p.toArray(), [r, r, r])
  }
}
export function shrub(x, z, h, w) {
  const base = ground(x, z)
  const center = V(x, base - 0.031, z)
  for (let i = 0; i < 32; i++) {
    const a = random() * PI * 2,
      r = Math.sqrt(random()),
      size = w * range(0.17, 0.42)
    const p = x + r * w * cos(a),
      q = z + r * w * sin(a)
    const top = base + h * (1 - 0.46 * r * r) * range(0.75, 1.12)
    const tip = V(p, top, q)
    const fork = center.clone().lerp(tip, 0.44)
    wire(center.toArray(), fork.toArray(), size * 0.056, 0x4c341e, wood)
    cluster(fork, tip, 0.37 * w, i)
    const shoot = tip.clone()
    shoot.x += 0.29 * w * cos(a + 0.26)
    shoot.z += 0.29 * w * sin(a + 0.26)
    shoot.y -= h * 0.18
    cluster(fork, shoot, 0.36 * w, i + 4)
    const low = fork.clone().lerp(shoot, 0.79)
    low.y = base + h * (0.058 + 0.067 * cos(i * 1.5))
    low.x += 0.108 * w * sin(a + 1)
    low.z += 0.108 * w * cos(a + 1)
    cluster(fork, low, 0.34 * w, i + 13)
    if (i % 5 !== 1) {
      powder(p, top + 0.003, q, size * 1.036, size * 0.43, size * 0.868, a)
      powder(
        p + 0.41 * size * cos(a),
        top + 0.033,
        q + 0.4 * size * sin(a),
        size * 0.686,
        size * 0.371,
        size * 0.75,
        a,
      )
    }
    if (i % 4 === 0) bulb(p, top + 0.057, q, 0.022)
  }
  block(x, z, w * 1.54, w * 1.54)
}
