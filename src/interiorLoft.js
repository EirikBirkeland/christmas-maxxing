import { plank } from './interiorTimber.js'
import * as T from 'three'
import { box, orb, rod, put, PI, sin, cos, gold, wood, bulb, glow, plain } from './world.js'
import { warm } from './illumination.js'
import { variation, turned, contact } from './interiorCraft.js'
import { wool } from './interiorTextiles.js'

const brass = 0xcb944e,
  linen = 0xffda95,
  scarlet = 0x991f28
const sconce = turned([
  [0, 0],
  [0.11, 0],
  [0.114, 0.009],
  [0.11, 0.017],
  [0.063, 0.022],
  [0.049, 0.047],
  [0.025, 0.051],
  [0.025, 0.065],
  [0, 0.065],
])
const glass = turned(
  [
    [0.036, 0],
    [0.047, 0.011],
    [0.066, 0.019],
    [0.086, 0.06],
    [0.091, 0.091],
    [0.089, 0.121],
    [0.08, 0.16],
    [0.071, 0.188],
    [0.075, 0.201],
    [0.073, 0.207],
    [0.067, 0.207],
    [0.066, 0.192],
    [0.071, 0.167],
    [0.077, 0.113],
    [0.072, 0.059],
    [0.039, 0],
  ],
  40,
)
const opaline = new T.MeshStandardMaterial({
  roughness: 0.27,
  emissive: 0xffaa48,
  emissiveIntensity: 1.52,
})
function wallLamp(side) {
  const x = side * 4.385,
    z = 0.986
  rod([x, 4.467, z], [side * 4.432, 4.467, z], 0.064, brass, gold)
  put(sconce, gold, brass, [x, 4.467, z], [1, 1, 1], [0, 0, (side * PI) / 2])
  const u = x - side * 0.261
  rod([x, 4.467, z], [u, 4.396, z], 0.013, brass, gold)
  orb(u, 4.39, z, 0.029, brass, gold)
  rod([u, 4.401, z], [u, 4.49, z], 0.021, brass, gold)
  rod([u, 4.464, z], [u, 4.502, z], 0.049, brass, gold)
  put(glass, opaline, linen, [u, 4.492, z], [1, 1, 1])
  bulb(u, 4.597, z, 0.046)
  warm(u, 4.56, z, 1.47, 1.46)
  warm(side * 3.73, 4.208, 1.34, 1.27, 0.589)
}

function bear(x, y, z, side) {
  const fur = 0xc58b55,
    belly = 0xe9bd89
  const at = (u, v, w) => [x + u * side, y + v, z - w]
  orb(...at(0, 0.121, 0), 0.094, fur, wool, 0.132, 0.092)
  orb(...at(0, 0.109, 0.022), 0.071, belly, wool, 0.084, 0.083)
  for (const sign of [-1, 1]) {
    orb(...at(0.098 * sign, 0.134, 0.021), 0.045, fur, wool, 0.087, 0.056)
    orb(...at(0.078 * sign, 0.044, 0.066), 0.056, fur, wool, 0.053, 0.094)
    orb(...at(0.078 * sign, 0.044, 0.149), 0.036, belly, wool, 0.034, 0.014)
    orb(...at(0.069 * sign, 0.312, -0.015), 0.042, fur, wool, 0.039, 0.021)
    orb(...at(0.069 * sign, 0.312, 0.004), 0.026, belly, wool, 0.025, 0.011)
  }
  orb(...at(0, 0.262, 0.019), 0.101, fur, wool, 0.091, 0.086)
  orb(...at(0, 0.244, 0.093), 0.058, belly, wool, 0.041, 0.041)
  orb(...at(0, 0.248, 0.132), 0.017, 0x321817, plain, 0.013, 0.01)
  for (const sign of [-1, 1]) {
    orb(...at(0.045 * sign, 0.272, 0.094), 0.009, 0x271817)
    orb(...at(0.045 * sign + 0.002, 0.274, 0.103), 0.0022, linen, glow)
  }
  orb(...at(0, 0.195, 0), 0.09, scarlet, wool, 0.035, 0.091)
  box(...at(0.04, 0.139, 0.102), 0.049, 0.131, 0.021, scarlet, wool, [0, 0, side * 0.13])
  for (const v of [0.086, 0.096])
    box(...at(0.046, v, 0.114), 0.05, 0.004, 0.003, linen, wool, [0, 0, side * 0.13])
}
const hardbacks = [0x7a2d29, 0x253e47, 0x415442]
export function book(x, y, z, w, d, h, rotation, index) {
  const cover = hardbacks[index]
  for (const side of [-1, 1])
    box(x, y + h * (side === 1 ? 0.94 : 0.06), z, w, h * 0.12, d, cover, plain, [0, rotation, 0])
  box(x, y + h * 0.5, z, w * 0.953, h * 0.868, d * 0.931, 0xe3ccad, wood, [0, rotation, 0])
  const at = (u, v, w) => [
    x + u * cos(rotation) + w * sin(rotation),
    y + v,
    z + w * cos(rotation) - u * sin(rotation),
  ]
  box(...at(-w * 0.468, h / 2, 0), w * 0.062, h, d, cover, plain, [0, rotation, 0])
  for (const sign of [-1, 1]) {
    box(...at(w * 0.406 * sign, h + 0.0005, 0), 0.002, 0.001, d * 0.832, brass, gold, [0, rotation, 0])
    box(...at(0, h + 0.0005, d * 0.415 * sign), w * 0.812, 0.001, 0.002, brass, gold, [0, rotation, 0])
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    rod(
      at(0, h + 0.002, 0),
      at(w * 0.187 * cos(a), h + 0.002, w * 0.187 * sin(a)),
      w * 0.024,
      brass,
      gold,
      true,
    )
  }
  contact(x, y, z, w * 1.37, d * 1.43, rotation)
}
function bookshelf(x, y, z) {
  for (let i = 0; i < 3; i++) book(x, y + i * 0.039, z, 0.205, 0.26, 0.039, variation(-0.25, 0.28), i)
}

export function decorateBedroom(x, side) {
  wallLamp(side)
  bear(x + side * 0.35, 3.858, 0.985, side)
  bookshelf(x - side * 0.373, 3.775, -1.49)
  contact(x, 3.775, -1.52, 0.387)
  contact(x + side * 0.36, 3.775, -1.516, 0.23)
  // Woven hearts hung directly on a sloping beam.
  const length = 1.024
  const anchorX = x + side * 0.38
  for (let i = 0; i < 4; i++) {
    const z = -1.119 - (length * i) / 4
    const y = 6.252 + 0.85 * z - 0.11
    const h = 0.17 + 0.18 * (0.5 + 0.5 * cos(i * 3))
    rod([anchorX, y, z], [anchorX, y - h, z], 0.0025, brass, gold)
    const cy = y - h - 0.037
    for (const sign of [-1, 1]) {
      orb(anchorX + sign * 0.034, cy, z, 0.045, sign === side ? scarlet : linen, wool, 0.044, 0.014)
    }
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 4; col++) {
        const px = anchorX + 0.02 * (row - col)
        const py = cy + 0.022 - 0.02 * (row + col)
        box(px, py, z, 0.028, 0.028, 0.024, (row + col) % 2 ? scarlet : linen, wool, [0, 0, PI / 4])
      }
  }
}

// Three fitted drawers under the eaves. Each bail swings clear of the
// panel on two brass eyes. The worn escutcheon sits proud of the veneer.
const bail = new T.TorusGeometry(0.044, 0.0048, 8, 28, Math.PI)
const edgeRing = new T.TorusGeometry(0.017, 0.002, 6, 23)
const plate = turned([
  [0, 0],
  [0.019, 0],
  [0.022, 0.003],
  [0.021, 0.006],
  [0.017, 0.009],
  [0.009, 0.011],
  [0.009, 0.021],
  [0.012, 0.024],
  [0.008, 0.027],
  [0, 0.028],
])
const trivet = turned(
  [
    [0, 0],
    [0.169, 0],
    [0.174, 0.006],
    [0.172, 0.014],
    [0.16, 0.018],
    [0.164, 0.023],
    [0.163, 0.028],
    [0, 0.028],
  ],
  38,
)
export function dresser(x, y, z) {
  const oak = 0xae6738,
    walnut = 0x53251a,
    honey = 0xc3854d
  const front = z + 0.279
  put(trivet, wood, walnut, [x, y + 0.655, z], [1, 1, 1])
  contact(x, y + 0.655, z, 0.427)
  box(x, y + 0.33, z, 1.178, 0.55, 0.506, walnut, wood)
  plank(x, y + 0.043, z, 1.224, 0.076, 0.553, walnut, 0.011)
  plank(x, y + 0.626, z, 1.238, 0.058, 0.59, oak, 0.011, 'rail')
  for (const side of [-1, 1]) {
    plank(x + side * 0.57, y + 0.33, front - 0.023, 0.061, 0.54, 0.049, oak, 0.008)
    plank(x + side * 0.572, y + 0.331, front + 0.002, 0.009, 0.526, 0.007, honey, 0.002)
  }
  for (let index = 0; index < 3; index++) {
    const level = y + 0.168 + index * 0.173
    plank(x, level, front - 0.008, 1.062, 0.16, 0.05, index === 1 ? 0x884729 : 0x934e29, 0.009)
    plank(x, level, front + 0.015, 1.027, 0.128, 0.019, oak, 0.008, 'rail')
    for (const side of [-1, 1]) {
      box(x, level + side * 0.048, front + 0.025, 0.987, 0.003, 0.0015, honey, wood)
      const center = x + side * 0.324
      for (const edge of [-1, 1]) {
        const pivot = center + edge * 0.044
        put(plate, gold, brass, [pivot, level + 0.017, front + 0.024], [1, 1, 1], [PI / 2, 0, 0])
        put(edgeRing, gold, honey, [pivot, level + 0.017, front + 0.033], [1, 1, 1])
      }
      put(bail, gold, brass, [center, level + 0.017, front + 0.049], [1, 1, 1], [PI + 0.21, 0, 0])
    }
    orb(x, level, front + 0.026, 0.016, brass, gold, 0.025, 0.004)
    orb(x, level + 0.005, front + 0.03, 0.005, 0x381818, wood, 0.005, 0.0015)
    box(x, level - 0.003, front + 0.03, 0.006, 0.013, 0.001, 0x381818)
  }
}
