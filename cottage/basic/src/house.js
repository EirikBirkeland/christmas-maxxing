import { floorWood } from './lighting.js'
import * as T from 'three'
import {
  scene,
  PI,
  sin,
  cos,
  floor,
  loft,
  half,
  block,
  box,
  rod,
  beam,
  orb,
  bulb,
  wood,
  plain,
  gold,
  glow,
  snow,
  frost,
  doors,
  range,
  put,
} from './world.js'
const ivory = 0xfff3d6,
  oak = 0xa46132,
  dark = 0x572f22
const glass = new T.MeshBasicMaterial({ color: 0xffba58, transparent: true, opacity: 0.22, depthWrite: false })
const green = 0x174438
// Local horizontal coordinates run along the wall. Positive depth is outside.
function wall(x, z, angle, length, bottom, top, openings = [], tint = ivory) {
  const c = cos(angle),
    s = sin(angle)
  const point = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c]
  function panel(u, y, v, w, h, d, color, mat = wood) {
    box(...point(u, y, v), w, h, d, color, mat, [0, angle, 0])
  }
  function fill(left, right, low, high) {
    if (high - low < 0.001 || right - left < 0.001) return
    const u = (left + right) / 2,
      w = right - left
    panel(u, (high + low) / 2, 0, w, high - low, 0.15, tint)
    for (let y = bottom; y < high; y += 0.24) {
      const a = Math.max(low, y),
        b = Math.min(high, y + 0.233)
      if (b > a) panel(u, (a + b) / 2, 0.085, w, b - a, 0.03, tint)
    }
    if (low === bottom) {
      const [cx, , cz] = point(u, 0, 0)
      block(cx, cz, Math.abs(c) * w + 0.16, Math.abs(s) * w + 0.16, bottom - 0.12, top)
      panel(u, low + 0.065, -0.089, w, 0.13, 0.045, dark)
    }
  }
  let cursor = -length / 2
  for (const [u, width, base, height, cols = 0] of openings) {
    const l = u - width / 2,
      r = u + width / 2
    fill(cursor, l, bottom, top)
    fill(l, r, bottom, base)
    fill(l, r, base + height, top)
    cursor = r
    for (const a of [l, r]) panel(a, base + height / 2, 0, 0.095, height + 0.12, 0.29, ivory)
    panel(u, base + height, 0, width + 0.21, 0.115, 0.29, ivory)
    panel(u, base + height + 0.067, 0.14, width + 0.24, 0.044, 0.14, frost, snow)
    if (cols) {
      panel(u, base, 0, width + 0.24, 0.1, 0.43, ivory)
      panel(u, base + 0.06, 0.16, width + 0.19, 0.05, 0.13, frost, snow)
      panel(u, base + height / 2, 0, width, height, 0.012, 0xffffff, glass)
      for (let i = 1; i < cols; i++)
        panel(l + (i * width) / cols, base + height / 2, 0, 0.031, height, 0.072, ivory)
      for (let i = 1; i < 3; i++) panel(u, base + (height * i) / 3, 0, width, 0.03, 0.075, ivory)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++)
          panel(
            u + side * (width / 2 - 0.044 * i),
            base + height * 0.47,
            -0.18 - 0.025 * (i % 2),
            0.052,
            height * 1.15,
            0.054,
            i % 2 ? 0x8e1321 : 0xb12529,
          )
      }
    } else {
      const pivot = new T.Group()
      pivot.position.set(...point(l + 0.03, base, 0))
      const leaf = new T.Mesh(
        new T.BoxGeometry(width - 0.06, height - 0.05, 0.075),
        new T.MeshStandardMaterial({ color: green }),
      )
      leaf.position.set((width - 0.06) / 2, height / 2, 0)
      leaf.castShadow = true
      pivot.add(leaf)
      for (const side of [-1, 1]) {
        for (const h of [0.53, 1.53]) {
          const panel = new T.Mesh(
            new T.BoxGeometry(width - 0.28, 0.78, 0.05),
            new T.MeshStandardMaterial({ color: 0x245546 }),
          )
          panel.position.set(width / 2 - 0.03, h, side * 0.034)
          pivot.add(panel)
        }
        const handle = new T.Mesh(new T.SphereGeometry(0.06), new T.MeshStandardMaterial({ color: 0xffb744 }))
        handle.position.set(width - 0.2, 1, side * 0.092)
        pivot.add(handle)
      }
      pivot.rotation.y = angle
      scene.add(pivot)
      doors.push({ pivot, angle, center: point(u, base, 0), open: 0 })
    }
  }
  fill(cursor, length / 2, bottom, top)
}
wall(0, half, 0, 9, floor, 3.55, [
  [-2.32, 2.03, 1.28, 1.18, 6],
  [2.43, 1.28, 1.24, 1.22, 4],
])
wall(0, -half, PI, 9, floor, 3.55, [
  [-3.06, 1.23, floor, 2.19],
  [2.5, 1.54, 1.35, 1.1, 4],
])
for (const side of [-1, 1]) {
  const angle = (side * PI) / 2
  wall(side * 4.5, 0, angle, 2 * half, floor, 3.55, [[1.03, 1.04, 1.25, 1.16, 3]])
  wall(side * 4.5, 0, angle, 3.32, 3.55, 4.96, [[0, 0.87, 3.86, 1, 2]])
  for (let i = 0; i < 24; i++) {
    const y = 3.55 + i * 0.12
    const extent = (6.38 - y) / 0.85
    const inner = 1.66
    if (y < 4.96) {
      for (const sign of [-1, 1])
        box(side * 4.5, y + 0.06, (sign * (extent + inner)) / 2, 0.18, 0.12, extent - inner, ivory, wood)
      continue
    }
    box(side * 4.5, y + 0.06, 0, 0.18, 0.12, 2 * extent, ivory, wood)
  }
}
box(0, 0.13, 0, 9.1, 0.42, 6.76, 0x817673)
for (let i = 0; i < 34; i++) {
  const z = (i - 16.5) * 0.196
  box(0, floor - 0.032, z, 9, 0.064, 0.194, i % 2 ? 0xa86c40 : 0xb5794b, floorWood)
  if (Math.abs(z) < 0.61) {
    box(-3.29, loft - 0.09, z, 2.42, 0.18, 0.196, oak, wood)
    box(2.51, loft - 0.09, z, 3.98, 0.18, 0.196, oak, wood)
  } else box(0, loft - 0.09, z, 9, 0.18, 0.196, oak, wood)
}
for (const x of [-3.8, -2.45, 0.78, 2.12, 3.55]) box(x, 2.88, 0, 0.14, 0.18, 6.65, dark, wood)
for (const z of [-0.65, 0.65]) box(-0.79, 2.99, z, 2.65, 0.22, 0.15, dark, wood)
for (let i = 0; i < 13; i++) {
  const x = -2 + ((i + 0.5) * 2.52) / 13,
    y = floor + ((i + 1) * (loft - floor)) / 13
  box(x, y - 0.035, 0, 0.26, 0.07, 1.14, oak, wood)
  box(x + 0.09, y - 0.13, 0, 0.055, 0.21, 1.12, dark, wood)
  if (i % 2 === 0) for (const s of [-1, 1]) box(x, y + 0.42, s * 0.58, 0.045, 0.85, 0.045, dark, wood)
}
for (const z of [-0.58, 0.58]) {
  beam([-2, 0.28, z], [0.52, loft - 0.1, z], 0.16, 0.095, dark)
  rod([-2, 1.34, z], [0.52, loft + 0.88, z], 0.044, oak, wood)
  block(-0.76, z, 2.48, 0.045, 0, 4.2)
  for (let i = 0; i < 12; i++) box(-2.04 + i * 0.22, loft + 0.44, z, 0.036, 0.88, 0.036, dark, wood)
  box(-0.8, loft + 0.9, z, 2.65, 0.08, 0.085, oak, wood)
}
block(0.55, 0, 0.09, 1.15, 0, 2.55)
box(-2.045, loft + 0.46, 0, 0.09, 0.92, 1.2, oak, wood)
block(-2.045, 0, 0.09, 1.2, loft, 5)
for (const x of [-2.76, 2.32]) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 23; i++) {
      const z = 0.57 + i * 0.12,
        h = 3.09 - z * 0.85
      box(x, loft + h / 2, z * side, 0.1, h, 0.118, oak, wood)
    }
    block(x, side * 1.95, 0.1, 2.76, loft, 6)
  }
  box(x, loft + 2.52, 0, 0.12, 1, 1.16, oak, wood)
  box(x, loft + 2.04, 0, 0.16, 0.12, 1.26, dark, wood)
}
for (const s of [-1, 1]) {
  const angle = s * Math.atan(0.85)
  box(0, 4.795, s * 1.865, 9.76, 0.19, 4.93, 0x67342b, wood, [angle, 0, 0])
  box(0, 4.965, s * 1.865, 9.82, 0.21, 4.99, frost, snow, [angle, 0, 0])
  for (const x of [-4.86, 4.86]) box(x, 4.8, s * 1.87, 0.15, 0.27, 5.04, ivory, wood, [angle, 0, 0])
  for (let i = 0; i < 50; i++)
    orb(-4.85 + 0.198 * i, 3.37 + range(-0.05, 0.05), s * 3.77, 0.16, frost, snow, range(0.08, 0.16), 0.12)
  box(0, 3.16, s * 3.73, 9.91, 0.17, 0.14, ivory, wood)
  for (const x of [-4.2, 4.15]) rod([x, 0.2, s * 3.48], [x, 3.19, s * 3.48], 0.057, ivory)
  for (const x of [-3.9, -2.3, -0.7, 0.9, 2.5, 4.1])
    box(x, 4.6, s * 1.84, 0.12, 0.16, 4.48, dark, wood, [angle, 0, 0])
}
box(-1.05, 6.65, -0.35, 0.68, 1.26, 0.7, 0x665853, wood)
box(-1.05, 7.28, -0.35, 0.82, 0.15, 0.85, 0x362e31)
box(-1.05, 7.39, -0.35, 0.84, 0.1, 0.86, frost, snow)
box(1.6, 6.1, -0.58, 0.43, 0.86, 0.43, 0x872e21)
box(1.6, 6.56, -0.58, 0.57, 0.08, 0.56, 0x62211a)
// Vindfang
wall(4.5, -4.49, PI / 2, 2.34, floor, 2.86, [[0, 1.24, floor, 2.17]], 0xa27046)
wall(1.8, -4.49, -PI / 2, 2.34, floor, 2.86)
wall(3.15, -5.65, PI, 2.72, floor, 2.86)
box(3.15, 0.16, -4.49, 2.73, 0.4, 2.35, 0x756258)
box(3.15, 2.93, -4.53, 3.25, 0.18, 2.9, 0x694233, wood, [0.11 * -1, 0, 0])
box(3.15, 3.1, -4.53, 3.28, 0.18, 2.91, frost, snow, [-0.11, 0, 0])
box(4.98, 0.105, -4.49, 0.87, 0.21, 1.75, 0x785349, wood)
box(4.7, 0.145, -4.49, 0.43, 0.29, 1.75, oak, wood)
box(3.77, 0.37, -4.49, 1.3, 0.024, 0.83, 0x892431)
box(2.14, 0.78, -4.6, 0.51, 0.09, 1.55, oak, wood)
for (const z of [-5.28, -3.91]) box(2.14, 0.56, z, 0.42, 0.43, 0.07, dark, wood)
for (let i = 0; i < 6; i++) {
  const z = -5.1 + i * 0.19
  const color = [0x321f19, 0x8a2e16, 0x192234][Math.floor(i / 2)]
  box(2.26, 0.55, z, 0.16, 0.34, 0.143, color)
  orb(2.38, 0.44, z, 0.185, color, plain, 0.08, 0.08)
  box(2.26, 0.715, z, 0.17, 0.035, 0.15, ivory)
  rod([1.9, 2, z], [2.04, 2.06, z], 0.024, 0xce8c34, gold)
}
for (let i = 0; i < 3; i++) {
  box(2.05, 1.57, -5 + i * 0.45, 0.21, 0.86, 0.36, [green, 0xb52226, 0x324968][i])
  orb(2.05, 1.97, -5 + i * 0.45, 0.15, dark)
}
// Deck and its cutout balusters
for (let i = 0; i < 18; i++) box(-3.22, 0.3, 3.45 + i * 0.137, 3.71, 0.12, 0.133, oak, wood)
for (const [x, z, len, a] of [
  [-3.23, 5.87, 3.75, 0],
  [-5.08, 4.61, 2.55, PI / 2],
]) {
  const run = (u, y) => [x + cos(a) * u, y, z - sin(a) * u]
  for (let i = 0; i <= len / 0.126; i++) {
    const u = i * 0.126 - len / 2
    for (const y of [0.59, 1.065]) box(...run(u, y), 0.118, 0.397, 0.043, ivory, wood, [0, a, 0])
    box(...run(u, 0.83), 0.055, 0.11, 0.042, ivory, wood, [0, a, 0])
  }
  box(x, 1.31, z, len + 0.12, 0.091, 0.125, ivory, wood, [0, a, 0])
  box(x, 1.375, z, len + 0.12, 0.058, 0.13, frost, snow, [0, a, 0])
  block(x, z, len * cos(a) + 0.1, len * sin(a) + 0.1)
}
box(-1.15, 0.1, 4.65, 0.46, 0.2, 2.36, oak, wood)
// Woodshed with corrugated green roof and stacked rounds
box(8.7, 1.12, -4.4, 3, 2.24, 4, 0x82766b, wood)
block(8.7, -4.4, 3, 4)
for (const side of [-1, 1]) {
  box(8.7, 2.63, -4.4 + side * 1.1, 3.52, 0.11, 2.31, 0x366453, plain, [side * 0.324, 0, 0])
  box(8.7, 2.734, -4.4 + side * 1.1, 3.55, 0.115, 2.3, frost, snow, [side * 0.324, 0, 0])
  for (let i = 0; i < 29; i++)
    box(7 + i * 0.12, 2.683, -4.4 + side * 1.1, 0.05, 0.05, 2.34, 0x557b62, plain, [side * 0.324, 0, 0])
  for (let i = 0; i < 18; i++) box(8.7, 2.24 + i * 0.04, -4.4, 3.02, 0.041, 4.25 - i * 0.236, dark, wood)
}
for (let j = 0; j < 11; j++)
  for (let i = 0; i < 15; i++) {
    const z = -5.96 + i * 0.22 + (j % 2) * 0.094,
      y = 0.165 + j * 0.184,
      x = range(6.68, 6.78)
    rod([x, y, z], [7.21, y, z], 0.108, dark, wood)
    rod([x - 0.005, y, z], [x - 0.012, y, z], range(0.076, 0.099), i % 2 ? 0xe6af6a : 0xb78253, wood)
  }
block(6.92, -4.4, 0.54, 3.56)
