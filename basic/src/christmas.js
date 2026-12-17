import * as T from 'three'
import {
  V,
  PI,
  sin,
  cos,
  put,
  box,
  rod,
  orb,
  beam,
  wood,
  plain,
  gold,
  glow,
  snow,
  halo,
  bulb,
  lamp,
  range,
  random,
  block,
  ground,
  frost,
  scene,
} from './world.js'
import { tree } from './winter.js'
const red = 0xbc1020,
  ruby = 0x970817,
  brass = 0xfdb93d,
  pine = 0x125032,
  cream = 0xfff0c4
const branch = new T.IcosahedronGeometry(1, 0)
function sprig(a, b, r, tint) {
  const delta = V(...b).sub(V(...a))
  put(
    branch,
    plain,
    tint,
    a.map((v, i) => (v + b[i]) / 2),
    [r, delta.length() * 0.62, r],
    new T.Quaternion().setFromUnitVectors(V(0, 1, 0), delta.normalize()),
  )
}
function bow(x, y, z, size, a = 0) {
  const at = (u, v, w) => [
    x + size * (u * cos(a) + w * sin(a)),
    y + size * v,
    z + size * (w * cos(a) - u * sin(a)),
  ]
  for (const s of [-1, 1]) {
    put(
      branch,
      plain,
      red,
      at(0.23 * s, 0.055, 0),
      [0.29 * size, 0.19 * size, 0.15 * size],
      [0, a, 0.25 * s, 'YXZ'],
    )
    put(
      branch,
      plain,
      ruby,
      at(0.17 * s, -0.26, 0),
      [0.105 * size, 0.36 * size, 0.055 * size],
      [0, a, 0.46 * s, 'YXZ'],
    )
  }
  orb(x, y, z, 0.125 * size, brass, gold)
}
function wreath(x, y, z, r, a = 0) {
  for (let i = 0; i < 100; i++) {
    const t = (i * PI) / 50
    const u = cos(t) * r,
      v = sin(t) * r
    const at = (k, d) => [x + u * k * cos(a) + sin(a) * d, y + v * k, z - u * k * sin(a) + d * cos(a)]
    sprig(at(0.8, 0), at(range(1.07, 1.38), range(0.02, 0.13)), r * 0.19, i % 2 ? pine : 0x073b22)
    if (i % 4 === 0) bulb(...at(1, 0.15), r * 0.053)
    if (i % 5 === 1) orb(...at(range(0.86, 1.1), 0.12), r * 0.136, i % 3 ? red : brass, gold)
  }
  bow(x + sin(a) * 0.17, y - r * 0.92, z + cos(a) * 0.17, r * 1.02, a)
}
function garland(fn, n) {
  for (let i = 0; i <= n; i++) {
    const p = fn(i / n)
    if (i < n) rod(p, fn((i + 1) / n), 0.061, 0x073720)
    for (let j = 0; j < 3; j++) {
      const t = random() * PI * 2
      sprig(
        p,
        [p[0] + 0.16 * cos(t), p[1] + range(-0.17, 0.09), p[2] + 0.15 * sin(t)],
        0.057,
        j % 2 ? 0x216239 : pine,
      )
    }
    if (i % 3 === 0) orb(p[0], p[1] - 0.112, p[2], 0.069, i % 2 ? brass : red, gold)
    if (i % 2 === 0) bulb(p[0] + 0.08, p[1] - 0.025, p[2] + 0.104, 0.029)
  }
}
function lights(a, b, n, ice = false) {
  for (let i = 0; i <= n; i++) {
    const p = a.map((v, k) => v + ((b[k] - v) * i) / n)
    if (ice) {
      const length = range(0.065, 0.36)
      rod(p, [p[0], p[1] - length, p[2]], 0.027, 0xbcd9e6, plain, true)
      if (i % 3 === 0) bulb(p[0], p[1] - length, p[2], 0.018, 0xffefcc)
    }
    bulb(...p, 0.029)
  }
}
function star(x, y, z, r, a = 0) {
  const shape = new T.Shape()
  for (let i = 0; i < 16; i++) {
    const t = (PI * i) / 8,
      scale = i % 2 ? 0.31 : i % 4 ? 0.76 : 1
    shape.lineTo(scale * sin(t), scale * cos(t))
  }
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false })
  put(geo, glow, 0xffdf87, [x, y, z], [r, r, r], [0, a, 0])
  halo(x + sin(a) * 0.08, y, z + cos(a) * 0.08, r * 5)
}
for (const s of [-1, 1]) {
  lights([-4.92, 3.09, 3.82 * s], [4.92, 3.09, 3.82 * s], 83, true)
  for (const end of [-1, 1]) lights([4.96 * end, 6.4, 0], [4.96 * end, 3.15, 3.8 * s], 40)
  for (let j = 0; j < 4; j++) {
    const start = -4.65 + j * 2.325
    garland((t) => [start + 2.325 * t, 3.04 - 0.31 * sin(PI * t), 3.63 * s], 32)
    bow(start, 3, 3.78 * s, 0.53)
  }
  bow(4.65, 3, 3.78 * s, 0.53)
  wreath(4.71 * s, 2.98, 0, 0.55, (s * PI) / 2)
  star(4.67 * s, 4.35, 0, 0.34, (s * PI) / 2)
}
wreath(0, 2.13, 3.58, 0.57)
for (const [x, w] of [
  [-2.32, 2.03],
  [2.43, 1.28],
]) {
  garland((t) => [x + w * (t - 0.5), 1.19, 3.62], 22)
  star(x, 1.97, 3.51, 0.285)
  for (let i = -3; i <= 3; i++) {
    const h = 0.32 - 0.051 * Math.abs(i)
    rod([x + i * 0.135, 1.32, 3.45], [x + i * 0.135, 1.32 + h, 3.45], 0.022, cream)
    bulb(x + i * 0.135, 1.34 + h, 3.45, 0.025)
  }
  halo(x, 1.87, 3.54, 3.4)
}
star(4.64, 1.87, -1.04, 0.31, PI / 2)
garland((t) => [4.91, 2.73, -5.84 + t * 2.56], 36)
for (const z of [-5.26, -3.72]) garland((t) => [4.68, 0.36 + 2.27 * t, z], 27)
bow(4.99, 2.68, -4.45, 0.72, PI / 2)
lights([6.88, 2.94, -4.4], [6.88, 2.23, -2.2], 22)
lights([6.88, 2.94, -4.4], [6.88, 2.23, -6.6], 22)
wreath(8.67, 1.52, -2.25, 0.48)
garland((t) => [-5.03 + 3.65 * t, 1.34 - 0.21 * Math.abs(sin(PI * t * 2)), 5.96], 46)
garland((t) => [-5.19, 1.27, 3.43 + t * 2.4], 30)
for (const x of [-5, -3.21, -1.38]) bow(x, 1.3, 6.04, 0.54)
function gift(x, y, z, w, h, c) {
  box(x, y + h / 2, z, w, h, w * 0.84, c)
  box(x, y + h * 0.93, z, w * 1.05, 0.12 * h, w * 0.89, c)
  box(x, y + h / 2, z, w * 0.15, h + 0.009, w * 0.9, brass, gold)
  box(x, y + h / 2, z, w * 1.06, h + 0.013, w * 0.13, brass, gold)
  bow(x, y + h + 0.08, z, w * 0.59)
}
export function festiveTree(x, y, z, h) {
  tree(x, y, z, h, true)
  const at = (t, a, k) => {
    const r = h * 0.31 * (1 - t) ** 0.79 * k
    return [x + r * cos(a), y + h * t, z + r * sin(a)]
  }
  for (let i = 0; i < 2200; i++) {
    const t = range(0.105, 0.97),
      a = random() * 6.283
    const p = at(t, a, range(0.74, 1))
    const q = at(t - 0.037, a + 0.042, 1.12)
    sprig(p, q, h * 0.012, [0x0c321b, 0x1c5a26, 0x125933, 0x16422a][i % 4])
  }
  for (let i = 0; i < 470; i++) {
    const t = 0.105 + i * 0.00186,
      a = t * PI * 19
    const p = at(t, a, 1.14)
    if (i % 2 === 0) bulb(...p, h * 0.0067, i % 14 ? 0xffe3a1 : 0xff5331, 15)
    if (i % 3 === 0)
      orb(...at(t, a + 1.4, 1.12), h * range(0.011, 0.023), [red, brass, 0xf9e1ab, ruby][i % 4], gold)
    if (i % 31 === 0) bow(...at(t, a + 2.3, 1.15), h * 0.094, -a - 0.73)
  }
  star(x, y + h, z, h * 0.11)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      w = range(0.32, 0.57) * h * 0.21
    gift(
      x + h * 0.29 * cos(a),
      y,
      z + h * 0.29 * sin(a),
      w,
      w * range(0.61, 1.22),
      [red, 0x106047, 0x983038, 0xffe3a1][i % 4],
    )
  }
  block(x, z, h * 0.47, h * 0.47, y - 0.15, y + h)
}
festiveTree(-6, 0.1, 5.5, 5.6)
function lantern(x, y, z, h) {
  const k = h / 0.65
  box(x, y + h * 0.46, z, 0.25 * k, 0.42 * k, 0.25 * k, 0xffc45c, glow)
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      box(x + a * 0.125 * k, y + h * 0.46, z + b * 0.125 * k, 0.026 * k, 0.45 * k, 0.026 * k, 0x372721)
  for (const yy of [0.1, 0.81]) box(x, y + h * yy, z, 0.34 * k, 0.07 * k, 0.34 * k, 0x302320)
  orb(x, y + h * 0.88, z, 0.21 * k, frost, snow, 0.07 * k)
  halo(x, y + h * 0.45, z, 0.99 * k)
}
for (const [x, z] of [
  [6.58, 1.7],
  [3.8, 5.5],
  [5, -5.4],
  [-1.39, 6.3],
  [7, -2.1],
  [4.8, 3.6],
  [2, 7.6],
  [-4.8, 7],
]) {
  lantern(x, ground(x, z), z, 0.64)
  block(x, z, 0.29, 0.29)
}
export { garland, bow, star, wreath, lantern }
