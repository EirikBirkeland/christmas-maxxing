import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, orb, rod, put, wood, plain, glow, PI, sin, cos, cellar } from './world.js'

const iron = 0x414748,
  brass = 0xc59954,
  copper = 0xa86640,
  ivory = 0xf2efdf,
  enamel = 0xe8e8e4
const metal = new T.MeshStandardMaterial({ roughness: 0.34, metalness: 0.5 })
const porcelain = new T.MeshStandardMaterial({ roughness: 0.26 })
const polished = new T.MeshStandardMaterial({ roughness: 0.16, metalness: 0.4 })
const eased = new RoundedBoxGeometry(1, 1, 1, 2, 0.061)
const hoop = new T.TorusGeometry(1, 0.082, 8, 48)
const washerGlass = new T.SphereGeometry(1, 32, 20)
const can = new T.CylinderGeometry(1, 1, 1, 40)
function enamelBox(x, y, z, w, h, d, tint) {
  put(eased, porcelain, tint, [x, y, z], [w, h, d])
}
function rim(x, y, z, r, tint, rot = [0, 0, 0], mat = metal) {
  put(hoop, mat, tint, [x, y, z], [r, r, r], rot)
}

export function laundry() {
  // Recessed porthole, stainless drum and the slightly convex smoke glass.
  const y = cellar + 0.478
  enamelBox(1.26, cellar + 0.508, 1.86, 0.74, 0.954, 0.72, enamel)
  box(1.26, cellar + 0.048, 1.86, 0.7, 0.09, 0.695, iron)
  for (const [z, r, c] of [
    [1.498, 0.282, ivory],
    [1.485, 0.245, 0xa8aaa8],
    [1.477, 0.22, iron],
    [1.456, 0.195, 0x74787a],
  ]) {
    put(can, metal, c, [1.26, y, z], [r, 0.023, r], [PI / 2, 0, 0])
  }
  rim(1.26, y, 1.456, 0.25, 0xcbd0d2)
  rim(1.26, y, 1.451, 0.195, 0x666b72)
  put(washerGlass, polished, 0x233439, [1.26, y, 1.456], [0.184, 0.184, 0.048])
  enamelBox(1.518, y, 1.446, 0.037, 0.108, 0.039, ivory)
  box(1.26, cellar + 0.81, 1.489, 0.68, 0.004, 0.023, iron)
  enamelBox(1.048, cellar + 0.887, 1.49, 0.238, 0.114, 0.042, 0xe2e2dc)
  box(1.048, cellar + 0.89, 1.468, 0.132, 0.026, 0.003, 0x737577)
  put(can, porcelain, ivory, [1.52, cellar + 0.889, 1.458], [0.054, 0.075, 0.054], [PI / 2, 0, 0])
  for (let i = 0; i < 13; i++) {
    const a = (i - 6) * 0.352
    box(1.52 + 0.07 * sin(a), cellar + 0.889 + 0.07 * cos(a), 1.492, 0.004, 0.012, 0.019, iron, plain, [
      0,
      0,
      -a,
    ])
  }
  box(1.521, cellar + 0.93, 1.42, 0.004, 0.018, 0.006, iron)
  box(1.309, cellar + 0.901, 1.49, 0.159, 0.049, 0.025, iron)
  for (let i = 0; i < 4; i++) {
    box(1.251 + i * 0.038, cellar + 0.854, 1.487, 0.023, 0.018, 0.035, 0x989997, metal)
    box(
      1.251 + i * 0.038,
      cellar + 0.902,
      1.476,
      0.015,
      0.006,
      0.005,
      i ? 0x465555 : 0x40832a,
      i ? plain : glow,
    )
  }
  // Painted metal lid, folded towels and soap.
  enamelBox(1.26, cellar + 0.99, 1.86, 0.759, 0.033, 0.738, enamel)
  const towel = [0x49888a, 0xe3be94, 0x577379]
  for (let i = 0; i < 3; i++) {
    const y = cellar + 1.039 + i * 0.06
    const x = 1.13 + 0.013 * i
    put(eased, wood, towel[i], [x, y, 1.875], [0.39, 0.062, 0.41])
    for (const offset of [0.13, 0.146]) box(x - offset, y, 1.875, 0.008, 0.063, 0.409, ivory)
  }
  enamelBox(1.455, cellar + 1.11, 1.98, 0.151, 0.225, 0.117, 0x397388)
  rod([1.43, cellar + 1.22, 1.98], [1.43, cellar + 1.25, 1.98], 0.035, 0xc53725)
  box(1.455, cellar + 1.117, 1.919, 0.127, 0.13, 0.009, ivory)
  orb(1.455, cellar + 1.13, 1.91, 0.042, 0x478bb5, plain, 0.046, 0.007)
  // Floor drain and removable strainer.
  const drainX = 1.69,
    drainZ = 0.55
  put(can, metal, 0x969590, [drainX, cellar + 0.001, drainZ], [0.106, 0.003, 0.106])
  rim(drainX, cellar + 0.003, drainZ, 0.098, iron, [PI / 2, 0, 0])
  for (let i = -4; i <= 4; i++) {
    const w = Math.sqrt(0.085 ** 2 - (i * 0.017) ** 2) * 2
    box(drainX, cellar + 0.002, drainZ + i * 0.017, w, 0.003, 0.007, 0x202527)
  }
}

export function plumbing() {
  // Enamel hot-water cylinder with rolled rims, cut-off valves and feet.
  const x = 2.51,
    z = -2.7
  put(can, metal, 0x52514f, [x, cellar + 0.05, z], [0.343, 0.103, 0.343])
  put(can, porcelain, 0xe8e3d7, [x, -1.443, z], [0.404, 1.59, 0.404])
  orb(x, -0.663, z, 0.404, 0xd8d8cb, porcelain, 0.064, 0.404)
  for (const y of [-0.688, -2.18]) {
    put(can, metal, 0x81827e, [x, y, z], [0.407, 0.038, 0.407])
    rim(x, y + 0.019, z, 0.391, 0xb6b2ac, [PI / 2, 0, 0])
  }
  for (let i = 0; i < 4; i++) {
    const t = PI / 4 + (i * PI) / 2
    box(x + 0.25 * sin(t), cellar + 0.049, z + 0.25 * cos(t), 0.083, 0.112, 0.08, iron)
  }
  enamelBox(x, -1.79, -2.301, 0.17, 0.24, 0.045, 0xc6c7bf)
  put(can, metal, iron, [x, -1.76, -2.264], [0.047, 0.035, 0.047], [PI / 2, 0, 0])
  rim(x, -1.76, -2.245, 0.046, ivory)
  box(x, -1.755, -2.243, 0.004, 0.036, 0.003, ivory)
  box(x, -1.863, -2.276, 0.021, 0.01, 0.01, 0xeb531c, glow)
  for (const side of [-1, 1]) {
    const pipeX = x + side * 0.206
    rod([pipeX, -0.637, z], [pipeX, -0.39, z], 0.017, copper, metal)
    rod([pipeX, -0.39, z], [pipeX, -0.39, -3.25], 0.017, copper, metal)
    orb(pipeX, -0.39, z, 0.026, brass, metal)
    rod([pipeX, -0.54, z], [pipeX, -0.46, z], 0.034, brass, metal)
    rod([pipeX, -0.5, z], [pipeX, -0.5, z + 0.09], 0.011, brass, metal)
    const tint = side < 0 ? 0xa7281b : 0x366580
    rim(pipeX, -0.5, z + 0.09, 0.061, tint)
    for (let i = 0; i < 4; i++) {
      const t = (i * PI) / 2
      rod(
        [pipeX, -0.5, z + 0.09],
        [pipeX + 0.061 * cos(t), -0.5 + 0.061 * sin(t), z + 0.09],
        0.008,
        tint,
        metal,
      )
    }
  }
  for (const z of [-1.6, -1.42]) {
    orb(3.48, -0.32, z, 0.053, iron, metal)
    for (const x of [-3.15, -1.35, 0.45, 2.25, 3.15]) {
      rod([x - 0.018, -0.32, z], [x + 0.018, -0.32, z], 0.054, 0x797672, metal)
      rod([x, -0.31, z], [x, -0.19, z], 0.011, 0x72726b, metal)
    }
    for (const y of [-0.44, -1.12, -2.21]) {
      rod([3.48, y, z], [3.48, y + 0.046, z], 0.058, 0xb9ad91, metal)
    }
  }
  // Cable clips on the wall below the main downstairs switch panel.
  box(0.68, -1.12, -3.208, 0.55, 0.79, 0.092, 0xabaea6, metal)
  enamelBox(0.68, -1.12, -3.146, 0.493, 0.718, 0.045, 0xc4c3b9)
  for (let i = 0; i < 5; i++) {
    box(0.68, -0.893 + i * 0.022, -3.12, 0.28, 0.008, 0.013, iron)
    rod([0.51 + i * 0.079, -0.76, -3.202], [0.51 + i * 0.079, -0.16, -3.202], 0.011, 0xb1aea3, metal)
  }
  box(0.853, -1.18, -3.114, 0.032, 0.093, 0.024, iron)
  for (const y of [-0.29, -0.612]) box(0.676, y, -3.194, 0.38, 0.024, 0.024, 0x777a78, metal)
}

// House spider on the plaster behind the cistern. Local coordinates in mm,
// with the tips of all eight legs resting on the wall.
function houseSpider(z) {
  const point = (u, v, lift) => [
    -4.405 + lift / 1000,
    cellar + 0.758 + (v * cos(0.47) + u * sin(0.47)) / 1000,
    z + (u * cos(0.47) - v * sin(0.47)) / 1000,
  ]
  const shell = 0x352319
  const joint = 0x201512
  const body = (v, lift, width, length, tint) =>
    put(washerGlass, plain, tint, point(0, v, lift), [width, length, width], [-0.47, 0, 0])

  body(-4.3, 4.2, 0.0037, 0.0056, 0x392920)
  body(2.9, 3.6, 0.0029, 0.0034, shell)
  for (const side of [-1, 1]) {
    for (const [u, v] of [
      [2.1, -2],
      [2.5, -4.4],
      [2, -6.7],
    ])
      rod(point(0, v + 0.8, 7.7), point(side * u, v - 0.5, 6.5), 0.00042, 0x956945)
    orb(...point(side * 1.45, 6.55, 3.6), 0.00098, joint, plain, 0.00152, 0.00093)
    // Uneven stance, with the longest pair reaching up and forward.
    for (const [base, kneeU, kneeV, footU, footV] of [
      [4.4, 8, 15, 11, 26],
      [3.2, 12, 9, 22, 15],
      [2, 11, -1, 20, -6],
      [0.7, 9, -9, 16, -22],
    ]) {
      const knee = point(kneeU * side, kneeV, 9)
      const ankle = point(footU * side, footV + side * 1.6, 1.4)
      rod(point(1.6 * side, base, 3.7), knee, 0.0008, shell)
      orb(...knee, 0.00088, joint)
      rod(knee, ankle, 0.00056, joint)
      rod(ankle, point((footU + 2) * side, footV * 1.18 + side * 1.6, 0.12), 0.00043, shell)
    }
  }
}

export function washroom() {
  const z = -1.61
  houseSpider(z - 0.176)
  for (const side of [-1, 1]) box(-4.316, cellar + 0.621, z + side * 0.175, 0.211, 0.081, 0.04, iron, metal)
  enamelBox(-4.123, cellar + 0.665, z, 0.235, 0.41, 0.478, enamel)
  enamelBox(-4.123, cellar + 0.88, z, 0.256, 0.044, 0.49, ivory)
  rod([-4.123, cellar + 0.893, z], [-4.123, cellar + 0.91, z], 0.038, 0xacaea9, metal)
  put(can, porcelain, enamel, [-3.86, cellar + 0.135, z], [0.171, 0.26, 0.145])
  orb(-3.75, cellar + 0.29, z, 0.349, enamel, porcelain, 0.171, 0.223)
  put(can, porcelain, enamel, [-3.75, cellar + 0.375, z], [0.345, 0.066, 0.218])
  put(washerGlass, porcelain, 0xddd9c9, [-3.732, cellar + 0.422, z], [0.324, 0.027, 0.209])
  rod([-4.16, cellar + 0.49, z], [-4.16, cellar + 0.23, z], 0.071, ivory, porcelain)
  rod([-4.16, cellar + 0.245, z], [-3.881, cellar + 0.245, z], 0.069, ivory, porcelain)
  for (const x of [-3.39, -3.17]) rod([x, -1.62, -1.08], [x, -1.62, -1.175], 0.009, 0xc2bcb1, metal)
  rod([-3.39, -1.62, -1.175], [-3.17, -1.62, -1.175], 0.01, 0xbabdbd, metal)
  put(can, plain, ivory, [-3.28, -1.62, -1.175], [0.074, 0.128, 0.074], [0, 0, PI / 2])
  box(-3.28, -1.681, -1.247, 0.128, 0.116, 0.004, ivory)
}

// Kept inside the shelf footprint, so the full aisle remains navigable.
export function stores() {
  for (let i = 0; i < 9; i++) {
    const z = 0.14 + i * 0.33
    const y = -1.896
    const h = 0.266 + (i % 3) * 0.048
    const tint = i % 2 ? 0xaa7444 : 0xc09561
    box(-3.972, y + h / 2, z, 0.569, h, 0.292, tint)
    box(-3.972, y + h - 0.031, z, 0.588, 0.063, 0.299, 0xbc8953)
    box(-3.686, y + h * 0.455, z, 0.006, 0.075, 0.134, 0xe1d8ba)
    for (let j = 0; j < 3; j++)
      box(-3.682, y + h * 0.455 + 0.018 * (j - 1), z, 0.003, 0.006, 0.04 + 0.026 * ((i + j) % 4), 0x625746)
  }
  for (let i = 0; i < 15; i++) {
    const z = 0.072 + i * 0.18
    const y = -1.287
    const preserve = [0x7a201f, 0x606031, 0x9e4119][Math.floor(i / 5)]
    const h = 0.194 + (i % 3) * 0.02
    rod([-3.831, y, z], [-3.831, y + h, z], 0.078, preserve, polished)
    rod([-3.831, y + 0.05, z], [-3.831, y + 0.13, z], 0.079, 0xe2d19e)
    rod([-3.831, y + h, z], [-3.831, y + h + 0.026, z], 0.074, brass, metal)
    orb(-3.752, y + 0.09, z, 0.004, preserve, plain, 0.026, 0.026)
  }
  for (const z of [0.31, 1.02, 2.41]) {
    const y = -0.677
    box(-4.011, y + 0.011, z, 0.498, 0.022, 0.603, 0x7d5736, wood)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const level = y + 0.068 + 0.09 * i
        box(-4.011 + side * 0.242, level, z, 0.023, 0.072, 0.606, 0xac7745, wood)
        box(-4.011, level, z + side * 0.292, 0.46, 0.072, 0.019, 0xbe8752, wood)
      }
      for (const k of [-1, 1])
        box(-4.011 + side * 0.213, y + 0.155, z + k * 0.264, 0.04, 0.31, 0.041, 0x7e5029, wood)
    }
  }
  // Tongue-and-groove partition, with a slim casing around the opening.
  for (let i = 0; i < 26; i++) {
    const z = -0.484 + i * 0.145
    box(0.622, -1.212, z, 0.123, 2.21, 0.141, i % 4 === 1 ? 0xb57947 : 0xc68b59, wood)
  }
  for (const x of [-2.553, -1.502]) {
    box(x, -1.334, -0.579, 0.067, 1.98, 0.184, 0x945a33, wood)
  }
  box(-2.026, -0.36, -0.58, 1.162, 0.081, 0.188, 0x965933, wood)
  for (const z of [-2.686, -1.509]) box(-2.612, -1.334, z, 0.169, 1.973, 0.081, ivory, wood)
  box(-2.612, -0.36, -2.096, 0.169, 0.091, 1.265, ivory, wood)
}
