import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  block,
  camera,
  assembly,
  ground,
  box,
  put,
  wood,
  rod,
  orb,
  gold,
  PI,
  sin,
  cos,
  frost,
  snow,
  noise,
  bulb,
  canvasMap,
} from './world.js'
import { oldGlass, snowCap } from './frostwork.js'
import { powder } from './snowman.js'
import { sprig, wire, bead } from './christmasSpruce.js'
import { bow, star } from './trimmings.js'
import { warm } from './illumination.js'
import { contact, turned } from './interiorCraft.js'

const x = 8.91,
  z = 0.79
const y = ground(x, z) + 0.158
const birch = 0xfbeed3,
  pine = 0xab6941,
  brass = 0xe6a74c,
  teal = 0x33716b,
  iron = 0x372e2d
const red = [0xbe3230, 0xb52a25, 0xc2392d, 0xb52c22, 0xc0362e]
const pitch = 0.56
function point(u, v, w) {
  return [x + u, y + v, z + w]
}
function board(u, v, w, width, height, depth, color = birch, angle = 0) {
  box(...point(u, v, w), width, height, depth, color, wood, [0, 0, angle])
}
function wall(angle, distance) {
  const at = (u, v, d) =>
    point(u * cos(angle) + (distance + d) * sin(angle), v, -u * sin(angle) + (distance + d) * cos(angle))
  function panel(u, v, d, width, height, depth, color = birch, mat = wood) {
    box(...at(u, v, d), width, height, depth, color, mat, [0, angle, 0])
  }
  // Every course stops at the reveals. A narrow lip casts the shadow of
  // the overlap, and the exposed inside is unfinished honey-coloured pine.
  function clad(left, right, bottom, top) {
    const w = right - left
    const u = (right + left) / 2
    panel(u, (bottom + top) / 2, -0.025, w, top - bottom, 0.045, 0xd3905b)
    const start = Math.floor(bottom / 0.102)
    for (let i = start; i * 0.102 < top; i++) {
      const lower = Math.max(bottom, i * 0.102),
        upper = Math.min(top, (i + 1) * 0.102)
      const h = upper - lower
      if (h < 0.003) continue
      const ink = red[(i + 5) % 5]
      panel(u, (lower + upper) / 2, 0.008, w, h - 0.001, 0.024, ink)
      panel(u, lower + 0.006, 0.021, w, 0.012, 0.006, ink)
    }
  }
  function window(u, v, width, height, door = false) {
    panel(u, v, 0.007, width, height, 0.006, 0xf9feff, oldGlass)
    for (const side of [-1, 1]) {
      panel(u + side * (width / 2 + 0.015), v, 0.013, 0.055, height + 0.084, 0.109)
      panel(u, v + side * (height / 2 + 0.016), 0.013, width + 0.041, 0.054, 0.108)
    }
    panel(u, v, 0.014, width, 0.021, 0.039)
    panel(u, v, 0.014, 0.023, height, 0.039)
    if (!door) {
      const sill = v - height / 2 - 0.052
      panel(u, sill, 0.035, width + 0.164, 0.034, 0.151)
      panel(u, v + height / 2 + 0.057, 0.016, width + 0.136, 0.031, 0.124)
      snowCap(...at(u, sill + 0.016, 0.071), width + 0.14, 0.035, 0.045, angle)
      panel(u, v - height / 2 - 0.085, 0.036, width + 0.095, 0.032, 0.053)
    }
  }
  return { at, panel, clad, window }
}

function shell() {
  block(x, z, 1.81, 2.024)
  board(0, -0.132, 0, 1.691, 0.24, 1.861, 0x503632)
  for (let i = -6; i <= 6; i++) board(i * 0.135, -0.023, 0, 0.132, 0.046, 1.96, pine)
  const front = wall(0, 0.96),
    back = wall(PI, 0.96)
  back.clad(-0.87, 0.87, 0, 1.43)
  front.clad(-0.87, -0.648, 0, 1.43)
  front.clad(-0.648, -0.276, 0, 0.527)
  front.window(-0.462, 0.823, 0.372, 0.592)
  front.clad(-0.648, -0.276, 1.119, 1.43)
  front.clad(-0.276, -0.09, 0, 1.43)
  front.clad(-0.09, 0.548, 1.282, 1.43)
  front.clad(0.548, 0.87, 0, 1.43)
  for (const side of [-1, 1]) {
    const flank = wall((side * PI) / 2, 0.856)
    flank.clad(-0.96, -0.343, 0, 1.43)
    flank.clad(-0.343, 0.343, 0, 0.505)
    flank.window(0, 0.81, 0.686, 0.61)
    flank.clad(-0.343, 0.343, 1.115, 1.43)
    flank.clad(0.343, 0.96, 0, 1.43)
    board(side * 0.861, 0.022, 0, 0.052, 0.065, 1.94, 0x852920)
    board(side * 0.871, 1.377, 0, 0.066, 0.056, 1.95)
    for (const end of [-1, 1]) {
      board(side * 0.845, 0.712, end * 0.954, 0.105, 1.436, 0.093)
      for (const v of [0.082, 0.606, 1.269])
        bead(...point(side * 0.845, v, end * 1.001), 0.005, 0x81766a, gold)
      powder(...point(side * 0.797, -0.131, end * 0.962), 0.29, 0.166, 0.295, side)
    }
    powder(...point(side * 0.9, -0.13, -0.136), 0.227, 0.135, 0.984)
  }
  for (const gable of [front, back]) {
    for (let i = 0; i < 6; i++) {
      const v = 1.43 + i * 0.095
      const width = (2 * (2.02 - v)) / Math.tan(pitch)
      gable.panel(0, v + 0.0475, 0, Math.min(1.72, width), 0.094, 0.049, red[i % 5])
    }
  }
}

function roof() {
  const cover = new RoundedBoxGeometry(1.336, 0.147, 2.362, 4, 0.071)
  const p = cover.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      w = p.getZ(i)
    const accumulation = noise.noise(u * 4, w * 3, 9) + 0.35 * noise.noise(u * 8, w * 8, 3)
    p.setY(i, v + 0.036 * accumulation)
  }
  cover.computeVertexNormals()
  for (const side of [-1, 1]) {
    const angle = -side * pitch
    board(side * 0.53, 1.714, 0, 1.263, 0.074, 2.244, 0x522f28, angle)
    board(side * 1.054, 1.356, 0, 0.052, 0.112, 2.244)
    for (const end of [-1, 1]) {
      board(side * 0.54, 1.703, end * 1.115, 1.338, 0.122, 0.059, birch, angle)
      board(side * 0.54, 1.729, end * 1.149, 1.338, 0.031, 0.017, birch, angle)
    }
    for (let i = -3; i <= 3; i++) board(side * 0.95, 1.397, i * 0.334, 0.24, 0.09, 0.057, 0x8b4933, angle)
    put(cover, snow, frost, point(side * 0.573, 1.797, 0), [1, 1, 1], [0, 0, angle])
  }
  snowCap(...point(0, 2.104, 0), 2.35, 0.087, 0.151, PI / 2)
  // A low-voltage light string just under the verge boards.
  for (const side of [-1, 1]) {
    let previous = point(0, 1.938, 1.103)
    for (let i = 1; i <= 10; i++) {
      const u = side * i * 0.102
      const v = 1.938 - 0.064 * i - 0.025 * sin((i * PI) / 10)
      const socket = point(u, v, 1.103)
      wire(previous, socket, 0.0045, iron)
      wire(socket, point(u, v - 0.028, 1.103), 0.009, iron)
      bulb(...point(u, v - 0.042, 1.103), 0.017)
      previous = socket
    }
  }
  wire(point(0, 1.94, 1.048), point(0, 1.792, 1.048), 0.002, iron)
  star(...point(0, 1.643, 1.048), 0.154)
}

function entry() {
  const door = wall(0, 0.96)
  const middle = 0.229
  door.panel(middle, 0.334, 0.002, 0.625, 0.648, 0.047, teal)
  door.panel(middle, 1.218, 0.002, 0.625, 0.115, 0.047, teal)
  door.window(middle, 0.914, 0.462, 0.498, true)
  for (const side of [-1, 1]) {
    door.panel(middle + side * 0.278, 0.9, 0.003, 0.087, 0.527, 0.047, teal)
    door.panel(middle + side * 0.336, 0.651, 0.023, 0.078, 1.326, 0.102)
    door.panel(middle + side * 0.262, 0.324, 0.034, 0.045, 0.598, 0.02, 0x437a71)
    door.panel(middle, 0.324 + side * 0.275, 0.034, 0.487, 0.044, 0.02, 0x437a71)
    const hinge = 0.649 + side * 0.465
    door.panel(middle - 0.273, hinge, 0.05, 0.108, 0.036, 0.012, iron, gold)
    rod(
      door.at(middle - 0.305, hinge - 0.034, 0.059),
      door.at(middle - 0.305, hinge + 0.034, 0.059),
      0.012,
      iron,
      gold,
    )
  }
  for (let i = -3; i <= 3; i++) door.panel(middle + 0.068 * i, 0.323, 0.025, 0.064, 0.496, 0.017, teal)
  door.panel(middle, 1.311, 0.027, 0.803, 0.078, 0.106)
  door.panel(middle, 1.365, 0.042, 0.841, 0.032, 0.131)
  door.panel(middle + 0.265, 0.581, 0.048, 0.049, 0.116, 0.016, brass, gold)
  rod(door.at(middle + 0.265, 0.6, 0.047), door.at(middle + 0.265, 0.6, 0.101), 0.014, brass, gold)
  bead(...door.at(middle + 0.265, 0.6, 0.102), 0.027, brass, gold)
  for (let i = 0; i < 3; i++) board(middle, -0.048, 1.076 + i * 0.133, 1.082, 0.092, 0.131, pine)
  for (const u of [-0.206, 0.661]) {
    board(u, -0.126, 1.191, 0.081, 0.162, 0.416, 0x704538)
    powder(...point(u, -0.014, 1.24), 0.111, 0.052, 0.168, 0.06)
  }
  block(x + middle, z + 1.212, 1.08, 0.37, y - 0.35, y + 0.002)
  for (let i = 0; i < 38; i++) {
    const a = (i * 2 * PI) / 38
    const at = (r, offset, d) => door.at(middle + r * cos(a + offset), 0.34 + r * sin(a + offset), d)
    sprig(at(0.143, 0, 0.061), at(0.176, 0.49, 0.093), 0.033, i % 3 ? 0x22522b : 0x3b6935, a)
    sprig(at(0.145, 0, 0.069), at(0.116, 0.403, 0.089), 0.027, 0x327034, a * 2)
    if (i % 4 === 0) bead(...at(0.14, 0, 0.109), 0.014, i % 3 ? 0xc0181b : brass, gold)
  }
  bow(...door.at(middle, 0.222, 0.113), 0.13)
  warm(...point(middle, 0.787, 1.358), 1.6, 0.96)
}

shell()
roof()
entry()

// A pair of tied gingham curtains inside each side window. The gathers
// tighten at the waist, leaving the middle clear to see through the house.
const checks = canvasMap(384, (ctx, n) => {
  ctx.fillStyle = '#f5d9b7'
  ctx.fillRect(0, 0, n, n)
  ctx.fillStyle = '#9815188c'
  for (let i = 0; i < n; i += 24) {
    ctx.fillRect(i, 0, 12, n)
    ctx.fillRect(0, i, n, 12)
  }
})
checks.colorSpace = T.SRGBColorSpace
checks.anisotropy = 4
const cotton = new T.MeshStandardMaterial({ map: checks, side: T.DoubleSide, roughness: 0.95 })
function curtains() {
  for (const side of [-1, 1]) {
    rod(point(side * 0.777, 1.165, -0.441), point(side * 0.777, 1.165, 0.441), 0.009, brass, gold)
    for (const end of [-1, 1]) {
      const cloth = new T.PlaneGeometry(1, 1, 24, 30)
      const { position, uv } = cloth.attributes
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i)
        const gather = Math.sin(v * PI) ** 3
        const outer = 0.399 - 0.033 * gather
        const width = 0.217 - 0.168 * gather
        const fold = 0.017 * sin(19 * u + v) * (1 - 0.36 * gather)
        position.setXYZ(i, side * (0.768 + fold), 0.397 + 0.77 * v + fold * 0.31, end * (outer - width * u))
        uv.setX(i, 0.33 * u)
      }
      cloth.computeVertexNormals()
      put(cloth, cotton, 0xffffff, point(0, 0, 0), [1, 1, 1])
      orb(...point(side * 0.768, 0.78, end * 0.34), 0.032, brass, gold, 0.017, 0.044)
      bead(...point(side * 0.777, 1.165, end * 0.448), 0.018, brass, gold)
    }
  }
}

const buttons = new T.MeshStandardMaterial({ metalness: 0.39, roughness: 0.26 })
// Keep the glass buttons unlit. From outside the playhouse the only
// giveaway is that the wooden head slowly turns in its socket.
function teddyHead(center, honey, cream) {
  const at = (u, v, w) => [u, v - 0.317, w - 0.033]
  const head = assembly(() => {
    orb(0, 0, 0, 0.142, honey, wood, 0.129, 0.121)
    orb(...at(0, 0.291, 0.138), 0.069, cream, wood, 0.049, 0.035)
    orb(...at(0, 0.307, 0.166), 0.025, 0x442615, wood, 0.014, 0.012)
    wire(at(0, 0.297, 0.175), at(0, 0.269, 0.172), 0.0028, 0x442615)
    for (const side of [-1, 1]) {
      orb(...at(side * 0.102, 0.415, 0.021), 0.056, honey, wood, 0.061, 0.037)
      orb(...at(side * 0.102, 0.415, 0.046), 0.038, cream, wood, 0.041, 0.018)
      bead(...at(side * 0.055, 0.345, 0.141), 0.013, 0x1f100a, buttons)
      bead(...at(side * 0.055 - 0.003, 0.349, 0.153), 0.0035, 0xffeddb)
      wire(at(0, 0.269, 0.172), at(side * 0.021, 0.276, 0.172), 0.0028, 0x442615)
    }
  })
  head.position.fromArray(center)
  const { clamp, damp, smoothstep } = T.MathUtils
  let previous = 0,
    turn = 0
  return (t, spell) => {
    const dt = t - previous
    previous = t
    const dx = camera.position.x - head.position.x,
      dz = camera.position.z - head.position.z
    const near = spell * (1 - smoothstep(Math.hypot(dx, dz), 1.6, 4.8))
    const aim = clamp(Math.atan2(dx, Math.max(0.27, dz)), -0.92, 0.92)
    turn = damp(turn, aim, 2.35, dt)
    head.rotation.set(-0.11 * near, turn * near, -0.128 * near, 'YXZ')
  }
}

function teddy() {
  const honey = 0xbb6d37,
    cream = 0xeeb576
  const at = (u, v, w) => point(-0.389 + u, 0.445 + v, 0.179 + w)
  board(-0.389, 0.422, 0.179, 0.38, 0.046, 0.41, teal)
  board(-0.389, 0.652, -0.011, 0.38, 0.437, 0.035, teal)
  contact(...at(0, 0, 0), 0.386, 0.418)
  orb(...at(0, 0.131, 0), 0.108, honey, wood, 0.155, 0.095)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      board(side * 0.159 - 0.389, 0.199, 0.179 + end * 0.178, 0.036, 0.4, 0.036, teal)
    orb(...at(side * 0.112, 0.154, 0.021), 0.055, honey, wood, 0.097, 0.051)
    orb(...at(side * 0.083, 0.051, 0.098), 0.067, honey, wood, 0.064, 0.089)
    orb(...at(side * 0.083, 0.051, 0.169), 0.041, cream, wood, 0.044, 0.019)
  }
  bow(...at(0, 0.214, 0.111), 0.12)
  return teddyHead(at(0, 0.317, 0.033), honey, cream)
}

function teaForTwo() {
  const at = (u, v, w) => point(0.256 + u, 0.438 + v, 0.042 + w)
  const porcelain = new T.MeshStandardMaterial({ roughness: 0.29 })
  const loop = new T.TorusGeometry(1, 0.155, 6, 21)
  const cup = turned([
    [0, 0],
    [0.018, 0],
    [0.031, 0.021],
    [0.034, 0.046],
    [0.031, 0.046],
    [0.027, 0.021],
    [0.017, 0.007],
    [0, 0.007],
  ])
  board(0.256, 0.412, 0.042, 0.739, 0.048, 0.506, pine)
  const cloth = new T.PlaneGeometry(0.733, 0.499)
  put(cloth, cotton, birch, at(0, -0.001, 0), [1, 1, 1], [-PI / 2, 0, 0])
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      board(0.256 + 0.298 * side, 0.196, 0.042 + end * 0.203, 0.053, 0.392, 0.053, pine)
    const u = side * 0.209
    contact(...at(u, 0, 0.088), 0.151)
    orb(...at(u, 0.005, 0.088), 0.057, birch, porcelain, 0.006, 0.057)
    put(cup, porcelain, birch, at(u, 0.011, 0.088), [1, 1, 1])
    put(loop, porcelain, birch, at(u + side * 0.036, 0.041, 0.088), [0.013, 0.015, 0.013])
    rod(at(u, 0.039, 0.088), at(u, 0.043, 0.088), 0.029, 0x6d3515, porcelain)
  }
  contact(...at(0, 0, -0.04), 0.246)
  orb(...at(0, 0.081, -0.04), 0.1, birch, porcelain, 0.089, 0.1)
  orb(...at(0, 0.155, -0.04), 0.065, teal, porcelain, 0.024, 0.065)
  bead(...at(0, 0.184, -0.04), 0.016, brass, gold)
  put(loop, porcelain, teal, at(0.095, 0.082, -0.04), [0.049, 0.064, 0.046])
  rod(at(-0.074, 0.063, -0.04), at(-0.156, 0.161, -0.04), 0.023, birch, porcelain)
  orb(...at(-0.156, 0.161, -0.04), 0.023, teal, porcelain, 0.008, 0.022)
}

function shelf() {
  board(0, 0.778, -0.816, 1.31, 0.029, 0.19, birch)
  for (const side of [-1, 1]) {
    board(side * 0.541, 0.701, -0.795, 0.037, 0.125, 0.167, birch)
    board(side * 0.541, 0.753, -0.85, 0.038, 0.046, 0.127, birch)
  }
  const books = [0x3c5553, 0xc54124, 0x984522, 0xab7437, 0x536c44, 0xd19954, 0x884c36]
  books.forEach((tint, i) => {
    const u = -0.556 + 0.041 * i
    const h = 0.183 + 0.031 * cos(i * 2.2)
    board(u, 0.793 + h / 2, -0.823, 0.039, h, 0.145, tint)
    for (const v of [0.021, h - 0.024]) board(u, 0.793 + v, -0.749, 0.038, 0.007, 0.005, brass)
  })
  // Little painted pull-along train.
  for (let i = 0; i < 3; i++) {
    const u = 0.489 - 0.217 * i
    const paint = [teal, 0xa22d27, 0xe39e36][i]
    board(u, 0.857, -0.818, 0.188, 0.076, 0.1, paint)
    for (const side of [-1, 1]) {
      rod(point(u + side * 0.054, 0.823, -0.861), point(u + side * 0.054, 0.823, -0.758), 0.031, pine, wood)
      bead(...point(u + side * 0.054, 0.823, -0.755), 0.008, brass, gold)
    }
    if (i === 2) {
      board(u + 0.038, 0.933, -0.818, 0.081, 0.082, 0.097, teal)
      board(u + 0.038, 0.974, -0.818, 0.106, 0.017, 0.118, birch)
      rod(point(u - 0.039, 0.891, -0.818), point(u - 0.039, 0.947, -0.818), 0.017, iron)
    }
  }
  wire(point(0, 1.944, -0.72), point(0, 1.396, -0.72), 0.002, iron)
  star(...point(0, 1.244, -0.72), 0.143)
  warm(...point(0, 0.964, -0.202), 1.83, 1.76)
  warm(...point(-0.371, 0.939, 0.583), 1.011, 1.45)
  for (const side of [-1, 1]) warm(...point(side * 0.795, 0.864, 0.016), 1.18, 1.03)
}
shelf()
curtains()
export const watchTeddy = teddy()
teaForTwo()
