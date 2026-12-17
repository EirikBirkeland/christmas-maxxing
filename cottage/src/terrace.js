import * as T from 'three'
import { PI, V, cos, sin, box, put, rod, beam, wood, gold, block, floor, noise, frost } from './world.js'
import { lantern } from './christmas.js'
import { cocoa } from './interiorTable.js'
import { fabric } from './interiorTextiles.js'
import { contact, turned } from './interiorCraft.js'
import { warm } from './illumination.js'

// Snow in the porch shadow settles in little broken ridges.
const snowDust = new T.MeshStandardMaterial({ roughness: 0.94, emissive: 0x1b2943 })
const patch = new T.SphereGeometry(1, 30, 12)
const surface = patch.attributes.position
for (let i = 0; i < surface.count; i++) {
  const x = surface.getX(i),
    y = surface.getY(i),
    z = surface.getZ(i)
  const crust = noise.noise(x * 6, y * 2, z * 3)
  surface.setXYZ(i, x, 0.08 + y * (1 + 0.38 * crust), z * (1 + 0.29 * crust))
}
patch.computeVertexNormals()
function powder(x, y, z, w, h, d, angle = 0) {
  put(patch, snowDust, frost, [x, y, z], [w, h, d], [0, angle, 0])
}

const larch = 0xaf6131,
  heartwood = 0x773720,
  brass = 0xcb9142
const center = -3.015
const seat = floor + 0.46
const tilt = -0.157
const railZ = (y) => 4.026 + Math.tan(tilt) * (y - seat)
const plank = new T.Shape()
plank.moveTo(-0.068, 0)
plank.lineTo(-0.068, 0.27)
plank.quadraticCurveTo(-0.032, 0.305, -0.068, 0.36)
plank.lineTo(-0.068, 0.424)
plank.quadraticCurveTo(0, 0.447, 0.068, 0.424)
plank.lineTo(0.068, 0.36)
plank.quadraticCurveTo(0.032, 0.305, 0.068, 0.27)
plank.lineTo(0.068, 0)
plank.closePath()
const heart = new T.Path()
heart.moveTo(0, 0.348)
heart.bezierCurveTo(0.035, 0.382, 0.063, 0.333, 0, 0.29)
heart.bezierCurveTo(-0.063, 0.333, -0.035, 0.382, 0, 0.348)
plank.holes.push(heart)
const splat = new T.ExtrudeGeometry(plank, {
  depth: 0.028,
  bevelThickness: 0.002,
  bevelSize: 0.002,
  bevelSegments: 2,
  curveSegments: 10,
})
const uv = splat.attributes.uv
for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 1.34, uv.getX(i) * 3 + 0.5)

function bench() {
  block(center, 4.244, 1.704, 0.674, floor, 1.32)
  contact(center, floor, 4.244, 2.07, 0.98)
  box(center, 0.722, 4.483, 1.55, 0.115, 0.046, heartwood, wood)
  box(center, 0.722, 4.02, 1.55, 0.115, 0.046, heartwood, wood)
  for (const side of [-1, 1]) {
    const x = center + side * 0.782
    beam([x, floor, 4.102], [x, 1.302, railZ(1.302)], 0.074, 0.074, heartwood)
    box(x, 0.676, 4.456, 0.076, 0.632, 0.076, heartwood, wood)
    for (const z of [4.102, 4.456]) {
      box(x, 0.407, z, 0.08, 0.038, 0.08, larch, wood)
      contact(x, floor, z, 0.243)
    }
    box(x, 0.728, 4.256, 0.073, 0.101, 0.528, heartwood, wood)
    box(x, 1.015, 4.253, 0.112, 0.058, 0.631, larch, wood)
    for (const z of [4.008, 4.468]) {
      rod([x, 1.044, z], [x, 1.046, z], 0.0075, brass, gold)
    }
    for (const h of [0.699, 0.738, 0.94]) {
      rod([x, h, 4.49], [x, h, 4.498], 0.008, brass, gold)
    }
    powder(x, 1.044, 4.189, 0.207, 0.028, 0.051, PI / 2)
  }
  for (let i = 0; i < 5; i++) {
    const z = 4.096 + i * 0.099
    box(center, seat - 0.021, z, 1.465, 0.042, 0.094, i % 2 ? larch : 0x9a4e2b, wood)
    for (const side of [-1, 1]) {
      const x = center + side * 0.686
      rod([x, seat, z], [x, seat + 0.002, z], 0.006, brass, gold)
    }
  }
  for (const y of [0.835, 1.061]) {
    box(center, y, railZ(y) - 0.018, 1.59, 0.074, 0.038, heartwood, wood, [tilt, 0, 0])
  }
  for (let i = -4; i <= 4; i++) {
    const x = center + i * 0.16
    put(splat, wood, i % 3 === 0 ? 0xb06639 : larch, [x, seat - 0.006, railZ(seat)], [1, 1, 1], [tilt, 0, 0])
    rod([x, 1.062, railZ(1.062) + 0.021], [x, 1.062, railZ(1.062) + 0.032], 0.0055, brass, gold)
  }
  box(center, 1.27, railZ(1.27), 1.69, 0.05, 0.086, heartwood, wood)
  powder(center + 0.338, 1.295, railZ(1.27), 0.5, 0.037, 0.046)
  powder(center - 0.766, 1.295, railZ(1.27), 0.079, 0.023, 0.043)
  powder(center - 0.612, seat, 4.108, 0.099, 0.024, 0.068)
  powder(center + 0.542, seat, 4.119, 0.208, 0.043, 0.101, 0.16)
}

// A long folded throw falls either side of the top rail, bunches in the
// angle of the seat and trails over the front slat.
const contour = new T.CatmullRomCurve3(
  [
    [1.092, 3.871],
    [1.253, 3.883],
    [1.311, 3.915],
    [1.313, 3.989],
    [1.26, 4.041],
    [0.909, 4.097],
    [0.851, 4.134],
    [0.859, 4.217],
    [0.84, 4.394],
    [0.833, 4.528],
    [0.793, 4.569],
    [0.579, 4.602],
  ].map(([y, z]) => V(0, y, z)),
)
function throwRug() {
  const cloth = new T.PlaneGeometry(1, 1, 48, 100)
  const { position, uv } = cloth.attributes
  const edge = []
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    const p = contour.getPointAt(1 - v)
    const tangent = contour.getTangentAt(1 - v)
    const fold = 0.012 + 0.009 * sin(21 * u + v * 2) + 0.004 * cos(47 * u - v * 3)
    p.y += fold * tangent.z
    p.z -= fold * tangent.y
    p.x = center - 0.405 + (u - 0.5) * 0.492 + 0.026 * cos(v * 4)
    p.y += 0.017 * sin(8 * u) * (1 - v) ** 7
    position.setXYZ(i, p.x, p.y, p.z)
    uv.setX(i, 0.315 * u + 0.341)
    if (v === 0) edge.push(p)
  }
  cloth.computeVertexNormals()
  const blanket = fabric.clone()
  blanket.side = T.DoubleSide
  put(cloth, blanket, 0xffffff, [0, 0, 0], [1, 1, 1])
  warm(center - 0.432, 1.162, 4.437, 1.054, 0.47)
  edge.forEach((p, i) => {
    const tip = V(0.005 * cos(i), -0.044 - 0.009 * sin(3 * i), 0.007).add(p)
    rod(p.toArray(), tip.toArray(), 0.0029, i % 8 < 3 ? 0xffe4bf : 0x921e24)
  })
}

// A small three-legged stool by the armrest keeps the steps clear.
function stool() {
  const x = -1.875,
    z = 4.351,
    y = 0.886
  block(x, z, 0.45, 0.45, floor, 1.32)
  contact(x, floor, z, 0.64)
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3 - 0.38
    const foot = [x + 0.194 * cos(a), floor, z + 0.194 * sin(a)]
    rod(foot, [x + 0.131 * cos(a), y - 0.046, z + 0.131 * sin(a)], 0.024, heartwood, wood)
    contact(foot[0], floor, foot[2], 0.148)
  }
  const top = turned(
    [
      [0, -0.061],
      [0.202, -0.061],
      [0.21, -0.054],
      [0.213, -0.039],
      [0.22, -0.038],
      [0.226, -0.031],
      [0.226, -0.009],
      [0.221, -0.002],
      [0.208, 0],
      [0, 0],
    ],
    64,
  )
  put(top, wood, larch, [x, y, z], [1, 1, 1])
  put(new T.TorusGeometry(0.225, 0.002, 6, 64), gold, brass, [x, y - 0.023, z], [1, 1, 1], [PI / 2, 0, 0])
  contact(x - 0.051, y, z - 0.063, 0.26)
  lantern(x - 0.051, y - 0.018, z - 0.063, 0.322)
  cocoa(x + 0.021, y + 0.001, z + 0.096)
  warm(x - 0.051, y + 0.16, z - 0.063, 1.1, 1.07)
}
bench()
throwRug()
stool()
for (let i = 0; i < 25; i++) {
  if (i > 9 && i < 14) continue
  const x = -4.89 + 0.14 * i
  const amount = 0.55 + 0.45 * cos(0.56 * i)
  powder(
    x,
    floor,
    5.746 + 0.015 * cos(6 * i),
    0.157,
    0.011 + amount * 0.039,
    0.038 + amount * 0.12,
    sin(i) * 0.2,
  )
}
