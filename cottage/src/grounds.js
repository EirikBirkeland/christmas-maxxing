import * as T from 'three'
import { watchTeddy } from './playhouse.js'
import { mischief } from './spell.js'
import {
  scene,
  ground,
  PI,
  cos,
  sin,
  V,
  put,
  canvasMap,
  box,
  beam,
  rod,
  orb,
  block,
  gold,
  wood,
  plain,
} from './world.js'
import { powder } from './snowman.js'
import { lantern, bow } from './christmas.js'
import { bead, wire, sprig } from './christmasSpruce.js'

const linen = 0xfff5df
const brass = 0xe2b059
const iron = 0x293035
const poleX = 7.32
const poleZ = 10.5
const foot = ground(poleX, poleZ)
const height = 7.38

function flagpole() {
  const point = (x, y, z) => [poleX + x, foot + y, poleZ + z]
  block(poleX, poleZ, 0.35, 0.35)
  box(...point(0, 0.02, 0), 0.37, 0.28, 0.37, 0x858786)
  powder(...point(0, 0.04, 0), 0.47, 0.19, 0.39, 0.58)
  box(...point(0, 0.18, 0), 0.24, 0.054, 0.24, iron)
  for (const side of [-1, 1]) {
    box(...point(side * 0.073, 0.395, 0), 0.018, 0.388, 0.116, iron)
    for (const other of [-1, 1]) {
      rod(
        point(0.087 * side, 0.2, 0.087 * other),
        point(0.087 * side, 0.23, 0.087 * other),
        0.011,
        0x7d7570,
        gold,
      )
    }
  }
  for (const y of [0.265, 0.536]) rod(point(-0.091, y, 0), point(0.091, y, 0), 0.014, 0x929599, gold)
  const mast = new T.CylinderGeometry(0.034, 0.073, height - 0.2, 28)
  put(mast, plain, linen, point(0, height / 2 + 0.1, 0), [1, 1, 1])
  for (const y of [height - 0.065, height - 0.01])
    rod(point(0, y, 0), point(0, y + 0.019, 0), 0.046, brass, gold)
  orb(...point(0, height + 0.081, 0), 0.083, brass, gold)
  // The halyard returns to the cleat just above shoulder height.
  rod(point(0.066, 1.44, 0), point(0.114, 1.44, 0), 0.018, iron)
  rod(point(0.127, 1.35, 0), point(0.102, 1.44, 0), 0.009, brass, gold)
  rod(point(0.127, 1.53, 0), point(0.102, 1.44, 0), 0.009, brass, gold)
  rod(point(0, height - 0.077, 0), point(0.092, height - 0.077, 0), 0.014, iron)
  for (const side of [-1, 1]) {
    const z = side * 0.012
    const pulley = point(0.088, height - 0.077, z)
    wire(point(0.1, 1.44, z), pulley, 0.0047, linen)
    bead(...pulley, 0.012, brass, gold)
  }
  for (let i = 0; i < 6; i++) {
    const y = 1.413 + i * 0.011
    rod(point(0.107, y, 0), point(0.107, y + 0.007, 0), 0.025, linen)
  }
  for (const y of [height - 0.187, height - 1.537]) {
    rod(point(0.09, y, 0), point(0.142, y, 0), 0.008, brass, gold)
    bead(...point(0.091, y, 0), 0.013, brass, gold)
  }
}

// The two edges of the blue cross are each bordered by one unit of white.
const ensign = canvasMap(704, (ctx, n) => {
  ctx.fillStyle = '#c8102e'
  ctx.fillRect(0, 0, n, n)
  for (const [ink, half] of [
    ['#fffef9', 2],
    ['#00205b', 1],
  ]) {
    ctx.fillStyle = ink
    ctx.fillRect((8 - half) * 32, 0, 64 * half, n)
    ctx.fillRect(0, (8 - half) * 44, n, 88 * half)
  }
  for (let i = 0; i < n; i += 3) {
    ctx.fillStyle = '#17224412'
    ctx.fillRect(0, i, n, 1)
    ctx.fillRect(i, 0, 1, n)
  }
  ctx.strokeStyle = '#f4dbb4b5'
  ctx.setLineDash([2, 1.6])
  for (const inset of [3, 6]) ctx.strokeRect(inset, inset, n - inset * 2, n - inset * 2)
  ctx.fillStyle = '#e2d7c9'
  ctx.fillRect(0, 0, 9, n)
})
ensign.colorSpace = T.SRGBColorSpace
ensign.anisotropy = 8
const columns = 48
const rows = 22
const flagGeometry = new T.PlaneGeometry(1, 1, columns, rows)
const cloth = flagGeometry.attributes.position
cloth.setUsage(T.DynamicDrawUsage)
flagGeometry.attributes.normal.setUsage(T.DynamicDrawUsage)
const fabric = new T.MeshStandardMaterial({
  map: ensign,
  side: T.DoubleSide,
  roughness: 0.93,
  emissiveMap: ensign,
  emissive: 0x787882,
})
const flag = new T.Mesh(flagGeometry, fabric)
flag.position.set(poleX + 0.134, foot + height - 0.16, poleZ)
flagGeometry.boundingSphere = new T.Sphere(V(0.85, -0.84, 0), 1.92)
scene.add(flag)

// Walk the folds across each row by arc length. The cloth can billow and
// fall under its own weight without stretching the cross as the wind turns.
export function grounds(t) {
  watchTeddy(t, mischief.value)
  cast.color.setRGB(1 - 0.2 * mischief.value, 1 - mischief.value * 0.5, 1 - mischief.value * 0.44)
  const gust = 0.52 + 0.29 * sin(t * 0.88) + 0.16 * cos(t * 1.19)
  const breeze = 0.21 * sin(0.71 * t) + 0.33
  const step = (1.4 * 22) / 16 / columns
  for (let row = 0; row <= rows; row++) {
    const v = row / rows
    let x = 0,
      y = -1.4 * v,
      z = 0
    let i = row * (columns + 1)
    cloth.setXYZ(i, x, y, z)
    for (let col = 1; col <= columns; col++) {
      const u = col / columns
      const phase = u * 11 - t * 3.5 + v * 1.9
      const ripple = sin(phase * 2.14 + v * 2.4 + t * 1.25)
      const curl = sin(phase) * (0.48 + 0.17 * gust) + 0.22 * ripple
      const yaw = breeze + curl * (0.58 + 0.76 * u)
      const lift = u * (0.44 * gust - 0.57 + 0.28 * cos(phase) + 0.14 * ripple)
      x += step * cos(yaw) * cos(lift)
      y += step * sin(lift)
      z += step * sin(yaw) * cos(lift)
      cloth.setXYZ(++i, x, y, z)
    }
  }
  cloth.needsUpdate = true
  flagGeometry.computeVertexNormals()
}

// The gate sits outside the baked candle field. Tint the ground beneath
// each lantern with a small patch following the slope of the snow.
const cast = new T.MeshBasicMaterial({
  blending: T.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  vertexColors: true,
})
function castLight(x, z) {
  const patch = new T.PlaneGeometry(2.68, 2.68, 16, 16)
  patch.rotateX(-PI / 2)
  const p = patch.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getZ(i)
    const d = Math.max(0, 1 - (u * u + v * v) / 1.7956)
    const a = 0.42 * d * d * d
    colors.push(a, a * 0.437, a * 0.13)
    p.setXYZ(i, x + u, ground(x + u, z + v) + 0.047, z + v)
  }
  patch.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(new T.Mesh(patch, cast))
}

const outline = new T.Shape()
outline.moveTo(-0.041, 0)
outline.lineTo(-0.041, 0.822)
outline.lineTo(-0.015, 0.868)
outline.quadraticCurveTo(0, 0.893, 0.015, 0.868)
outline.lineTo(0.041, 0.822)
outline.lineTo(0.041, 0)
outline.closePath()
const paling = new T.ExtrudeGeometry(outline, {
  depth: 0.021,
  bevelSize: 0.002,
  bevelThickness: 0.002,
  bevelSegments: 1,
  curveSegments: 4,
})
paling.translate(0, 0, -0.01)

function fencePost(x, z, gate) {
  const y = ground(x, z)
  const width = gate ? 0.166 : 0.114
  const h = gate ? 1.14 : 1.014
  box(x, y + h / 2 - 0.06, z, width, h + 0.12, width, linen, wood)
  box(x, y + h - 0.077, z, width + 0.023, 0.034, width + 0.023, linen, wood)
  box(x, y + h, z, width + 0.058, 0.054, width + 0.058, linen, wood)
  if (gate) {
    lantern(x, y + h + 0.004, z, 0.415)
    castLight(x, z)
  } else {
    orb(x, y + h + 0.014, z, 0.108, 0xe2efff, plain, 0.062, 0.098)
  }
  orb(x, y + 0.012, z, 0.228, gate ? 0xffdec7 : 0xe2efff, plain, 0.149, 0.21)
  block(x, z, width, width)
}

// Each bay follows the grade. Only the two rails climb, the pickets stay plumb.
function bay(start, end, gate = false) {
  const [x, z] = start
  const dx = end[0] - x,
    dz = end[1] - z
  const len = Math.hypot(dx, dz)
  const angle = -Math.atan2(dz, dx)
  const y = ground(x, z)
  const dy = gate ? 0 : ground(...end) - y
  const at = (t, h, offset = 0) => [
    x + dx * t + offset * sin(angle),
    y + dy * t + h,
    z + dz * t + offset * cos(angle),
  ]
  const count = Math.round((len - 0.14) / 0.135)
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1)
    const crown = gate ? 0.132 * sin(PI * t) : 0.006 * cos(33 * i + x)
    const height = 1 + crown
    put(paling, wood, i % 4 === 2 ? 0xf5ebdb : linen, at(t, 0.064), [1, height, 1], [0, angle, 0])
    if (sin(x + i * 1.07) + cos(i * 2.42) > -0.18)
      orb(...at(t, 0.056 + height * 0.882), 0.032, 0xe2efff, plain, 0.012 + 0.008 * sin(i), 0.024)
    for (const h of [0.26, 0.707]) bead(...at(t, h, -0.013), 0.005, 0x585152, gold)
  }
  const slope = Math.atan2(dy, len)
  for (const h of [0.26, 0.707]) {
    box(...at(0.5, h, 0.03), Math.hypot(len, dy), 0.085, 0.047, linen, wood, [0, angle, slope, 'YXZ'])
    if (h > 0.6)
      box(...at(0.5, h + 0.05, 0.032), Math.hypot(len, dy), 0.019, 0.046, 0xd5e4f5, plain, [
        0,
        angle,
        slope,
        'YXZ',
      ])
  }
  const sections = Math.ceil(len / 0.44)
  for (let i = 0; i < sections; i++) {
    const [cx, , cz] = at((i + 0.5) / sections, 0)
    block(cx, cz, Math.abs(dx) / sections + 0.07, Math.abs(dz) / sections + 0.07)
  }
  if (!gate) return
  beam(at(0.03, 0.26, 0.084), at(0.97, 0.707, 0.084), 0.067, 0.043, linen)
  for (const h of [0.26, 0.707]) {
    box(...at(0.135, h, -0.022), 0.388, 0.048, 0.016, iron, gold, [0, angle, 0])
    rod(at(0, h - 0.065, -0.024), at(0, h + 0.065, -0.024), 0.018, iron, gold)
    for (const t of [0.046, 0.126, 0.203]) bead(...at(t, h, -0.031), 0.009, 0x867057, gold)
  }
  box(...at(0.954, 0.743, -0.035), 0.188, 0.037, 0.021, iron, gold, [0, angle, 0])
  // A small tied bundle of cut spruce on the garden side of the open gate.
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4
    sprig(
      at(0.47, 0.77, -0.032),
      at(0.47 + 0.114 * sin(a), 0.43 + 0.15 * cos(a), -0.082 - 0.041 * sin(3 * a)),
      0.064,
      0x285a34,
      a,
    )
    if (i % 3 === 0) bead(...at(0.47 + 0.048 * sin(a), 0.57 + 0.075 * cos(a), -0.143), 0.018, 0xbf1019, gold)
  }
  bow(...at(0.47, 0.721, -0.114), 0.247, angle + PI)
}

function gardenFence() {
  const left = [-0.91, 30],
    right = [0.91, 30]
  const runs = [
    [
      [-8.72, 18.6],
      [-8.06, 20.35],
      [-7.17, 22.12],
      [-6.22, 23.79],
      [-5.11, 25.42],
      [-3.946, 26.99],
      [-2.805, 28.31],
      [-1.836, 29.42],
      left,
    ],
    [
      right,
      [2.48, 29.95],
      [4.12, 29.82],
      [5.73, 29.86],
      [7.39, 29.67],
      [9.05, 29.11],
      [10.44, 28.04],
      [11.45, 26.54],
      [11.9, 24.72],
    ],
  ]
  for (const row of runs) {
    row.forEach((post, i) => {
      fencePost(...post, post === left || post === right)
      if (i) bay(row[i - 1], post)
    })
  }
  bay([-0.804, 29.936], [-0.43, 28.365], true)
}
// Small junipers at the ends where the garden meets the wood.
const cushion = new T.SphereGeometry(1, 10, 7)
function juniper(x, z, r, h) {
  const y = ground(x, z)
  const root = [x, y, z]
  const green = 0x325e4f
  block(x, z, r * 1.21, r * 1.21)
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4 + x
    const extension = Math.sqrt((i + 0.5) / 23)
    const u = r * extension * cos(a),
      w = r * extension * sin(a)
    const top = h * (1 - extension * extension * 0.62 + 0.09 * sin(i * 7))
    const branch = [x + u, y + top, z + w]
    const pivot = [x + u * 0.61, y + top * 0.58, z + w * 0.61]
    wire(root, pivot, 0.022, 0x4a3628, wood)
    sprig(pivot, branch, r * 0.36, green, a)
    for (const side of [-1, 1]) {
      const spray = [x + u * 1.27 + side * w * 0.28, y + top * 0.8, z + w * 1.27 - side * u * 0.28]
      sprig(pivot, spray, r * 0.29, green, i * 3)
    }
    if (i % 4 !== 1) {
      const size = r * (0.29 + 0.09 * sin(i * 12))
      put(cushion, plain, 0xe0f0ff, branch, [size, size * 0.48, size * 1.37], [0, a, 0.146 * cos(i)])
    }
  }
}
flagpole()
grounds(0)
gardenFence()
for (const [x, z, r, h] of [
  [-8.73, 17.72, 0.691, 1.19],
  [-8.18, 18.67, 0.602, 0.81],
  [-8.02, 17.64, 0.515, 0.43],
  [-6.39, 22.36, 0.59, 0.69],
  [-6.161, 22.98, 0.377, 0.52],
  [11.21, 23.79, 0.91, 1.47],
  [11.18, 24.81, 0.82, 1.09],
  [10.37, 24.35, 0.624, 0.663],
  [8.63, 28.42, 0.58, 0.941],
  [7.96, 28.89, 0.486, 0.532],
])
  juniper(x, z, r, h)
