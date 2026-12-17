import { pelt } from './deerCoat.js'
import * as T from 'three'
import { V, PI, cos, sin } from './world.js'
import { group, oval, cord, fur, color, smooth, lofted } from './animalCoat.js'

const winter = color(0x97735a)
const fawn = color(0xb38964)
const umber = color(0x563625)
const smoke = color(0x302327)
const milk = color(0xf4dcbc)
const flax = color(0xd4aa73)
const brown = new T.MeshStandardMaterial({ color: 0x593a2e, roughness: 0.85 })
const ebony = new T.MeshStandardMaterial({ color: 0x211419, roughness: 0.52 })
const nostrilShade = new T.MeshBasicMaterial({ color: 0x0c090a })
const gleam = new T.MeshBasicMaterial({ color: 0xc3dbe6 })
const reflection = new T.MeshBasicMaterial({ color: 0x647e9d })
const lateral = V(0, 0, 1)
const tau = PI * 2
const { lerp } = T.MathUtils

// Raised fluting and pearling are heaviest on the beam. The ends of the
// tines polish to pale, smooth bone where the stag rubs them against bark.
function taper(parent, path, beam = false) {
  const root = path[0][1]
  const centre = lofted(
    path.map(([x, y, z, r]) => [x, y, z, r, r]),
    lateral,
  )
  function flute(u, v) {
    const a = v * tau + 0.057 * sin(u * 13 + root)
    return 0.41 * cos(9 * a) + 0.31 * sin(17 * a + u * 9) + 0.28 * sin(5 * a - root)
  }
  fur(
    parent,
    (u, v) => {
      const ridge = flute(u, v)
      const offset = (beam ? 0.0032 : 0.0018) * (1 - smooth(u, 0.32, 0.91)) * ridge
      const p = centre(u, v)
      const radial = p
        .clone()
        .sub(centre(u, v + 0.5))
        .normalize()
      return p.addScaledVector(radial, offset)
    },
    (p, u, v) => {
      const polish = smooth(u + 0.027 * sin(tau * 4 * v), beam ? 0.76 : 0.53, 0.97)
      const pearling = sin(u * 311 + v * 31) * cos(tau * 24 * v + sin(43 * u))
      const grain = 1.08 + 0.35 * flute(u, v) + 0.27 * pearling
      return umber
        .clone()
        .lerp(flax, 0.15 + 0.2 * p.y + 0.07 * u)
        .multiplyScalar(grain)
        .lerp(milk, polish * 0.86)
    },
    0,
    0,
    beam ? 52 : 19,
    beam ? 36 : 20,
  )
}
function antlers(head, side) {
  const antler = group(head, -0.017, 0.104, side * 0.07)
  antler.rotation.z = side * 0.044
  antler.scale.set(1 + side * 0.026, 1 - side * 0.019, side)
  taper(
    antler,
    [
      [0, -0.01, 0, 0.025],
      [-0.006, 0.041, 0.014, 0.039],
      [-0.027, 0.129, 0.055, 0.033],
      [-0.105, 0.228, 0.156, 0.027],
      [-0.227, 0.335, 0.223, 0.024],
      [-0.298, 0.471, 0.28, 0.019],
      [-0.312, 0.593, 0.293, 0.014],
      [-0.37, 0.742, 0.238, 0.0008],
    ],
    true,
  )
  for (const tine of [
    [
      [-0.016, 0.088, 0.038, 0.025],
      [0.067, 0.125, 0.065, 0.017],
      [0.169, 0.178, 0.089, 0.01],
      [0.239, 0.253, 0.078, 0.0006],
    ],
    [
      [-0.085, 0.206, 0.129, 0.023],
      [0.007, 0.264, 0.182, 0.015],
      [0.062, 0.331, 0.195, 0.008],
      [0.091, 0.414, 0.187, 0.0008],
    ],
    [
      [-0.222, 0.33, 0.22, 0.022],
      [-0.151, 0.395, 0.272, 0.016],
      [-0.104, 0.485, 0.289, 0.009],
      [-0.079, 0.57, 0.261, 0.0008],
    ],
    [
      [-0.293, 0.454, 0.273, 0.019],
      [-0.395, 0.525, 0.328, 0.013],
      [-0.47, 0.632, 0.334, 0.0008],
    ],
    [
      [-0.31, 0.541, 0.29, 0.016],
      [-0.254, 0.61, 0.258, 0.012],
      [-0.21, 0.731, 0.217, 0.0007],
    ],
  ])
    taper(antler, tine)
  // Scalloped burr at the transition from fur to bare bone.
  fur(
    antler,
    (u, v) => {
      const a = tau * v
      const crown = sin(PI * u)
      const width = 0.031 + crown * (0.011 + 0.0031 * sin(17 * a + sin(u * 4)) + 0.002 * sin(7 * a))
      return V(-0.006 + width * cos(a), 0.024 + 0.035 * u + 0.0041 * sin(6 * a), 0.016 + width * sin(a))
    },
    (p, u, v) => umber.clone().lerp(flax, (0.26 + 0.13 * sin(17 * tau * v)) * sin(PI * u)),
    0,
    0,
    12,
    72,
  )
}

// A loft with separate dorsal and ventral profiles keeps the cheek deep
// while the nasal bridge tapers. Comb the hair back towards the neck.
const contours = [
  [-0.143, -0.006, -0.009, 0.002],
  [-0.106, 0.093, -0.137, 0.095],
  [-0.032, 0.141, -0.164, 0.123],
  [0.048, 0.137, -0.166, 0.121],
  [0.108, 0.097, -0.161, 0.109],
  [0.17, 0.035, -0.15, 0.083],
  [0.226, 0.006, -0.158, 0.067],
  [0.291, -0.031, -0.17, 0.06],
  [0.34, -0.064, -0.188, 0.066],
  [0.365, -0.088, -0.193, 0.056],
  [0.383, -0.12, -0.186, 0.035],
  [0.394, -0.16, -0.164, 0.002],
]
const profile = new T.CatmullRomCurve3(
  contours.map(([x, top, bottom]) => V(x, top, bottom)),
  false,
  'catmullrom',
)
const cheekbones = contours.map(([x, , , width]) => [x, 0, 0, width, 1])
const tuft = (x, y, z) =>
  0.14 * sin(384 * x + 481 * y + sin(230 * z)) * sin(249 * y - 340 * z) +
  0.095 * sin(1549 * z + 481 * x + 1345 * y) +
  0.053 * sin(198 * x + 448 * z)
const socket = (x, y) => Math.hypot(x - 0.109, 1.22 * (y + 0.013 + 0.34 * (x - 0.109)))

function face(head, stag) {
  pelt(head, cheekbones, (p) => markings(p, stag), {
    rows: 78,
    columns: 78,
    count: 8350,
    tile: [3, 4],
    comb: (dir, p) => dir.set(-1, 0.14 + 0.32 * sin(15 * p.x), p.z * 0.6),
    length: (p) => 0.003 + 0.0105 * smooth(socket(p.x, p.y), 0.022, 0.059) * (1 - smooth(p.x, 0.22, 0.38)),
    sculpt(p, u, v) {
      const { x, y: top, z: bottom } = profile.getPoint(u)
      const a = v * tau
      const y = lerp(bottom, top, 0.5 + 0.5 * cos(a))
      const brow = 1 - smooth(socket(x, y), 0.03, 0.066)
      const cheek = 1 - smooth(Math.hypot(x - 0.049, y + 0.068), 0.011, 0.072)
      p.y = y
      p.z -= sin(a) * (0.014 * cheek + 0.007 * brow + 0.002 * cos(a * 4))
    },
  })
}
function markings(p, stag) {
  const { x, y } = p
  const z = Math.abs(p.z)
  const grain = tuft(x, y, z)
  const lift = y + 0.5 * x
  const chin = 1 - smooth(y + 0.22 * x, -0.112, -0.078)
  const ridge = 1 - smooth(z + 0.012 * grain, 0.019, 0.074)
  const saddle = smooth(x, 0.036, 0.172)
  const brow = smooth(y, -0.017, 0.078)
  const eye = socket(x, y) + 0.011 * grain
  const mask = 1 - smooth(eye, 0.019, 0.064)
  const patch = 1 - smooth(Math.hypot(x - 0.118, 1.19 * (y + 0.029)) + 0.017 * grain, 0.031, 0.077)
  const muzzle = smooth(x, 0.247, 0.341)
  const blaze = (1 - smooth(Math.abs(lift - 0.029) + 0.014 * grain, 0.022, 0.084)) * muzzle
  const cheek = 1 - smooth(Math.hypot(x - 0.032, 1.5 * (y + 0.081)) + 0.023 * grain, 0.014, 0.095)
  const tint = (stag ? winter : fawn).clone()
  tint
    .lerp(umber, smooth(-x, -0.051, 0.087) * (stag ? 0.81 : 0.36))
    .lerp(smoke, brow * (stag ? 0.7 : 0.39))
    .lerp(umber, saddle * (0.25 + 0.69 * ridge))
    .lerp(milk, Math.max(chin * 0.84, cheek * 0.28, patch * 0.48, blaze * 0.76))
    .lerp(umber, 0.85 * mask)
    .lerp(umber, smooth(x, 0.295, 0.365) * (1 - smooth(y, -0.183, -0.151)))
    .lerp(
      milk,
      0.58 *
        smooth(eye, 0.026, 0.042) *
        (1 - smooth(eye, 0.051, 0.064)) *
        (0.35 + 0.65 * smooth(x, 0.059, 0.153)),
    )
  return tint.multiplyScalar(1.09 + 0.82 * grain)
}

function earShell(head, side, stag) {
  const ear = group(head, -0.071, 0.066, side * 0.082)
  ear.rotation.x = side * 0.98

  pelt(
    ear,
    [
      [0, 0, 0, 1, 1],
      [0, 0.229, 0, 1, 1],
    ],
    (p, u, v) => {
      const grain = tuft(p.x, p.y, p.z)
      const front = -sin(tau * v) + 0.25 * grain
      const light = smooth(front, -0.21, 0.44)
      const inset = smooth(front, 0.67, 0.99)
      const tip = smooth(u, 0.74, 0.97)
      const fringe = 0.082 * sin(10 * u + 3 * v) + 0.081 * cos(14 * v + u * 3)
      return (stag ? winter : fawn)
        .clone()
        .lerp(umber, 0.43)
        .lerp(milk, light)
        .lerp(umber, (0.83 + fringe) * inset)
        .lerp(smoke, 0.92 * tip)
        .multiplyScalar(1.08 + grain)
    },
    {
      up: V(1, 0, 0),
      rows: 37,
      columns: 44,
      count: 800,
      tile: [1.6, 2],
      comb: (dir) => dir.set(0.7, 1, -0.2),
      length: (p) => 0.009 + 0.015 * smooth(p.x, -0.031, 0.003) * (1 - smooth(p.y, 0.118, 0.221)),
      sculpt(p, u, v) {
        const a = -tau * v
        const w = Math.max(0.0001, sin(PI * u)) ** 0.78
        const z = 0.068 * w * cos(a)
        const x = w * (-0.042 + 0.052 * cos(a) ** 2 + 0.014 * sin(a) + 0.007 * cos(3 * a)) - 0.026 * u * u
        p.set(x, 0.229 * u, z)
      },
    },
  )
  return ear
}

// The eye is one bowed almond fitted between two lids. A horizontal pupil,
// a warm iris and a thin cool sky reflection remain visible at dusk.
function eyeSocket(head, side) {
  const eye = group(head, 0.109, -0.013, side * 0.1135)
  eye.rotation.set(0, side * 0.39, -0.27, 'YXZ')
  eye.scale.z = side
  const form = (u, v) => {
    const t = u * 2 - 1
    const edge = Math.max(0, 1 - t * t) ** 0.78
    return V(t * 0.031, edge * (0.018 - 0.032 * v), 0.002 + 0.01 * (1 - t * t) + 0.005 * sin(PI * v) * edge)
  }
  fur(
    eye,
    form,
    (p) => {
      const { x, y } = p
      const iris = Math.hypot(x * 1.68, y * 2.08)
      const ring = smooth(iris, 0.009, 0.027) * (1 - smooth(iris, 0.036, 0.042))
      const stripe = 0.81 + 0.14 * sin(62 * Math.atan2(x, y)) + 0.13 * sin(iris * 2948)
      const pupil = 1 - smooth(Math.hypot(x, y * 2.5), 0.015, 0.018)
      const reflected = smooth(y, 0.003, 0.006) * (1 - smooth(y, 0.011, 0.013))
      return color(0x211412)
        .lerp(color(0x744025), stripe * ring * (1 - smooth(y, -0.003, 0.011)) * 0.94)
        .lerp(color(0x080505), pupil)
        .lerp(color(0x374057), reflected * 0.47)
    },
    0,
    0,
    44,
    22,
  )
  for (const lid of [0, 1]) {
    const points = Array.from({ length: 18 }, (_, i) => form(i / 17, lid).toArray())
    cord(eye, ebony, lid ? 0.002 : 0.003, points)
    if (!lid) {
      for (let $_ = 0; $_ < 10; $_++) {
        const u = 0.14 + $_ * 0.052
        const root = form(u, 0)
        const tip = root.clone().add(V(-0.004, 0.003 + 0.001 * sin($_), 0.007 + 0.002 * cos($_)))
        cord(eye, ebony, 0.00029, [
          root.toArray(),
          root
            .clone()
            .lerp(tip, 0.5)
            .add(V(0, -0.001, 0))
            .toArray(),
          tip.toArray(),
        ])
      }
    }
  }
  // Preorbital gland on the inner corner, ending in a dark tear line.
  cord(eye, brown, 0.004, [
    [0.028, 0, 0.001],
    [0.039, -0.003, -0.002],
    [0.055, -0.011, -0.009],
  ])
  cord(eye, ebony, 0.0016, [
    [0.027, 0.001, 0.003],
    [0.039, -0.002, 0],
    [0.052, -0.009, -0.005],
  ])
  oval(eye, gleam, 0.007, 0.007, 0.0165, 0.0031, 0.0016, 0.0012)
  oval(eye, reflection, 0.011, 0.004, 0.016, 0.001, 0.001, 0.0009)
  return eye
}

// A soft, pebbled nose pad with recessed nostrils and a split upper lip.
function nosePad(head) {
  function nostril(u, v) {
    const across = Math.abs(tau * (v - 0.5))
    const slope = u - 0.444 + 0.076 * (across - 0.94)
    return Math.hypot((across - 0.94) / 0.368, slope / 0.084)
  }
  fur(
    head,
    (u, v) => {
      const angle = tau * (v - 0.5)
      const aperture = nostril(u, v)
      const inset = 1 - smooth(aperture, 0.47, 1.04)
      const edge = 1 - smooth(Math.abs(aperture - 1), 0.061, 0.32)
      const cleft = 0.002 * (1 - smooth(Math.abs(angle), 0.014, 0.13)) * smooth(u, 0.48, 0.91)
      const radius = sin(PI * u) * (1 - 0.31 * inset + 0.055 * edge)
      const x = 0.358 + 0.049 * radius * cos(angle) - cleft
      const y = -0.141 + 0.047 * cos(PI * u) + 0.019 * (1 - cos(angle)) * 0.42
      const z = 0.065 * radius * sin(angle) * (1 + 0.14 * cos(PI * u))
      return V(x, y, z)
    },
    (p, u, v) => {
      const r = nostril(u, v)
      const cleft = 1 - smooth(Math.abs(v - 0.5), 0.004, 0.021)
      const grain = tuft(p.x * 2, p.y * 3, p.z * 2)
      return color(0x45393a)
        .lerp(color(0x655453), 0.82 * (1 - smooth(Math.abs(r - 1.1), 0.01, 0.32)))
        .lerp(color(0x050405), Math.max(1 - smooth(r, 0.66, 0.91), cleft * smooth(u, 0.38, 0.68)))
        .multiplyScalar(0.92 + grain)
    },
    0,
    0,
    44,
    96,
  )
  for (const side of [-1, 1]) {
    oval(head, nostrilShade, 0.379, -0.129, 0.043 * side, 0.011, 0.0085, 0.011)
    oval(head, reflection, 0.395, -0.116, 0.031 * side, 0.0012, 0.0008, 0.0025)
    for (let $_ = 0; $_ < 5; $_++) {
      const x = 0.305 + $_ * 0.0086
      const y = -0.125 - ($_ % 2) * 0.011
      const z = 0.061 * side
      const tip = y + 0.006 * cos(7 * $_)
      cord(head, brown, 0.00024, [
        [x, y, z],
        [x + 0.005, y + 0.002, z * 1.3],
        [x + 0.015, tip, z * (1.69 - 0.04 * $_)],
      ])
    }
  }
}

function mandible(head) {
  const jaw = group(head, 0.241, -0.162, 0)
  const lower = [
    [-0.082, 0.025, 0, 0.004, 0.004],
    [-0.032, 0.014, 0, 0.047, 0.021],
    [0.064, -0.0155, 0, 0.049, 0.028],
    [0.11, -0.026, 0, 0.045, 0.029],
    [0.14, -0.026, 0, 0.029, 0.021],
    [0.15, -0.03, 0, 0.002, 0.002],
  ]
  pelt(
    jaw,
    lower,
    (p, u, v) =>
      milk
        .clone()
        .lerp(umber, 0.66 * smooth(cos(tau * v), -0.25, 0.29))
        .lerp(smoke, smooth(cos(tau * v), 0.13, 0.42) * smooth(u, 0.27, 0.52))
        .lerp(umber, 0.63 * (1 - smooth(u, 0.13, 0.51)))
        .multiplyScalar(1.12 + tuft(p.x, p.y, p.z)),
    {
      rows: 34,
      columns: 54,
      count: 500,
      tile: [1, 2],
      comb: (dir) => dir.set(-1, -0.7, 0),
      length: () => 0.0056,
    },
  )
  return jaw
}

export function skull(neck, stag) {
  const head = group(neck, 0.411, 0.61, 0)
  face(head, stag)
  nosePad(head)
  const jaw = mandible(head)
  const ears = [],
    eyes = []
  for (const side of [-1, 1]) {
    eyes.push(eyeSocket(head, side))
    ears.push(earShell(head, side, stag))
    if (stag) antlers(head, side)
  }
  return { head, ears, eyes, jaw }
}
