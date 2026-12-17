import * as T from 'three'
import {
  ground,
  scene,
  PI,
  range,
  cos,
  sin,
  box,
  rod,
  orb,
  block,
  wood,
  snow,
  plain,
  put,
  bulb,
  glow,
  frost,
  canvasMap,
  random,
  halo,
} from './world.js'
import { garland, bow, lantern } from './christmas.js'
const scarlet = 0xbd1221,
  iron = 0x221d24,
  oak = 0x77432b
// A Christmas guest beside the footprints.
function snowman(x, z) {
  const y = ground(x, z)
  const at = (u, v, w) => [x + u * 0.93 + w * 0.37, y + v, z - 0.37 * u + w * 0.93]
  for (const [h, r] of [
    [0.41, 0.51],
    [0.99, 0.39],
    [1.52, 0.306],
  ])
    orb(...at(0, h, 0), r, 0xfffaff, snow, r * 0.956)
  for (const s of [-1, 1]) {
    orb(...at(s * 0.115, 1.58, 0.276), 0.032, iron)
    const hand = at(s * 0.84, 1.19, 0.08)
    rod(at(s * 0.29, 1, 0.02), hand, 0.026, oak)
    rod(at(s * 0.66, 1.12, 0.062), at(s * 0.71, 1.32, 0.06), 0.015, oak)
    rod(hand, at(s * 0.96, 1.27, 0), 0.011, oak)
  }
  for (let i = -3; i <= 3; i++) orb(...at(0.047 * i, 1.386 + 0.007 * i * i, 0.273 - 0.003 * i * i), 0.015, iron)
  for (const v of [0.83, 1.01, 1.18]) orb(...at(0, v, 0.38), 0.034, iron)
  rod(at(0, 1.49, 0.26), at(-0.075, 1.525, 0.55), 0.048, 0xff6915, plain, true)
  rod(at(0, 1.734, 0), at(0, 1.78, 0), 0.37, iron)
  rod(at(0, 1.78, 0), at(0, 2.054, 0), 0.227, iron)
  rod(at(0, 1.79, 0), at(0, 1.862, 0), 0.234, scarlet)
  orb(...at(0, 2.056, 0), 0.23, frost, snow, 0.049)
  for (let i = 0; i < 54; i++) {
    const a = (i * PI) / 27
    box(
      ...at(0.27 * cos(a), 1.28 + 0.026 * cos(a), 0.27 * sin(a)),
      0.065,
      0.145,
      0.064,
      i % 9 < 2 ? 0xffd793 : scarlet,
      plain,
      [0, -a + 0.38, 0],
    )
  }
  for (let i = 0; i < 20; i++)
    box(
      ...at(0.16 + i * 0.005, 1.28 - i * 0.028, 0.325),
      0.135,
      0.032,
      0.057,
      i % 8 < 2 ? 0xffdb9f : scarlet,
      plain,
      [0, 0.52, 0.14],
    )
  block(x, z, 0.87, 0.87)
}
snowman(-1.45, 7.13)
// Snow-capped shrubs at the flower beds and along the shed
const clump = new T.IcosahedronGeometry(1, 1)
function shrub(x, z, h, w) {
  const base = ground(x, z)
  for (let i = 0; i < 32; i++) {
    const a = random() * PI * 2,
      r = Math.sqrt(random()),
      size = w * range(0.17, 0.42)
    const p = x + r * w * cos(a),
      q = z + r * w * sin(a)
    const top = base + h * (1 - 0.46 * r * r) * range(0.75, 1.12)
    put(clump, plain, i % 2 ? 0x153423 : 0x184435, [p, (base + top) / 2, q], [size, (top - base) / 2, size])
    put(clump, snow, frost, [p, top - 0.03, q], [size * 0.94, size * 0.36, size * 0.94])
    if (i % 4 === 0) bulb(p, top + 0.05, q, 0.022)
  }
  block(x, z, w * 1.54, w * 1.54)
}
for (const row of [
  [4.98, 0.21, 0.55, 0.36],
  [4.95, 1.04, 0.46, 0.41],
  [4.96, 1.96, 0.66, 0.36],
  [4.98, 2.85, 0.4, 0.35],
  [0.04, 3.89, 0.5, 0.58],
  [2.29, 3.92, 0.48, 0.57],
  [3.51, 3.94, 0.69, 0.55],
  [8.16, -1.79, 0.79, 0.62],
  [9.42, -1.66, 1.16, 0.91],
  [-8.21, 6.66, 0.95, 0.94],
  [-7.34, 8.05, 0.55, 0.78],
  [-9.6, 4, 1.3, 1.4],
  [9.1, 4.7, 0.93, 0.92],
  [10.04, 5.97, 0.56, 0.63],
  [-4.86, -5.18, 0.9, 0.98],
])
  shrub(...row)
// Rough split-rail fence and a string of lamps behind the garden.
for (const side of [-1, 1]) {
  const x = side * 10.4
  for (let i = 0; i <= 10; i++) {
    const z = -12 + i * 2.6
    if (x > 0 && z < 3) continue
    const y = ground(x, z)
    box(x, y + 0.62, z, 0.15, 1.33, 0.16, oak, wood)
    box(x, y + 1.31, z, 0.187, 0.078, 0.18, frost, snow)
    block(x, z, 0.14, 0.16)
    if (i === 10) continue
    const next = ground(x, z + 2.6)
    for (const h of [0.46, 0.96]) rod([x, y + h, z], [x, next + h, z + 2.6], 0.068, oak, wood)
    rod([x, y + 1.017, z], [x, next + 1.017, z + 2.6], 0.038, frost, snow)
    for (let j = 0; j < 12; j++) {
      const t = j / 12
      bulb(x, y + (next - y) * t + 1.29 - 0.22 * sin(PI * t), z + t * 2.6, 0.028)
    }
    block(x, z + 1.3, 0.08, 2.6)
  }
}
for (const x of [-4.32, 4.32]) {
  garland((t) => [x, 0.5 + 2.49 * t, 3.54], 33)
  bow(x, 2.91, 3.71, 0.69)
}
for (const x of [-3.13, 3.11]) lantern(x, 0.09, 4.69, 0.4)
for (const z of [-2.18, -6.62]) garland((t) => [6.88 + t * 3.55, 2.26 - 0.23 * sin(PI * t), z], 40)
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
})
print.colorSpace = T.SRGBColorSpace
const cloth = new T.Mesh(flag, new T.MeshStandardMaterial({ map: print, side: T.DoubleSide }))
cloth.position.set(5.32, 3.13, -2.41)
cloth.rotation.y = -0.34
scene.add(cloth)
rod([4.51, 2.38, -2.69], [4.92, 3.59, -2.55], 0.023, 0xf1d6a2)
rod([4.92, 2.8, -2.55], [4.92, 3.59, -2.55], 0.024, 0xf1d6a2)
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
