import './vindfang.js'
import { loftFloor, staircase } from './staircase.js'
import { openings } from './windowLight.js'
import { terrace, eaves, foundation, annex } from './exterior.js'
import { coat, trim, drift, icicles, windowDetails, doorPanels } from './joinery.js'
import { floorWood } from './lighting.js'
import * as T from 'three'
import {
  scene,
  PI,
  sin,
  cos,
  floor,
  backSteps,
  loft,
  loftPartitions,
  half,
  block,
  box,
  rod,
  orb,
  wood,
  plain,
  gold,
  snow,
  frost,
  doors,
} from './world.js'
const green = 0x174438
const ivory = 0xfff3d6,
  oak = 0xa46132,
  dark = 0x572f22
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
      if (b > a) box(...point(u, (a + b) / 2, 0.084), w, b - a, 0.03, tint, wood, [-0.073, angle, 0, 'YXZ'])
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
      if (angle !== 0) panel(u, base + 0.06, 0.16, width + 0.19, 0.05, 0.13, frost, snow)
      windowDetails(point, panel, angle, u, width, base, height, cols)
      for (let i = 1; i < cols; i++)
        panel(l + (i * width) / cols, base + height / 2, 0, 0.031, height, 0.072, ivory)
      for (let i = 1; i < 3; i++) panel(u, base + (height * i) / 3, 0, width, 0.03, 0.075, ivory)
    } else {
      const pivot = new T.Group()
      const pocket = angle === PI
      pivot.position.set(...point(l + 0.03, base, 0))
      doorPanels(pivot, width - 0.06, height, pocket)
      pivot.rotation.y = angle
      scene.add(pivot)
      const door = { pivot, angle, swing: -PI / 2, center: point(u, base, 0), open: 0 }
      if (pocket) {
        // A sliding inner leaf keeps both the runner and the narrow
        // passage behind the sofa clear. Leave the brass pull exposed.
        pivot.scale.z = 0.49
        door.closedX = pivot.position.x
        door.slide = width - 0.19
        panel(u, base + height - 0.054, 0, width, 0.013, 0.15, dark)
        panel(r - 0.049, base + height / 2, 0, 0.005, height - 0.12, 0.145, dark)
      }
      doors.push(door)
    }
  }
  fill(cursor, length / 2, bottom, top)
}
wall(0, half, 0, 9, floor, 3.55, [openings.dining, openings.tree])
wall(0, -half, PI, 9, floor, 3.55, [[-3.06, 1.23, floor, 2.19], openings.kitchen])
for (const side of [-1, 1]) {
  const angle = (side * PI) / 2
  wall(side * 4.5, 0, angle, 2 * half, floor, 3.55, [openings.gable])
  wall(side * 4.5, 0, angle, 3.32, 3.55, 4.96, [openings.loft])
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
foundation()
for (let i = 0; i < 34; i++) {
  const z = (i - 16.5) * 0.196
  // Stagger the joints, with a small clearance between the waxed boards.
  let left = -4.5
  let length = 1.34 + ((i * 1.36) % 2.27)
  while (left < 4.5) {
    const end = left + length > 3.8 ? 4.5 : left + length
    const shade = [0xae7345, 0xa76b42, 0xbc8051, 0xb87b4d][(i + Math.floor(left) + 5) % 4]
    box((left + end) / 2, floor - 0.032, z, end - left - 0.0021, 0.064, 0.194, shade, floorWood)
    left = end
    length = 3.18 + 0.42 * sin(4 * i + left)
  }
}
loftFloor()
staircase()
for (const x of loftPartitions) {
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
  drift(0, 4.993, s * 1.865, 9.98, 5.07, angle, 0.283)
  for (const x of [-4.86, 4.86]) box(x, 4.8, s * 1.87, 0.15, 0.27, 5.04, ivory, wood, [angle, 0, 0])
  icicles(-4.9, 4.9, 3.134, s * 3.785)
  box(0, 3.16, s * 3.73, 9.91, 0.17, 0.14, ivory, wood)
  eaves(s)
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
wall(1.8, -4.49, -PI / 2, 2.34, floor, 2.86, [[backSteps.z + 4.49, 1.16, floor, 2.13]])
wall(3.15, -5.65, PI, 2.72, floor, 2.86, [openings.porch])
box(3.15, 2.93, -4.53, 3.25, 0.18, 2.9, 0x694233, wood, [0.11 * -1, 0, 0])
drift(3.15, 3.1, -4.53, 3.34, 2.995, -0.11, 0.219)
icicles(1.61, 4.7, 2.8, -5.96)
box(4.98, 0.105, -4.49, 0.87, 0.21, 1.75, 0x785349, wood)
box(4.7, 0.145, -4.49, 0.43, 0.29, 1.75, oak, wood)
box(2.14, 0.78, -5.19, 0.51, 0.09, 0.65, oak, wood)
for (const z of [-5.44, -4.94]) box(2.14, 0.56, z, 0.42, 0.43, 0.07, dark, wood)
for (let i = 0; i < 3; i++) {
  const z = -5.38 + i * 0.19
  rod([1.9, 2, z], [2.04, 2.06, z], 0.024, 0xce8c34, gold)
}
coat(-5.18, green)
terrace()
annex()
// Closed woodshed, two metres behind the original garden position.
const shedZ = -6.4
box(8.7, 1.12, shedZ, 3, 2.24, 4, 0x534e46, wood)
block(8.7, shedZ, 3, 4)
for (const side of [-1, 1]) {
  box(8.7, 2.63, shedZ + side * 1.1, 3.52, 0.11, 2.31, 0x366453, plain, [side * 0.324, 0, 0])
  drift(8.7, 2.77, shedZ + side * 1.1, 3.65, 2.4, side * 0.324, 0.172)
  icicles(6.99, 10.42, 2.3, shedZ + side * 2.2)
  for (let i = 0; i < 29; i++)
    box(7 + i * 0.12, 2.683, shedZ + side * 1.1, 0.05, 0.05, 2.34, 0x557b62, plain, [side * 0.324, 0, 0])
  if (side === 1)
    for (let i = 0; i < 18; i++) box(8.7, 2.24 + i * 0.04, shedZ, 3.02, 0.041, 4.25 - i * 0.236, dark, wood)
}

trim(shedZ)
block(7.11, shedZ, 0.19, 1.03)
