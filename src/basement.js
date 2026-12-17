import { oldGlass, snowCap } from './frostwork.js'
import { assembleDoor } from './joinery.js'
import { backPorch } from './exterior.js'
import { masonry } from './masonry.js'
import { laundry, plumbing, washroom, stores } from './utilityRoom.js'
import * as T from 'three'
import {
  backSteps,
  cellar,
  cellarDoor,
  floor,
  half,
  scene,
  doors,
  box,
  block,
  beam,
  rod,
  lamp,
  wood,
  glow,
} from './world.js'

const lime = 0xe4dfcd,
  concrete = 0x998e7e,
  pine = 0xc49160,
  iron = 0x484e52
const ceiling = -0.08
const height = ceiling - cellar
const mid = cellar + height / 2
function solid(x, z, w, d, h = height, color = lime, mat = masonry) {
  box(x, cellar + h / 2, z, w, h, d, color, mat)
  block(x, z, w, d, cellar, cellar + h)
}

// Foundation and separate rear entrance, below the kitchen.
box(0, cellar - 0.09, 0, 9.2, 0.18, 6.84, concrete, masonry)
solid(0, half, 9.18, 0.19)
solid(4.5, 0, 0.19, half * 2)
const left = cellarDoor - 0.63,
  right = cellarDoor + 0.63
solid((-4.59 + left) / 2, -half, left + 4.59, 0.19)
solid((right + 4.59) / 2, -half, 4.59 - right, 0.19)
box(cellarDoor, ceiling - 0.09, -half, 1.26, 0.18, 0.19, lime, masonry)
for (const x of [left, right]) box(x, mid, -half, 0.084, height, 0.27, iron, wood)
const door = new T.Group()
door.position.set(left + 0.035, cellar, -half)
scene.add(door)
doors.push({ pivot: door, angle: 0, swing: Math.PI / 2, center: [cellarDoor, cellar, -half], open: 0 })
function panel(x, y, w, h, color, z = 0, depth = 0.075, glass = false) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, depth), new T.MeshStandardMaterial({ color }))
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  if (glass) {
    mesh.material = oldGlass
    mesh.castShadow = false
  }
  door.add(mesh)
}
const paint = 0x1a292e
panel(0.59, 0.44, 1.18, 0.88, paint)
panel(0.59, 1.95, 1.18, 0.18, paint)
for (const x of [0.08, 1.1]) panel(x, 1.37, 0.16, 0.98, paint)
panel(0.59, 1.37, 0.86, 0.98, 0x586371, 0, 0.017, true)
for (const sign of [-1, 1]) panel(1.03, 0.95, 0.18, 0.045, 0xb3af9f, sign * 0.074, 0.09)

for (const side of [-1, 1]) {
  for (const y of [0.107, 0.761, 0.862, 1.88]) {
    panel(0.59, y, 0.941, 0.041, 0x445454, 0.042 * side, 0.026)
  }
  for (const x of [0.148, 1.03]) panel(x, 0.437, 0.039, 0.66, 0x42534f, 0.042 * side, 0.022)
  panel(0.59, 0.439, 0.816, 0.591, 0x273737, 0.048 * side, 0.027)
  panel(1.031, 0.94, 0.054, 0.165, 0xb59046, 0.043 * side, 0.022)
  panel(0.59, 0.036, 1.05, 0.052, 0x6d6c63, 0.047 * side, 0.019)
}
assembleDoor(door)
box(cellarDoor, cellar + 0.009, -3.386, 1.23, 0.021, 0.193, 0x7c786a)
box(cellarDoor, -0.21, -3.451, 1.44, 0.083, 0.082, iron, wood)
box(cellarDoor, -0.153, -3.464, 1.496, 0.036, 0.113, 0xa89c87, wood)
snowCap(cellarDoor, -0.135, -3.482, 1.49, 0.041, 0.066)
// Two small recessed windows face the downhill gable.
block(-4.5, 0, 0.19, half * 2, cellar, ceiling)
let edge = -half
for (const [z, width, sill] of [
  [-2.16, 0.53, -0.83],
  [-0.42, 1.06, -1.05],
]) {
  const start = z - width / 2
  box(-4.5, mid, (edge + start) / 2, 0.19, height, start - edge, lime, masonry)
  box(-4.5, (cellar + sill) / 2, z, 0.19, sill - cellar, width, lime, masonry)
  box(-4.5, -0.19, z, 0.19, 0.22, width, lime, masonry)
  const y = (sill - 0.3) / 2
  for (const offset of [-0.5, 0, 0.5]) box(-4.5, y, z + offset * width, 0.13, -0.3 - sill, 0.04, lime, wood)
  for (const rail of [sill, y, -0.3]) box(-4.5, rail, z, 0.14, 0.042, width, lime, wood)
  box(-4.5, sill, z, 0.34, 0.065, width + 0.1, lime, masonry)
  const pane = new T.Mesh(new T.PlaneGeometry(width, -0.3 - sill), oldGlass)
  pane.position.set(-4.501, y, z)
  pane.rotation.y = -Math.PI / 2
  scene.add(pane)
  snowCap(-4.625, sill + 0.027, z, width + 0.106, 0.035, 0.067, Math.PI / 2)
  edge = z + width / 2
}
box(-4.5, mid, (edge + half) / 2, 0.19, height, half - edge, lime, masonry)

// The west entrance to the vindfang is reached from the foot of the hill.
const { start, end, z, width, count } = backSteps
const run = (end - start) / count,
  rise = (floor - cellar) / count
for (let i = 0; i < count; i++) {
  const x = start + (i + 0.5) * run,
    y = cellar + (i + 1) * rise
  box(x, y - 0.04, z, run + 0.04, 0.08, width, lime, wood)
}
for (const side of [-1, 1]) {
  const rail = z + (side * width) / 2
  beam([start, cellar, rail], [end, floor, rail], 0.17, 0.095, lime, wood)
  block((start + end) / 2, rail, end - start, 0.07, cellar, floor + 0.9)
  for (const offset of [0.35, 0.63, 0.93])
    beam([start, cellar + offset, rail], [end, floor + offset, rail], 0.11, 0.063, lime, wood)
  for (const x of [start, end]) {
    const y = x === start ? cellar : floor
    box(x, y + 0.48, rail, 0.096, 1.02, 0.096, lime, wood)
  }
}
backPorch()
// L-shaped utility area around a timber storeroom and a small WC.
solid(-3.53, -1.02, 1.83, 0.12)
solid(-2.62, -2.98, 0.12, 0.56)
solid(-2.62, -1.25, 0.12, 0.48)
box(-2.62, -0.22, -2.095, 0.12, 0.28, 1.21, lime, masonry)
solid(0.62, 1.35, 0.12, 3.86, height, pine, wood)
solid(-3.52, -0.58, 1.82, 0.12, height, pine, wood)
solid(-0.4, -0.58, 2.08, 0.12, height, pine, wood)
box(-2.025, -0.22, -0.58, 1.17, 0.28, 0.12, pine, wood)
for (let i = 0; i < 9; i++) box(0.714, mid, -0.53 + i * 0.46, 0.078, height, 0.059, 0x865c3b, wood)
for (const y of [-0.21, -1.16, -2.22]) box(0.71, y, 1.34, 0.07, 0.075, 3.83, 0xa37248, wood)
for (let i = 0; i < 30; i++) box(0, -0.095, -3.19 + i * 0.22, 8.84, 0.05, 0.216, pine, wood)
for (let i = 0; i < 10; i++) box(-4.05 + i * 0.9, -0.18, 0, 0.102, 0.145, 6.51, 0x895634, wood)
solid(2.36, 0.76, 0.105, 0.105, height, 0x704932, wood)
box(2.36, -0.27, 0, 0.135, 0.14, 6.48, 0x704932, wood)

// Exposed services, laundry and the raised concrete lip along the bedrock.
solid(4.02, 0, 0.78, 6.46, 0.45, concrete)
solid(2.12, 2.86, 3.08, 0.75, 0.35, concrete)
for (const z of [-1.6, -1.42]) {
  rod([-4.34, -0.32, z], [3.48, -0.32, z], 0.045, iron)
  rod([3.48, -0.32, z], [3.48, cellar, z], 0.045, iron)
}
plumbing()
block(2.51, -2.7, 0.82, 0.82, cellar, -0.59)
laundry()
block(1.26, 1.86, 0.76, 0.74, cellar, cellar + 0.99)
for (let i = 0; i < 5; i++) box(4.02, -1.79 + i * 0.072, 0.6, 0.34, 0.065, 2.92 - i * 0.14, pine, wood)
for (let i = 0; i < 3; i++) box(-3.98, -1.93 + i * 0.61, 1.39, 0.72, 0.065, 3.32, pine, wood)
block(-3.98, 1.39, 0.72, 3.32, cellar, ceiling)
for (const z of [-0.22, 1.4, 3]) for (const x of [-4.28, -3.66]) box(x, mid, z, 0.07, height, 0.07, iron)
washroom()
stores()
block(-3.98, -1.61, 0.28, 0.52, cellar, cellar + 0.82)
block(-3.69, -1.61, 0.64, 0.52, cellar, -1.78)
// A loop of garden hose at the post, as in the utility room photo.
for (let i = 0; i < 4; i++) {
  const loop = new T.Mesh(
    new T.TorusGeometry(0.39 + i * 0.017, 0.019, 7, 40),
    new T.MeshStandardMaterial({ color: 0xe1a73a }),
  )
  loop.position.set(2.39 + i * 0.02, cellar + 0.035 + 0.042 * i, 0.74)
  loop.rotation.x = Math.PI / 2
  scene.add(loop)
}
rod([2.51, -0.6, -2.7], [2.51, -0.31, -2.7], 0.04, iron)
rod([2.51, -0.31, -2.7], [2.51, -0.31, -1.6], 0.04, iron)
for (const [x, z] of [
  [1.89, 0.1],
  [0.75, -1.98],
  [-2.25, 1.54],
  [-2.9, -2.13],
]) {
  box(x, -0.29, z, 0.21, 0.07, 1.03, iron)
  box(x, -0.34, z, 0.132, 0.04, 0.94, 0xfff2d7, glow)
  lamp(x, -0.53, z, 0xffdbad, 3.75, 4.4)
}
lamp(1.15, 1.82, -4.69, 0xffcd94, 3.5, 4.1)
box(1.63, 1.93, -5.01, 0.16, 0.21, 0.14, 0xffddac, glow)
lamp(-1.45, -0.64, -3.93, 0xffb766, 2.4, 3.6)
box(-1.45, -0.48, -3.53, 0.24, 0.14, 0.16, 0xffde98, glow)
