import { plank } from './interiorTimber.js'
import { hauntPainting } from './paintings.js'
import fjord from '../art/fjord.jpg'
import moonlight from '../art/moonlight.jpg'
import sleigh from '../art/sleigh.jpg'
import fox from '../art/fox.jpg'
import birds from '../art/birds.jpg'
import deer from '../art/deer.jpg'
import * as T from 'three'
import {
  floor,
  loft,
  loftSteps,
  lamp,
  wood,
  gold,
  glow,
  plain,
  box,
  put,
  rod,
  orb,
  bulb,
  range,
  PI,
  sin,
  cos,
} from './world.js'
import { garland, bow, star } from './christmas.js'
import { fabric, blue, wool, cushion, rug } from './interiorTextiles.js'

const oak = 0xac652e,
  walnut = 0x532820,
  red = 0xb21824,
  cream = 0xffebc4,
  spruce = 0x183b31,
  brass = 0xefb34a
const porcelain = new T.MeshStandardMaterial({ roughness: 0.21 })
const ring = new T.TorusGeometry(1, 0.128, 8, 32)
function hoop(x, y, z, r, c, mat, angle = PI / 2) {
  put(ring, mat, c, [x, y, z], [r, r, r], [angle, 0, 0])
}

// Little pepperkakehus with iced gables, sugared tiles and a piped doorway
function gingerbread(x, z) {
  const ginger = 0x9c4921
  box(x, 1.29, z, 0.59, 0.04, 0.49, walnut, wood)
  cushion(x, 1.31, z, 0.56, 0.035, 0.46, cream, plain)
  box(x, 1.445, z, 0.382, 0.24, 0.321, ginger)
  box(x, 1.56, z, 0.265, 0.265, 0.32, ginger, plain, [0, 0, PI / 4])
  box(x, 1.403, z + 0.162, 0.086, 0.158, 0.014, walnut)
  for (const side of [-1, 1]) {
    const u = x + side * 0.115
    box(u, 1.646, z, 0.33, 0.029, 0.408, ginger, plain, [0, 0, (-side * PI) / 4])
    box(u, 1.455, z + 0.163, 0.071, 0.083, 0.01, 0xffb243, glow)
    box(u, 1.455, z + 0.17, 0.008, 0.088, 0.008, cream)
    box(u, 1.455, z + 0.17, 0.076, 0.008, 0.008, cream)
    box(x + side * 0.047, 1.41, z + 0.173, 0.011, 0.171, 0.011, cream)
    rod([x, 1.78, z + 0.205], [x + side * 0.232, 1.548, z + 0.205], 0.015, cream)
    for (let i = 0; i < 9; i++) {
      const v = z - 0.188 + i * 0.047
      orb(x + side * 0.231, 1.548, v, 0.021, cream, plain, range(0.023, 0.055), 0.021)
      for (let row = 0; row < 4; row++) {
        const d = row * 0.06 + 0.023
        orb(x + side * d, 1.785 - d, v, 0.019, [red, cream, spruce, brass][(i + row) % 4], porcelain)
      }
    }
  }
  box(x, 1.496, z + 0.173, 0.107, 0.011, 0.011, cream)
  rod([x, 1.784, z - 0.205], [x, 1.784, z + 0.205], 0.018, cream)
  hoop(x, 1.612, z + 0.164, 0.041, cream, plain, 0)
  bulb(x, 1.612, z + 0.166, 0.028)
}
gingerbread(-1.24, -2.84)

// Short red caps, bulbous noses and combed wool beards
function nisse(x, y, z, h, angle) {
  const at = (u, v, w) => [
    x + h * (u * cos(angle) + w * sin(angle)),
    y + h * v,
    z + h * (w * cos(angle) - u * sin(angle)),
  ]
  orb(...at(0, 0.264, 0), 0.214 * h, 0x686260, wool, 0.249 * h, 0.197 * h)
  for (const side of [-1, 1]) {
    orb(...at(side * 0.129, 0.069, 0.127), 0.089 * h, walnut, wool, 0.064 * h, 0.137 * h)
    orb(...at(side * 0.21, 0.24, 0.076), 0.066 * h, red, wool, 0.09 * h, 0.072 * h)
  }
  for (let i = -9; i <= 9; i++) {
    const u = i * 0.018
    rod(at(u, 0.486, 0.14), at(u * 0.45, 0.088 + Math.abs(u) * 0.92, 0.229), 0.035 * h, cream, wool, true)
  }
  rod(at(0, 0.451, 0), at(-0.093, 0.88, 0), 0.243 * h, red, wool, true)
  rod(at(-0.063, 0.758, 0), at(-0.25, 0.923, 0), 0.073 * h, red, wool, true)
  orb(...at(-0.25, 0.915, 0), 0.059 * h, cream, wool)
  orb(...at(0, 0.453, 0), 0.251 * h, red, wool, 0.055 * h, 0.245 * h)
  orb(...at(0, 0.388, 0.212), 0.081 * h, 0xffb18e)
}
nisse(3.787, 1.756, 0.705, 0.51, -1.29)
nisse(3.794, 1.756, 2.277, 0.431, -1.83)
nisse(2.26, 0.827, -5.32, 0.41, 1.28)
nisse(-0.66, 1.275, -2.81, 0.445, 0.28)

// Embedded JPEGs work even in a file:// tab with no server.
const paintings = { fjord, moonlight, sleigh, fox, birds, deer }
function frame(x, y, z, width, height, a, name) {
  const subject = paintings[name]
  const textile = subject === deer
  const at = (d) => [x + sin(a) * d, y, z + cos(a) * d]
  const texture = new T.TextureLoader().load(subject, (image) => {
    const ratio = ((width / height) * image.image.height) / image.image.width
    image.repeat.set(Math.min(1, ratio), Math.min(1, 1 / ratio))
    image.offset.set((1 - image.repeat.x) / 2, (1 - image.repeat.y) / 2)
  })
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  const artwork = new T.MeshStandardMaterial({
    map: texture,
    roughness: textile ? 0.98 : 0.82,
    bumpMap: texture,
    bumpScale: textile ? 0.0018 : 0.00065,
    emissiveMap: texture,
    emissive: 0xffffff,
    emissiveIntensity: 0.24,
  })
  hauntPainting(artwork, name)
  const rim = textile ? 0.055 : 0.069
  box(...at(0), width + 2 * rim, height + 2 * rim, 0.04, walnut, wood, [0, a, 0])
  box(...at(0.021), width + 0.036, height + 0.036, 0.008, brass, gold, [0, a, 0])
  box(...at(0.026), width + 0.019, height + 0.019, 0.009, textile ? walnut : cream, plain, [0, a, 0])
  put(new T.PlaneGeometry(width, height), artwork, 0xffffff, at(0.031), [1, 1, 1], [0, a, 0])
  for (const side of [-1, 1]) {
    const edge = (width / 2 + rim * 0.68) * side
    box(
      x + edge * cos(a) + 0.022 * sin(a),
      y,
      z - edge * sin(a) + 0.022 * cos(a),
      rim * 0.67,
      height + 2 * rim,
      0.032,
      walnut,
      wood,
      [0, a, 0],
    )
    box(
      ...at(0.022).map((v, i) => (i === 1 ? v + side * (height / 2 + rim * 0.68) : v)),
      width + rim * 0.65,
      rim * 0.67,
      0.032,
      walnut,
      wood,
      [0, a, 0],
    )
  }
}
frame(0.004, 1.964, 3.204, 1.256, 0.918, PI, 'fjord')
frame(-4.39, 1.977, -1.64, 1.496, 1.064, PI / 2, 'moonlight')
frame(4.39, 1.933, -2.47, 1.004, 0.741, -PI / 2, 'sleigh')
frame(-2.67, 4.277, -1.356, 0.803, 0.62, PI / 2, 'fox')
frame(2.23, 4.277, 1.356, 0.803, 0.62, -PI / 2, 'birds')
frame(1.605, 2.037, -3.211, 1.44, 0.72, 0, 'deer')
// A small brass picture lamp kept clear of the door moulding.
for (const x of [1.39, 1.82]) {
  rod([x, 2.54, -3.25], [x, 2.61, -3.015], 0.011, brass, gold)
}
rod([1.263, 2.612, -3.015], [1.947, 2.612, -3.015], 0.042, brass, gold)
rod([1.28, 2.584, -3.029], [1.93, 2.584, -3.029], 0.018, 0xffde91, glow)
lamp(1.6, 2.456, -2.883, 0xffdfaa, 0.52, 1.42)
garland((t) => [2.234 + 1.97 * t, 2.54 - 0.105 * sin(PI * t), -5.421], 25)
const { start, end, width, z: centre } = loftSteps
garland(
  (t) => [
    start + 0.06 + t * (end - start - 0.1),
    floor + 0.92 + t * (loft - floor - 0.22),
    centre + width / 2 + 0.081,
  ],
  34,
)
for (const side of [-1, 1]) {
  const rail = centre + (side * width) / 2
  garland(
    (t) => [
      start - 0.04 + t * (end - start + 0.04),
      loft + 0.898 - 0.086 * sin(PI * 2 * t),
      rail + side * 0.03,
    ],
    31,
  )
  for (const x of [start - 0.02, end - 0.1])
    bow(x, loft + 0.895, rail + side * 0.166, 0.29, side === 1 ? 0 : PI)
}
rug(-0.71, loft + 0.016, centre + width / 2 + 0.715, 3.324, 1.115, blue)
rug(-0.47, loft + 0.016, centre - width / 2 - 0.72, 3.39, 0.968, fabric)

// Low bookshelves along the knee walls, bindings stamped with gold bands
for (const side of [-1, 1]) {
  const z = side * 2.241
  for (const y of [3.19, 3.467, 3.752]) plank(-0.2, y, z, 3.85, 0.044, 0.35, oak, 0.005)
  for (let i = 0; i <= 4; i++) box(-2.094 + i * 0.947, 3.48, z, 0.038, 0.62, 0.347, walnut, wood)
  for (const y of [3.213, 3.49])
    for (let shelf = 0; shelf < 4; shelf++) {
      let x = -2.06 + shelf * 0.947
      while (x < -1.288 + shelf * 0.947) {
        const w = range(0.041, 0.084),
          h = range(0.153, 0.234)
        const c = [0x3e2822, 0x622e26, 0x2c4941, 0x815422, 0x83303c, 0x243545][Math.floor(range(0, 6))]
        box(x + w * 0.5, y + h * 0.5, z, w, h, 0.24, c)
        for (const band of [0.13, 0.77, 0.85])
          box(x + w * 0.5, y + h * band, z - side * 0.122, w * 0.923, 0.006, 0.005, brass, gold)
        x += w + 0.004
      }
    }
  garland((t) => [-2.1 + 3.775 * t, 3.788, side * 2.143], 40)
  nisse(side * 0.869, 3.78, side * 2.243, 0.389, side > 0 ? PI : 0)
  const x = side * 3.52
  nisse(x + side * 0.36, 3.78, -1.516, 0.441, -0.57 * side)
  rug(x, 3.14, -0.352, 1.254, 1.201, side === 1 ? blue : fabric)
}
for (const x of [-2.77, 2.32]) {
  garland((t) => [x, 5.166 + 0.35 * sin(PI * t), -1.12 + t * 2.24], 24)
  star(x + 0.201, 5.392, 0, 0.181, PI / 2)
  star(x - 0.201, 5.392, 0, 0.181, -PI / 2)
}
