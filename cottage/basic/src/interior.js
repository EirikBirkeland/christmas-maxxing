import { shadeFloor } from './lighting.js'
import * as T from 'three'
import {
  lamp,
  scene,
  put,
  orb,
  box,
  rod,
  block as obstacle,
  bulb,
  halo,
  wood,
  plain,
  glow,
  gold,
  PI,
  sin,
  cos,
  floor,
  loft,
  range,
  canvasMap,
} from './world.js'
import { garland, wreath, star, bow, festiveTree, lantern } from './christmas.js'
function block(x, z, w, d, min = 0, max = loft) {
  obstacle(x, z, w, d, min, max)
}
const oak = 0xad6232,
  dark = 0x593122,
  red = 0x961629,
  cream = 0xffe5ac,
  pine = 0x174c3c,
  brass = 0xe8a435
lamp(2, 2.24, 1.55, 0xffae62, 9, 5)
lamp(-2.4, 2.24, 1.55, 0xffa451, 9, 5)
lamp(3.48, 2.1, -4.5, 0xffac56, 6, 3.8)
lamp(0, 4.7, 0, 0xffbb78, 8, 6)
lamp(-5.46, 2.46, 6.51, 0xffac48, 14, 5)
lamp(-1.5, 2.22, -2.26, 0xffac50, 7, 5)
lamp(6.07, 2.22, -3.58, 0xffa64d, 5, 4)
const flame = lamp(4, 1.02, 1.73, 0xff7124, 4, 3.35)
const knit = canvasMap(512, (g, n) => {
  g.fillStyle = '#932136'
  g.fillRect(0, 0, n, n)
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      g.save()
      g.translate(col * 64 + 32, row * 64 + 32)
      g.strokeStyle = '#ffeac4'
      g.lineWidth = 3
      for (let i = 0; i < 8; i++) {
        g.rotate(PI / 4)
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(0, 25)
        g.moveTo(-6, 13)
        g.lineTo(0, 19)
        g.lineTo(6, 13)
        g.stroke()
      }
      g.restore()
    }
  for (const w of [5, 15, 22]) g.strokeRect(w, w, n - 2 * w, n - 2 * w)
})
knit.colorSpace = T.SRGBColorSpace
knit.anisotropy = 8
const fabric = new T.MeshStandardMaterial({ map: knit })
shadeFloor(fabric)
function legs(x, y, z, w, h, d) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) box(x + a * w * 0.42, y + h / 2, z + b * d * 0.4, 0.075, h, 0.075, dark, wood)
}
function candle(x, y, z, h) {
  rod([x, y, z], [x, y + h, z], 0.042, cream)
  bulb(x, y + h + 0.042, z, 0.032)
}
function pendant(x, z, top, y) {
  rod([x, y, z], [x, top, z], 0.012, dark)
  rod([x, y - 0.19, z], [x, y + 0.24, z], 0.31, red, plain, true)
  rod([x, y - 0.22, z], [x, y - 0.18, z], 0.3, brass, gold)
  bulb(x, y - 0.23, z, 0.101)
  halo(x, y - 0.29, z, 1.6)
}
pendant(-2.45, 1.63, 3, 2.45)
pendant(2.23, -1.32, 3, 2.56)
pendant(1.29, 0, 6.24, 5.4)
pendant(3.25, -4.47, 2.8, 2.62)
festiveTree(1.36, 0.36, 2.32, 2.49)
// Brick hearth, mantel and three knitted stockings
block(4.05, 1.5, 1, 1.96)
box(4.02, 0.443, 1.5, 1.33, 0.16, 2.2, 0x453a37)
box(4.31, 1.72, 1.5, 0.21, 2.55, 1.94, 0x231713)
for (let j = 0; j < 17; j++) {
  for (let i = 0; i < 6; i++) {
    const z = 1.5 + (i - 2.5) * 0.315 + (j % 2 ? 0.055 : 0)
    if (j < 6 && i > 0 && i < 5) continue
    box(
      j < 8 ? 3.98 : 4.2,
      0.576 + j * 0.145,
      z,
      j < 8 ? 0.66 : 0.34,
      0.14,
      0.305,
      [0x904334, 0xb05b42, 0x8a3928][(i + j) % 3],
    )
  }
}
box(3.93, 1.68, 1.5, 0.86, 0.15, 2.23, dark, wood)
wreath(3.91, 2.41, 1.52, 0.39, -PI / 2)
garland((t) => [3.48, 1.72, 0.43 + t * 2.17], 26)
for (const z of [0.85, 1.47, 2.12]) {
  box(3.48, 1.405, z, 0.09, 0.44, 0.2, red, plain, [0.18, 0, 0])
  box(3.475, 1.59, z + 0.03, 0.11, 0.127, 0.24, cream)
  orb(3.48, 1.19, z - 0.112, 0.069, red, plain, 0.105, 0.18)
}
for (let i = 0; i < 4; i++) rod([3.77, 0.58 + i * 0.046, 1], [4.04, 0.58 + i * 0.046, 2], 0.081, dark, wood)
const fire = []
for (let i = 0; i < 16; i++) {
  const mesh = new T.Mesh(
    new T.ConeGeometry(range(0.055, 0.13), 1, 8),
    new T.MeshBasicMaterial({ color: i % 3 ? 0xffab1b : 0xff5411 }),
  )
  mesh.position.set(range(3.8, 4.12), 0.8, range(1.05, 1.94))
  fire.push(mesh)
  scene.add(mesh)
}
halo(3.68, 0.87, 1.5, 2.1)
export function flicker(t) {
  fire.forEach((mesh, i) => {
    mesh.scale.y = 0.37 + 0.16 * sin(11 * t + i * 4) + 0.1 * sin(t * 7 - i)
    mesh.position.y = 0.65 + mesh.scale.y * 0.5
    mesh.rotation.z = 0.18 * sin(t * 5 + i)
  })
  flame.intensity = 3.5 + 0.35 * sin(t * 13) + 0.28 * sin(9 * t)
}
// Reading nook
box(2.32, 0.376, -0.92, 2.69, 0.027, 2.46, 0xffffff, fabric)
box(2.48, 0.72, -1.74, 2.19, 0.46, 0.74, pine)
box(2.48, 1.16, -2.05, 2.26, 0.82, 0.22, pine)
for (const x of [1.4, 3.56]) {
  box(x, 0.95, -1.73, 0.21, 0.68, 0.82, pine)
  box(x + (x < 2 ? 0.28 : -0.28), 1.24, -1.83, 0.44, 0.41, 0.15, 0xffffff, fabric, [-0.21, 0, 0.16])
}
block(2.48, -1.77, 2.3, 0.88)
legs(2.48, floor, -0.63, 1.36, 0.44, 0.61)
box(2.48, 0.83, -0.63, 1.44, 0.084, 0.67, oak, wood)
block(2.48, -0.63, 1.44, 0.66)
candle(2.28, 0.874, -0.63, 0.14)
box(2.74, 0.91, -0.63, 0.31, 0.075, 0.24, 0x244337)
box(2.74, 0.91, -0.63, 0.3, 0.05, 0.246, cream)
festiveTable()
function festiveTable() {
  box(-2.51, 0.38, 1.74, 2.9, 0.03, 2.32, 0xffffff, fabric)
  legs(-2.5, floor, 1.71, 2, 0.77, 0.93)
  box(-2.5, 1.115, 1.71, 2.02, 0.086, 0.99, oak, wood)
  box(-2.5, 1.166, 1.71, 2.04, 0.019, 0.28, red)
  block(-2.5, 1.71, 2.08, 1.09)
  for (let i = 0; i < 3; i++) candle(-2.72 + i * 0.22, 1.18, 1.71, i === 1 ? 0.34 : 0.21)
  for (const s of [-1, 1])
    for (const x of [-3.05, -1.98]) {
      const z = 1.71 + s * 0.76
      legs(x, floor, z, 0.49, 0.43, 0.47)
      box(x, 0.81, z, 0.5, 0.08, 0.47, oak, wood)
      for (let i = 0; i < 4; i++) box(x - 0.195 + i * 0.13, 1.12, z + s * 0.205, 0.038, 0.62, 0.045, dark, wood)
      box(x, 1.44, z + s * 0.205, 0.5, 0.095, 0.065, oak, wood)
      block(x, z, 0.47, 0.49)
      rod([x, 1.16, 1.71 + s * 0.31], [x, 1.19, 1.71 + s * 0.31], 0.146, cream)
      rod([x + 0.225, 1.16, 1.71 + s * 0.23], [x + 0.225, 1.3, 1.71 + s * 0.23], 0.063, red)
    }
}
for (let i = 0; i < 8; i++) {
  const x = -3.98 + 0.64 * i
  box(x, 0.795, -2.89, 0.63, 0.85, 0.66, pine)
  box(x, 0.801, -2.54, 0.52, 0.65, 0.036, 0x28634c)
  orb(x + 0.18, 1.04, -2.49, 0.035, brass, gold)
}
box(-1.74, 1.23, -2.89, 5.16, 0.084, 0.79, oak, wood)
block(-1.74, -2.89, 5.16, 0.8)
for (const y of [1.84, 2.28]) {
  box(-0.47, y, -3.08, 2.34, 0.06, 0.36, dark, wood)
  for (let i = 0; i < 9; i++) {
    const x = -1.42 + i * 0.23
    rod([x, y + 0.04, -3.02], [x, y + range(0.19, 0.32), -3.02], 0.08, [cream, pine, red][i % 3])
  }
}
garland((t) => [-4 + 4.7 * t, 2.72 - 0.1 * sin(t * PI * 3), -3.05], 52)
for (const side of [-1, 1]) {
  const x = side * 3.52
  // Beds run under the low eaves, leaving a passage along the ridge.
  legs(x, loft, 1.48, 1.18, 0.28, 2.01)
  box(x, 3.4, 1.48, 1.24, 0.21, 2.06, dark, wood)
  box(x, 3.61, 1.48, 1.21, 0.22, 2, cream)
  box(x, 3.75, 1.76, 1.22, 0.13, 1.38, side === 1 ? pine : red)
  box(x, 3.83, 1.87, 1.25, 0.044, 0.72, 0xffffff, fabric)
  orb(x, 3.79, 0.81, 0.44, cream, plain, 0.12, 0.24)
  block(x, 1.48, 1.24, 2.06, loft, 4)
  box(x, 3.45, -1.52, 1.23, 0.65, 0.55, oak, wood)
  block(x, -1.52, 1.23, 0.55, loft, 4)
  lantern(x, 3.78, -1.52, 0.46)
  lamp(x, 4.33, -1.43, 0xffa045, 3.4, 3.55)
  garland((t) => [side * 4.28, 5.16 - 0.27 * sin(PI * t), -1.15 + 2.3 * t], 23)
}
