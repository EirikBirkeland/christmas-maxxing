import * as T from 'three'
import {
  ground,
  scene,
  PI,
  V,
  cos,
  sin,
  box,
  rod,
  block,
  wood,
  snow,
  put,
  bulb,
  gold,
  frost,
  canvasMap,
} from './world.js'
import { garland, bow, lantern } from './christmas.js'
import { snowman, powder } from './snowman.js'
import { bead, wire } from './christmasSpruce.js'
import { shrub } from './holly.js'
const oak = 0x77432b
snowman(-2.29, 7.35)
// Snow-capped shrubs at the flower beds and along the shed
for (const row of [
  [4.98, 0.21, 0.55, 0.36],
  [4.95, 1.04, 0.46, 0.41],
  [4.96, 1.96, 0.66, 0.36],
  [4.98, 2.85, 0.4, 0.35],
  [0.04, 3.89, 0.5, 0.58],
  [2.29, 3.92, 0.48, 0.57],
  [3.51, 3.94, 0.69, 0.55],
  [8.16, -3.79, 0.79, 0.62],
  [9.42, -3.66, 1.16, 0.91],
  [-8.21, 6.66, 0.95, 0.94],
  [-7.34, 8.05, 0.55, 0.78],
  [-9.6, 4, 1.3, 1.4],
  [9.1, 4.7, 0.93, 0.92],
  [10.04, 5.97, 0.56, 0.63],
  [-4.86, -5.18, 0.9, 0.98],
])
  shrub(...row)
// Two rough-split spruce rails pinned against the posts with iron dogs.
// All rails share the same mesh. A half turn gives the lower rail its own grain.
function splitRail() {
  const shape = new T.CylinderGeometry(1, 0.92, 1, 11, 14)
  const points = shape.attributes.position
  for (let i = 0; i < points.count; i++) {
    const p = V().fromBufferAttribute(points, i)
    const growth = 0.91 + 0.067 * sin(14 * p.y + 3 * p.x) + 0.052 * cos(7 * p.z + 9 * p.x)
    const flat = Math.min(0.59, p.x)
    points.setXYZ(i, flat * growth + 0.092 * sin(7 * p.y), p.y, p.z * growth + 0.15 * sin(7 * p.y + 2))
  }
  shape.computeVertexNormals()
  return shape
}
const rail = splitRail()
for (const side of [-1, 1]) {
  const x = 10.4 * side
  for (let i = 0; i <= 10; i++) {
    const z = -12 + i * 2.6
    if (x > 0 && z < 3) continue
    const y = ground(x, z)
    box(x, y + 0.62, z, 0.15, 1.33, 0.16, oak, wood, [0, 0.051 * sin(i * 17), 0])
    powder(x, y + 1.295, z, 0.137, 0.083, 0.13, i)
    powder(x, y + 0.059, z, 0.217, 0.114, 0.229, i)
    block(x, z, 0.14, 0.16)
    for (const h of [0.46, 0.96]) {
      box(x - side * 0.074, y + h, z, 0.013, 0.075, 0.14, 0x453938)
      for (const offset of [-0.036, 0.036]) bead(x - side * 0.086, y + h, z + offset, 0.015, 0x201e1e)
    }
    if (i === 10) continue
    const next = ground(x, z + 2.6)
    const elevation = (t) => y + (next - y) * t
    const length = Math.hypot(next - y, 2.6)
    const tilt = Math.atan2(2.6, next - y)
    for (const h of [0.46, 0.96]) {
      put(
        rail,
        wood,
        oak,
        [x, elevation(0.5) + h, z + 1.3],
        [0.081, length, 0.069],
        [tilt, h < 0.8 ? PI : 0, 0],
      )
    }
    for (let j = 0; j < 12; j++) {
      const t = (j + 0.5) / 12
      const at = (offset) => [
        x - side * 0.061,
        elevation(offset) + 1.274 - 0.179 * sin(PI * offset),
        z + offset * 2.6,
      ]
      const socket = at(t)
      wire(at(j / 12), at((j + 1) / 12), 0.004, 0x2b3434)
      const center = [socket[0], socket[1] - 0.043, socket[2]]
      rod(socket, center, 0.012, 0x2c3737)
      bulb(...center, 0.028)
      put(
        rail,
        snow,
        frost,
        [x, elevation(t) + 1.026, z + 2.6 * t],
        [0.068, 0.236, 0.046 + 0.011 * sin(i * 8 + j)],
        [tilt, 0, 0],
      )
      if (j % 2 === 0) powder(x, elevation(t) + 1.044, z + t * 2.6, 0.069, 0.056, 0.18 + 0.044 * sin(i + j))
    }
    block(x, z + 1.3, 0.08, 2.6)
  }
}
for (const x of [-4.32, 4.32]) {
  garland((t) => [x, 0.5 + 2.49 * t, 3.54], 33)
  bow(x, 2.91, 3.71, 0.69)
}
lantern(3.11, 0.09, 4.69, 0.4)
// A small Norwegian flag hung from the gable by the vestibule
const flag = new T.PlaneGeometry(0.85, 0.62, 24, 12)
const coords = flag.attributes.position
for (let i = 0; i < coords.count; i++) {
  const t = coords.getX(i) + 0.425
  coords.setZ(i, 0.064 * sin(t * 12 + coords.getY(i) * 2) * t)
  coords.setY(i, coords.getY(i) - t * 0.17)
}
flag.computeVertexNormals()
const print = canvasMap(352, (ctx, n) => {
  ctx.fillStyle = '#c8102e'
  ctx.fillRect(0, 0, n, n)
  for (const [ink, d] of [
    ['white', 2],
    ['#00205b', 1],
  ]) {
    ctx.fillStyle = ink
    ctx.fillRect((8 - d) * 16, 0, 32 * d, n)
    ctx.fillRect(0, (8 - d) * 22, n, 44 * d)
  }
  ctx.strokeStyle = '#ffeed786'
  ctx.lineWidth = 0.77
  ctx.setLineDash([1.9, 2.1])
  ctx.strokeRect(3, 4, n - 6, n - 8)
  for (let row = 0; row < n; row += 2) {
    ctx.fillStyle = '#03071714'
    ctx.fillRect(0, row, n, 0.7)
    ctx.fillRect(row, 0, 0.7, n)
  }
})
print.colorSpace = T.SRGBColorSpace
const cloth = new T.Mesh(flag, new T.MeshStandardMaterial({ map: print, side: T.DoubleSide }))
cloth.position.set(5.32, 3.13, -2.41)
cloth.rotation.y = -0.34
scene.add(cloth)
rod([4.51, 2.38, -2.69], [4.92, 3.59, -2.55], 0.023, 0xf1d6a2)
rod([4.92, 2.8, -2.55], [4.92, 3.59, -2.55], 0.024, 0xf1d6a2)
bead(4.92, 3.59, -2.55, 0.049, 0xe3b35d, gold)
for (const y of [2.847, 3.411]) {
  rod([4.92, y - 0.012, -2.55], [4.92, y + 0.012, -2.55], 0.031, 0xffd478, gold)
}
const puff = canvasMap(96, (ctx, n) => {
  const gradient = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, n, n)
})
const smoke = Array.from({ length: 24 }, () => {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map: puff, depthWrite: false, color: 0xb8ccec, transparent: true }),
  )
  scene.add(sprite)
  return sprite
})
export function chimney(t) {
  smoke.forEach((sprite, i) => {
    const age = (t * 0.165 + i / 24) % 1
    sprite.position.set(-1.05 + age ** 1.7 * 3.8, 7.43 + age * 3.55, -0.35 + 0.26 * sin(t + i) * age)
    sprite.scale.setScalar(0.43 + age * 2.5)
    sprite.material.opacity = 0.16 * (1 - age) ** 2
  })
}
