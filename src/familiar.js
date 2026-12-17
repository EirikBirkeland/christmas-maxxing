import * as T from 'three'
import { V, PI, sin, cos } from './world.js'
import { group, oval, cord, fur, color, smooth, lofted, combine } from './animalCoat.js'

const skin = new T.MeshStandardMaterial({ color: 0x563945, roughness: 0.66 })
const hide = new T.MeshStandardMaterial({ color: 0x20151c, roughness: 0.59 })
const black = new T.MeshStandardMaterial({ color: 0x100d14, roughness: 0.22 })
const throat = new T.MeshStandardMaterial({ color: 0x0e080d, roughness: 1 })
const hair = new T.MeshStandardMaterial({ color: 0xa5897a })
const eye = new T.MeshBasicMaterial({ color: new T.Color(2.8, 0.135, 0.008) })
const spark = new T.MeshBasicMaterial({ color: new T.Color(4, 2.2, 0.55) })
const soot = color(0x302934),
  silver = color(0xa59b92)
const across = V(1, 0, 0)
const pelt = (p, u, v) => soot.clone().lerp(silver, 0.11 + 0.08 * sin(u * 47 + 4 * cos(v * 16)))

// Swept, tapered cross sections for the curled horns, nails and curved incisors.
function keratin(parent, path, ivory = false) {
  const base = color(ivory ? 0x765132 : 0x241921)
  const tip = color(ivory ? 0xffeabb : 0x977354)
  const profile = lofted(
    path.map(([x, y, z, r]) => [x, y, z, r, r]),
    across,
  )
  fur(
    parent,
    profile,
    (p, u, v) =>
      base
        .clone()
        .lerp(tip, Math.sqrt(u))
        .multiplyScalar(0.86 + 0.09 * cos(v * 38) + (ivory ? 0 : 0.18 * sin(u * 100))),
    0,
    0,
    ivory ? 12 : 32,
    12,
  )
}

function ear(parent, side) {
  const rim = group(parent, side * 0.06, 0.045, -0.016)
  // Dish-shaped pinna with a folded outer lip and branching cartilage.
  const shell = (u, v) => {
    const a = v * PI * 2
    const r = u * (1 + 0.03 * cos(3 * a) + 0.009 * sin(18 * a))
    return V(r * cos(a) * 0.056, 0.034 + r * sin(a) * 0.06, -0.015 + 0.025 * r * r)
  }
  fur(
    rim,
    shell,
    (p, u, v) => color(0x321e28).lerp(color(0xa95d51), 0.66 * u + 0.07 * sin(38 * v + 7 * u)),
    690,
    0.0031,
    21,
    54,
  )
  const lip = Array.from({ length: 22 }, (_, index) => shell(1, index / 21).toArray())
  cord(rim, hide, 0.0041, lip)
  for (const offset of [-1, 1]) {
    cord(rim, skin, 0.002, [
      [0, -0.02, 0],
      [0.012 * offset, 0.005, -0.004],
      [0.035 * offset, 0.031, 0],
      [0.024 * offset, 0.069, 0.002],
    ])
  }
  return rim
}

function brow(head, side) {
  const socket = group(head, side * 0.052, 0.014, 0.063)
  socket.rotation.set(-0.08, side * 0.41, side * 0.17, 'YXZ')
  oval(socket, hide, 0, 0, 0, 0.029, 0.021, 0.013)
  oval(socket, black, 0, 0, 0.008, 0.024, 0.018, 0.016)
  oval(socket, eye, -side * 0.003, 0, 0.022, 0.0092, 0.0097, 0.003)
  oval(socket, black, -side * 0.003, 0, 0.024, 0.0036, 0.008, 0.0019)
  oval(socket, spark, -0.004, 0.004, 0.026, 0.0016, 0.0016, 0.001)
  cord(socket, skin, 0.0017, [
    [-0.022, 0, 0.012],
    [0, -0.016, 0.012],
    [0.022, 0, 0.012],
  ])
  fur(
    head,
    lofted([
      [side * 0.009, 0.031, 0.081, 0.003, 0.005],
      [side * 0.037, 0.042, 0.078, 0.01, 0.013],
      [side * 0.078, 0.046, 0.041, 0.016, 0.012],
      [side * 0.109, 0.038, 0.012, 0.001, 0.002],
    ]),
    pelt,
    820,
    0.009,
    20,
    20,
  )
  return socket
}

function bite(parent) {
  const jaw = group(parent, 0, -0.035, 0.06)
  const mouth = group(parent, 0, -0.027, 0.058)
  oval(mouth, throat, 0, -0.022, 0.044, 0.037, 0.024, 0.051)
  fur(
    jaw,
    lofted([
      [0, -0.002, -0.033, 0.02, 0.01],
      [0, -0.006, 0.008, 0.048, 0.031],
      [0, -0.014, 0.069, 0.03, 0.014],
      [0, -0.012, 0.107, 0.021, 0.009],
      [0, -0.009, 0.116, 0.001, 0.001],
    ]),
    pelt,
    1600,
    0.006,
    32,
    32,
  )
  oval(jaw, skin, 0, 0, 0.052, 0.031, 0.006, 0.057)
  for (const side of [-1, 1]) {
    keratin(
      parent,
      [
        [side * 0.007, 0.003, 0.175, 0.008],
        [side * 0.007, -0.014, 0.181, 0.007],
        [side * 0.007, -0.041, 0.173, 0.004],
      ],
      true,
    )
    keratin(
      jaw,
      [
        [side * 0.01, -0.008, 0.103, 0.006],
        [side * 0.01, 0.009, 0.111, 0.005],
        [side * 0.01, 0.028, 0.11, 0.002],
      ],
      true,
    )
    for (let $_ = 0; $_ < 6; $_++) {
      const x = side * (0.036 - 0.0026 * $_)
      const z = 0.088 + 0.013 * $_
      const size = $_ === 4 ? 0.029 : 0.012 + 0.006 * sin($_ * 4)
      keratin(
        parent,
        [
          [x, -0.016, z, 0.006],
          [x, -0.026, z + 0.002, 0.005],
          [x * 0.94, -0.026 - size, z - 0.003, 0.0003],
        ],
        true,
      )
      keratin(
        jaw,
        [
          [x, -0.009, z - 0.056, 0.006],
          [x, 0.001, z - 0.056, 0.004],
          [x * 0.93, size * 0.79, z - 0.054, 0.0003],
        ],
        true,
      )
    }
  }
  return { jaw, mouth }
}

function foreleg(body, side) {
  const limb = group(body, side * 0.088, 0.199, 0.021)
  fur(
    limb,
    lofted(
      [
        [0, 0.04, -0.06, 0.003, 0.001],
        [side * 0.025, 0, -0.015, 0.053, 0.054],
        [side * 0.045, -0.059, 0.025, 0.04, 0.044],
        [side * 0.041, -0.107, 0.113, 0.024, 0.021],
        [side * 0.035, -0.119, 0.151, 0.025, 0.013],
        [side * 0.033, -0.12, 0.168, 0.002, 0.002],
      ],
      across,
    ),
    pelt,
    1750,
    0.01,
    29,
    25,
  )
  for (let digit = -2; digit <= 2; digit++) {
    const x = side * (0.036 + digit * 0.011)
    const z = 0.207 - 0.007 * digit * digit
    cord(limb, skin, 0.0058, [
      [side * 0.036, -0.114, 0.135],
      [x, -0.121, 0.159],
      [x, -0.115, z - 0.015],
      [x, -0.127, z],
    ])
    keratin(
      limb,
      [
        [x, -0.127, z - 0.008, 0.005],
        [x, -0.13, z + 0.007, 0.004],
        [x, -0.142, z + 0.019, 0.0003],
      ],
      true,
    )
  }
  return limb
}

export function familiar({ cat, head }) {
  const skull = group(head)
  const limbs = group(cat)
  const tail = group(limbs, -0.046, 0.126, -0.148)
  fur(
    tail,
    lofted([
      [0, 0, 0, 0.019, 0.022],
      [-0.146, -0.031, 0.037, 0.016, 0.017],
      [-0.203, -0.053, 0.207, 0.014, 0.012],
      [-0.1, -0.057, 0.329, 0.01, 0.011],
      [0.052, -0.064, 0.402, 0.008, 0.009],
      [0.129, -0.078, 0.38, 0.005, 0.006],
      [0.157, -0.084, 0.42, 0.0006, 0.0008],
    ]),
    (p, u) => color(0x965d52).multiplyScalar(0.68 + 0.25 * cos(369 * u)),
    0,
    0,
    276,
    14,
  )
  fur(
    limbs,
    lofted([
      [0, 0.186, -0.14, 0.05, 0.012],
      [0, 0.21, -0.011, 0.127, 0.109],
      [0, 0.257, 0.083, 0.084, 0.093],
      [0, 0.289, 0.132, 0.058, 0.046],
    ]),
    pelt,
    4300,
    0.019,
    39,
    32,
  )
  // The muzzle grows from between the tabby'side existing cheeks.
  fur(
    skull,
    lofted([
      [0, 0.011, -0.044, 0.003, 0.003],
      [0, 0.013, 0.012, 0.09, 0.074],
      [0, 0.005, 0.058, 0.074, 0.053],
      [0, 0.002, 0.103, 0.047, 0.036],
      [0, -0.002, 0.152, 0.035, 0.025],
      [0, 0.001, 0.176, 0.023, 0.014],
      [0, 0.004, 0.185, 0.001, 0.002],
    ]),
    (p, u, v) =>
      pelt(p, u, v).lerp(
        silver,
        0.27 * smooth(u, 0.62, 0.95) + 0.29 * smooth(0.009 - Math.abs(p.x), 0, 0.009),
      ),
    7100,
    0.0078,
    56,
    44,
  )
  oval(skull, black, 0, 0.005, 0.182, 0.021, 0.014, 0.012)
  const { jaw, mouth } = bite(skull)
  const sides = [-1, 1].map((side) => {
    const pinna = ear(skull, side)
    const socket = brow(skull, side)
    const arm = foreleg(limbs, side)
    const horn = group(skull, 0.042 * side, 0.062, -0.012)
    keratin(horn, [
      [0, -0.017, 0, 0.022],
      [side * 0.011, 0.013, 0, 0.024],
      [side * 0.028, 0.064, -0.018, 0.017],
      [side * 0.015, 0.108, -0.039, 0.009],
      [-side * 0.005, 0.137, 0.002, 0.0006],
    ])
    oval(skull, throat, side * 0.009, 0.006, 0.192, 0.0051, 0.0036, 0.0026)
    for (let $_ = 0; $_ < 11; $_++) {
      const y = 0.011 - 0.0027 * $_
      const z = 0.144 + 0.009 * sin(4 * $_)
      cord(skull, hair, 0.00039, [
        [side * 0.021, y, z],
        [side * 0.054, y + 0.004, z + 0.009],
        [side * 0.113, y + 0.009 - 0.003 * $_, z - 0.007 * $_],
        [side * (0.151 + 0.027 * sin(17 * $_)), y + 0.032 - 0.011 * $_, z - 0.01 * $_],
      ])
    }
    return { side, pinna, socket, arm, horn }
  })
  combine(skull)
  combine(limbs)
  return (t, change, reach, gape) => {
    limbs.visible = skull.visible = change > 0.15
    if (!skull.visible) return
    const grow = smooth(change, 0.16, 0.58)
    const snout = smooth(change, 0.28, 0.89)
    skull.scale.set(grow, grow, grow * (0.74 + 0.26 * snout))
    limbs.scale.setScalar(smooth(change, 0.18, 0.73))
    tail.rotation.y = 0.118 * sin(4.4 * t) + 0.034 * sin(14 * t)
    jaw.rotation.x = gape * 0.85
    mouth.scale.y = 0.69 + gape * 1.58
    for (const { side, pinna, socket, arm, horn } of sides) {
      pinna.rotation.set(0.15 + 0.12 * sin(8 * t + side), 0.37 * side, -side * (0.72 + 0.17 * sin(6 * t + side)))
      socket.scale.y = 0.015 + 0.985 * smooth(change, 0.36, 0.57)
      horn.scale.setScalar(smooth(change, 0.63, 1))
      arm.rotation.x = -reach * (1.46 + side * 0.19 * sin(10 * t))
      arm.rotation.y = side * reach * 0.13
    }
  }
}
