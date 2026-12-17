import { plank } from './interiorTimber.js'
import { waft } from './interiorTable.js'
import * as T from 'three'
import { box, rod, orb, put, canvasMap, PI, sin, cos, wood, gold, glow, plain, range } from './world.js'
import { variation, contact, turned, rosemaling } from './interiorCraft.js'
import { warm } from './illumination.js'
import { cushion } from './interiorTextiles.js'

const brass = 0xc78e4a,
  cream = 0xf8e6c8,
  scarlet = 0xac1725,
  enamel = 0x123a30,
  iron = 0x262527,
  walnut = 0x603325
const ceramic = new T.MeshStandardMaterial({ roughness: 0.24 })
const steel = new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.54 })
const copper = new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.51 })
const fineBand = new T.TorusGeometry(1, 0.024, 6, 36)
function band(x, y, z, r, c, mat = gold) {
  put(fineBand, mat, c, [x, y, z], [r, r, r], [PI / 2, 0, 0])
}
const jarBody = turned(
  [
    [0, 0],
    [0.065, 0],
    [0.074, 0.018],
    [0.08, 0.063],
    [0.08, 0.85],
    [0.076, 0.9],
    [0.067, 0.929],
    [0.068, 1],
    [0, 1],
  ],
  26,
)
const jarLid = turned(
  [
    [0, 0],
    [0.078, 0],
    [0.08, 0.003],
    [0.077, 0.009],
    [0.058, 0.018],
    [0.027, 0.024],
    [0.014, 0.024],
    [0.009, 0.035],
    [0.019, 0.039],
    [0.018, 0.047],
    [0, 0.054],
  ],
  24,
)

const names = [
  'Mel',
  'Ris',
  'Kakao',
  'Bygg',
  'Havre',
  'Kaffe',
  'Sukker',
  'Te',
  'Salt',
  'Nellik',
  'Kanel',
  'Pepper',
  'Karve',
  'Anis',
  'Ingefær',
  'Muskat',
  'Vanilje',
  'Kardemomme',
]
const labels = canvasMap(1024, (ctx) => {
  names.forEach((name, i) => {
    const x = (i % 4) * 256 + 128,
      y = Math.floor(i / 4) * 192 + 96
    ctx.fillStyle = '#f8efd8'
    ctx.fillRect(x - 128, y - 96, 256, 192)
    ctx.strokeStyle = '#945220'
    for (const inset of [7, 13]) {
      ctx.lineWidth = inset === 7 ? 4 : 2
      ctx.strokeRect(x - 128 + inset, y - 96 + inset, 256 - 2 * inset, 192 - 2 * inset)
    }
    rosemaling(ctx, x, y - 43, 39, 0)
    ctx.fillStyle = '#381707'
    ctx.font = 'italic bold 52px Georgia,serif'
    ctx.textAlign = 'center'
    ctx.fillText(name, x, y + 33, 207)
    ctx.fillStyle = '#942818'
    ctx.fillRect(x - 41, y + 57, 82, 3)
  })
})
labels.colorSpace = T.SRGBColorSpace
labels.anisotropy = 8
const decal = new T.MeshStandardMaterial({ map: labels, roughness: 0.49 })
const labelMesh = new T.CylinderGeometry(0.0804, 0.0804, 1, 22, 1, true, -0.763, 1.526)
// One cylindrical strip, with a per-instance offset into the pantry labels.
decal.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <uv_vertex>',
      `
    #include <uv_vertex>
    vMapUv=instanceColor.rg + vec2(.247,.185)*uv;
  `,
    )
    .replace(
      '#include <color_vertex>',
      `
    #include <color_vertex>
    vColor.rgb=vec3(1.);
  `,
    )
}
function pantry() {
  let index = 0
  for (const y of [1.84, 2.28]) {
    plank(-0.3, y, -3.08, 2.2, 0.06, 0.36, walnut, 0.006)
    plank(-0.3, y, -2.91, 2.21, 0.033, 0.038, 0xa5683d, 0.011, 'rail')
    for (const x of [-1.22, 0.616]) {
      box(x, y - 0.086, -3.215, 0.04, 0.165, 0.056, walnut, wood)
      rod([x, y - 0.164, -3.219], [x, y - 0.038, -2.962], 0.014, brass, gold)
    }
    for (let i = 0; i < 9; i++) {
      const x = -1.23 + i * 0.23
      const height = range(0.19, 0.3)
      const base = y + 0.03
      const color = [cream, enamel, scarlet][index % 3]
      const angle = variation(-0.144, 0.144)
      const z = variation(-3.083, -3.013)
      contact(x, base, z, 0.235)
      put(jarBody, ceramic, color, [x, base, z], [1, height, 1])
      put(jarLid, gold, brass, [x, base + height, z], [1, 1, 1])
      band(x, base + 0.023, z, 0.0805, brass)
      band(x, base + height * 0.817, z, 0.0805, brass)
      const offset = new T.Color().setRGB(
        (index % 4) * 0.25 + 0.001,
        1 - (Math.floor(index / 4) + 1) * 0.1875 + 0.001,
        1,
      )
      put(labelMesh, decal, offset, [x, base + height * 0.448, z], [1, 0.082, 1], [0, angle, 0])
      index++
    }
  }
}

// Turning the escutcheon and porcelain pull leaves a rolled rim around
// the enamel and room under the neck for a finger to curl behind it.
const backPlate = turned(
  [
    [0, 0],
    [0.037, 0],
    [0.038, 0.003],
    [0.036, 0.006],
    [0.034, 0.006],
    [0.032, 0.0045],
    [0.026, 0.006],
    [0.021, 0.008],
    [0.014, 0.01],
    [0.011, 0.017],
    [0.012, 0.024],
    [0.016, 0.027],
    [0, 0.027],
  ],
  40,
)
const porcelainPull = turned(
  [
    [0, 0],
    [0.012, 0],
    [0.017, 0.004],
    [0.024, 0.006],
    [0.029, 0.013],
    [0.03, 0.019],
    [0.028, 0.025],
    [0.022, 0.03],
    [0.016, 0.032],
    [0.007, 0.033],
    [0, 0.033],
  ],
  38,
)
function cabinetHandle(x, y) {
  put(backPlate, gold, brass, [x, y, -2.492], [1, 1, 1], [PI / 2, 0, 0])
  put(porcelainPull, ceramic, cream, [x, y, -2.466], [1, 1, 1], [PI / 2, 0, 0])
  put(fineBand, gold, brass, [x, y, -2.435], [0.019, 0.019, 0.019])
  orb(x, y, -2.433, 0.005, brass, gold, 0.005, 0.002)
  for (const offset of [-0.028, 0.028]) {
    orb(x, y + offset, -2.486, 0.004, 0x966030, gold, 0.004, 0.002)
    box(x, y + offset, -2.484, 0.005, 0.001, 0.001, iron, plain, [0, 0, offset * 20])
  }
}
function cabinetry() {
  const pine = 0x1c4737
  box(-1.74, 0.426, -2.927, 5.114, 0.13, 0.563, 0x0d271c, wood)
  for (let i = 0; i < 6; i++) {
    const x = -3.98 + 0.64 * i
    box(x, 0.832, -2.899, 0.629, 0.733, 0.688, pine, wood)
    const side = i % 2 === 0 ? 1 : -1
    plank(x, 0.837, -2.54, 0.565, 0.626, 0.039, 0x47765b, 0.008, 'paint')
    plank(x, 0.837, -2.518, 0.477, 0.531, 0.018, 0x254c3e, 0.008, 'paint')
    plank(x, 0.837, -2.503, 0.437, 0.483, 0.023, 0x3a6851, 0.01, side === 1 ? 'rightKnob' : 'leftKnob')
    for (const s of [-1, 1]) {
      box(x + s * 0.255, 0.837, -2.515, 0.01, 0.58, 0.012, 0x899162, wood)
      box(x, 0.837 + s * 0.286, -2.515, 0.519, 0.009, 0.012, 0x899162, wood)
      const pin = x - side * 0.294,
        level = 0.837 + s * 0.232
      box(pin + side * 0.019, level, -2.538, 0.031, 0.053, 0.013, 0xb67a34, gold)
      for (const slot of [-1, 1]) {
        orb(pin + side * 0.025, level + slot * 0.016, -2.53, 0.003, 0x573520, gold)
        orb(pin, level + slot * 0.035, -2.536, 0.009, brass, gold)
      }
      rod([pin, level - 0.031, -2.536], [pin, level + 0.031, -2.536], 0.01, brass, gold)
      rod([pin, level - 0.009, -2.536], [pin, level + 0.009, -2.536], 0.011, 0x9c5828, gold)
    }
    cabinetHandle(x + side * 0.186, 1.017)
  }
  // Long staves form the counter. Keep the sink cutout and give the
  // unbroken front edge a separate, well-polished lipping.
  const cuts = [0xb2754c, 0xb17749, 0xa96739, 0xbf8257, 0xb37243]
  const course = (a, b, z, depth, i) => {
    plank((a + b) / 2, 1.23, z, b - a, 0.084, depth - 0.0004, cuts[i % cuts.length], 0.0017, 'rail')
  }
  for (let i = 0; i < 2; i++) {
    const offset = 0.211 + 0.092 * (i + 0.5)
    course(-4.32, 0.84, -2.89 - offset, 0.092, i)
    course(-4.32, 0.84, -2.89 + offset, 0.092, i + 2)
  }
  for (let i = 0; i < 5; i++) {
    const z = -2.89 + (i - 2) * 0.0844
    course(-4.32, -2.821, z, 0.0844, i + 1)
    course(-2.179, 0.84, z, 0.0844, i + 3)
  }
  plank(-1.74, 1.222, -2.491, 5.173, 0.076, 0.029, 0x944f2d, 0.009, 'rail')
  plank(-1.74, 1.201, -2.477, 5.173, 0.009, 0.009, 0xc68a4c, 0.004)
}

function sink() {
  // The nested surfaces of the bowl taper towards the waste.
  for (const s of [-1, 1]) {
    box(-2.5 + s * 0.323, 1.277, -2.89, 0.036, 0.015, 0.461, 0xc4c1b7, steel)
    box(-2.5, 1.277, -2.89 + s * 0.214, 0.632, 0.015, 0.034, 0xc4c1b7, steel)
    box(-2.5 + s * 0.297, 1.231, -2.89, 0.017, 0.107, 0.407, 0x9f9e9c, steel, [0, 0, -s * 0.188])
    box(-2.5, 1.231, -2.89 + s * 0.195, 0.629, 0.107, 0.018, 0x999894, steel, [s * 0.16, 0, 0])
  }
  box(-2.5, 1.196, -2.89, 0.58, 0.012, 0.371, 0x716e69, steel)
  rod([-2.46, 1.203, -2.916], [-2.46, 1.211, -2.916], 0.048, 0xa49f94, steel)
  for (let i = 0; i < 9; i++) {
    const a = (PI * 2 * i) / 9
    orb(-2.46 + 0.026 * sin(a), 1.211, -2.916 + 0.026 * cos(a), 0.006, 0x1f1a11, plain, 0.001)
  }
  box(-2.5, 1.278, -3.088, 0.371, 0.016, 0.084, 0xb1a498, steel)
  const tap = new T.TorusGeometry(0.111, 0.014, 10, 28, PI)
  put(tap, gold, brass, [-2.5, 1.521, -2.984], [1, 1, 1], [0, PI / 2, 0])
  rod([-2.5, 1.294, -3.095], [-2.5, 1.529, -3.095], 0.018, brass, gold)
  rod([-2.5, 1.273, -3.095], [-2.5, 1.324, -3.095], 0.041, brass, gold)
  rod([-2.5, 1.496, -2.873], [-2.5, 1.523, -2.873], 0.023, brass, gold)
  for (const s of [-1, 1]) {
    const x = -2.5 + s * 0.121
    rod([x, 1.273, -3.095], [x, 1.373, -3.095], 0.016, brass, gold)
    rod([x - 0.047, 1.364, -3.095], [x + 0.047, 1.364, -3.095], 0.011, brass, gold)
    rod([x, 1.364, -3.14], [x, 1.364, -3.05], 0.011, brass, gold)
    orb(x, 1.377, -3.095, 0.016, s === 1 ? 0x317497 : scarlet, ceramic, 0.009)
  }
}

function stove() {
  const x = 0.198
  box(x, 0.831, -2.885, 1.245, 0.725, 0.68, iron)
  for (const side of [-1, 1]) {
    box(x + side * 0.541, 0.815, -2.532, 0.119, 0.712, 0.096, enamel, ceramic)
    box(x + side * 0.449, 0.758, -2.493, 0.018, 0.503, 0.032, brass, gold)
  }
  cushion(x, 0.744, -2.508, 0.898, 0.508, 0.095, 0x252324, ceramic)
  cushion(x, 0.716, -2.464, 0.756, 0.342, 0.026, 0x49403b, steel)
  cushion(x, 0.716, -2.447, 0.733, 0.316, 0.022, 0x140f0f, ceramic)
  for (const c of [x - 0.336, x + 0.336]) {
    rod([c, 0.951, -2.473], [c, 0.951, -2.392], 0.023, brass, gold)
  }
  rod([x - 0.367, 0.951, -2.392], [x + 0.367, 0.951, -2.392], 0.021, brass, gold)
  for (let i = 0; i < 6; i++) {
    const u = x + (i - 2.5) * 0.149
    rod([u, 1.108, -2.55], [u, 1.108, -2.487], 0.048, brass, gold)
    rod([u, 1.108, -2.487], [u, 1.108, -2.466], 0.038, iron, ceramic)
    box(u, 1.125, -2.463, 0.004, 0.026, 0.008, cream)
  }
  box(0.227, 1.281, -2.87, 0.922, 0.024, 0.553, iron, ceramic)
  for (const u of [-0.003, 0.454])
    for (const z of [-2.99, -2.731]) {
      band(u, 1.296, z, 0.114, 0x8a7e6e, steel)
      for (let k = 1; k <= 6; k++)
        band(
          u,
          1.295,
          z,
          0.016 * k,
          u > 0 && z > -2.8 ? 0xec420c : 0x534d4a,
          u > 0 && z > -2.8 ? glow : steel,
        )
    }

  const kettle = turned(
    [
      [0, 0],
      [0.093, 0],
      [0.123, 0.009],
      [0.138, 0.024],
      [0.149, 0.058],
      [0.144, 0.111],
      [0.131, 0.158],
      [0.111, 0.187],
      [0.067, 0.203],
      [0, 0.204],
    ],
    48,
  )
  put(kettle, ceramic, scarlet, [0.454, 1.305, -2.731], [1, 1, 1])
  const spout = turned(
    [
      [0.061, 0],
      [0.052, 0.037],
      [0.029, 0.117],
      [0.022, 0.154],
      [0.021, 0.162],
      [0.017, 0.162],
      [0.013, 0.137],
      [0.023, 0.079],
      [0.032, 0],
    ],
    24,
  )
  put(spout, ceramic, scarlet, [0.349, 1.383, -2.731], [1, 1, 1], [0, 0, 0.863])
  orb(0.225, 1.485, -2.731, 0.014, iron, plain, 0.013)
  put(jarLid, gold, brass, [0.454, 1.502, -2.731], [1, 1, 1])
  const handle = new T.TorusGeometry(0.111, 0.014, 10, 24, PI)
  put(handle, wood, walnut, [0.454, 1.482, -2.731], [1, 1, 1])
  for (const side of [-1, 1]) orb(0.454 + side * 0.111, 1.479, -2.731, 0.021, brass, gold)
  waft(0.225, 1.485, -2.731, 0.15, 0.318)
  band(0.454, 1.311, -2.731, 0.119, brass)
  band(0.454, 1.337, -2.731, 0.142, brass)
}

function prep() {
  const bowl = turned(
    [
      [0, 0],
      [0.087, 0],
      [0.096, 0.012],
      [0.089, 0.022],
      [0.127, 0.034],
      [0.165, 0.055],
      [0.183, 0.089],
      [0.191, 0.131],
      [0.183, 0.132],
      [0.166, 0.083],
      [0.117, 0.043],
      [0, 0.036],
    ],
    42,
  )
  const x = -3.911,
    z = -2.789
  contact(x, 1.272, z, 0.465)
  put(bowl, ceramic, cream, [x, 1.273, z], [1, 1, 1])
  band(x, 1.404, z, 0.188, scarlet, ceramic)
  band(x, 1.371, z, 0.184, scarlet, ceramic)
  for (let i = 0; i < 13; i++) {
    const a = PI * i * 0.764
    const r = i < 7 ? 0.116 : i < 12 ? 0.083 : 0
    const u = x + r * cos(a),
      v = z + r * sin(a)
    const y = i < 7 ? 1.392 : i < 12 ? 1.479 : 1.544
    const color = i % 3 === 1 ? 0xab2821 : 0xe47f1b
    orb(u, y, v, 0.052, color, plain, 0.048)
    rod([u, y + 0.043, v], [u + 0.005, y + 0.062, v], 0.0034, walnut, wood)
    rod([u, y + 0.055, v], [u + 0.042 * cos(a), y + 0.061, v + 0.042 * sin(a)], 0.012, enamel, plain, true)
  }
  const boardX = -3.389
  cushion(boardX, 1.292, -2.788, 0.513, 0.041, 0.36, 0xc1884a, wood)
  for (let i = 0; i < 3; i++) {
    const u = boardX + (i - 1) * 0.123
    orb(u, 1.377, -2.802, 0.084, 0xb6652f, plain, 0.066, 0.134)
    for (let j = -2; j <= 2; j++) {
      box(u, 1.442 - 0.0045 * j * j, -2.802 + j * 0.041, 0.071, 0.004, 0.007, 0xe7b56e, plain, [0, 0.47, 0])
    }
  }
  for (let i = 0; i < 28; i++) {
    orb(
      boardX + variation(-0.211, 0.211),
      1.315,
      variation(-2.739, -2.683),
      variation(0.001, 0.005),
      0xd3a65a,
    )
  }
  // A little rack of copper pans just above the worktop, clear of the window.
  rod([-4.194, 2.286, -3.105], [-3.258, 2.286, -3.105], 0.012, brass, gold)
  for (const u of [-4.142, -3.429]) rod([u, 2.286, -3.105], [u, 2.286, -3.259], 0.016, brass, gold)
  const pan = turned([
    [0, 0],
    [0.124, 0],
    [0.134, 0.009],
    [0.141, 0.056],
    [0.147, 0.068],
    [0.141, 0.071],
    [0.131, 0.022],
    [0, 0.013],
  ])
  for (let i = 0; i < 2; i++) {
    const u = -4.024 + 0.347 * i
    const h = 1.901 + i * 0.051
    put(pan, copper, 0xb96532, [u, h, -3.129], [1, 1, 1], [-PI / 2, 0, 0])
    rod([u, h + 0.114, -3.151], [u, 2.249, -3.151], 0.018, iron, steel)
    for (const y of [h + 0.126, h + 0.165]) orb(u, y, -3.132, 0.008, brass, gold)
    const hook = new T.TorusGeometry(0.029, 0.006, 6, 16)
    put(hook, gold, brass, [u, 2.272, -3.05], [1, 1, 1], [0, PI / 2, 0])
  }
}

export function kitchen() {
  cabinetry()
  sink()
  stove()
  pantry()
  prep()
  warm(-3.748, 1.769, -2.8, 1.34, 0.655)
}
