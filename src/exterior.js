import * as T from 'three'
import {
  box,
  rod,
  beam,
  orb,
  wood,
  snow,
  frost,
  put,
  block,
  PI,
  sin,
  cos,
  ground,
  floor,
  cellar,
  backSteps,
} from './world.js'
import { snowCap } from './frostwork.js'
import { masonry } from './masonry.js'

const porcelain = 0xfff3d6
const slate = 0x384646
const zinc = new T.MeshStandardMaterial({ metalness: 0.48, roughness: 0.37 })
const brass = 0xba8446
const cedar = 0x8f532e
const cream = 0xeadcbf

// Diamond voids are formed by two adjacent half-cuts in the white boards,
// matching the close view of the terrace from the 2012 summer photos.
const outline = new T.Shape(
  [
    [-0.058, 0],
    [0.058, 0],
    [0.058, 0.367],
    [0.023, 0.425],
    [0.058, 0.483],
    [0.058, 0.85],
    [-0.058, 0.85],
    [-0.058, 0.483],
    [-0.023, 0.425],
    [-0.058, 0.367],
  ].map(([x, y]) => new T.Vector2(x, y)),
)
const picket = new T.ExtrudeGeometry(outline, {
  depth: 0.027,
  bevelSize: 0.0025,
  bevelThickness: 0.0025,
  bevelSegments: 1,
})
picket.translate(0, 0, -0.0135)
const uv = picket.attributes.uv
for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * 4 + 0.5)
export function terrace() {
  // Bearers under the floorboards, with dark recesses between tread edges.
  box(-3.22, 0.204, 4.647, 3.67, 0.124, 2.403, 0x472b21, wood)
  for (const x of [-4.94, -3.23, -1.5]) {
    box(x, 0.148, 4.671, 0.132, 0.226, 2.397, cedar, wood)
    for (const z of [3.61, 5.7]) box(x, 0.052, z, 0.22, 0.19, 0.23, 0x867d6d, masonry)
  }
  for (let i = 0; i < 18; i++) {
    const z = 3.45 + i * 0.137
    box(-3.22, 0.3, z, 3.71, 0.12, 0.132, i % 3 === 1 ? 0xa86234 : 0x9d562b, wood)
    for (const x of [-4.94, -3.23, -1.5]) {
      for (const d of [-0.034, 0.034]) rod([x, 0.359, z + d], [x, 0.361, z + d], 0.0048, slate, zinc)
    }
  }
  for (const [x, z, len, a] of [
    [-3.23, 5.87, 3.75, 0],
    [-5.08, 4.61, 2.55, PI / 2],
  ]) {
    const point = (u, y, d = 0) => [x + cos(a) * u + sin(a) * d, y, z - sin(a) * u + cos(a) * d]
    const count = Math.round((len - 0.09) / 0.126)
    const spacing = (len - 0.09) / count
    const inside = a === 0 ? -1 : 1
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5 - count / 2) * spacing
      put(picket, wood, porcelain, point(u, 0.415), [spacing / 0.126, 1, 1], [0, a, 0])
      for (const y of [0.504, 1.161]) {
        rod(point(u, y, -inside * 0.016), point(u, y, -inside * 0.018), 0.005, 0xb3ab99, zinc)
      }
    }
    for (const y of [0.504, 1.161])
      box(...point(0, y, 0.038 * inside), len, 0.085, 0.046, cream, wood, [0, a, 0])
    box(x, 0.38, z, len + 0.045, 0.062, 0.068, porcelain, wood, [0, a, 0])
    box(x, 0.269, z, len + 0.084, 0.161, 0.077, 0xe3d4b6, wood, [0, a, 0])
    box(x, 1.292, z, len + 0.12, 0.065, 0.115, cream, wood, [0, a, 0])
    box(x, 1.33, z, len + 0.125, 0.035, 0.149, porcelain, wood, [0, a, 0])
    snowCap(x, 1.343, z, len + 0.135, 0.077, 0.082, a)
    for (const u of [-len / 2, 0, len / 2]) {
      if (a !== 0 && u === -len / 2) continue
      box(...point(u, 0.827, 0.041 * inside), 0.099, 0.94, 0.123, porcelain, wood, [0, a, 0])
      for (const y of [0.458, 1.222])
        box(...point(u, y, 0.041 * inside), 0.121, 0.04, 0.137, cream, wood, [0, a, 0])
    }
    block(x, z, len * cos(a) + 0.1, len * sin(a) + 0.1)
  }
  // Open stair along the east edge.
  box(-1.15, 0.071, 4.65, 0.46, 0.142, 2.36, 0x543324, wood)
  for (let i = 0; i < 3; i++) box(-0.999 - i * 0.158, 0.169, 4.65, 0.153, 0.062, 2.36, cedar, wood)
  for (const z of [3.56, 4.66, 5.735]) {
    box(-1.15, 0.076, z, 0.448, 0.147, 0.065, 0x754327, wood)
    for (const x of [-1, -1.154, -1.311]) rod([x, 0.197, z], [x, 0.201, z], 0.005, slate, zinc)
  }
  snowCap(-0.982, 0.198, 4.65, 2.33, 0.021, 0.039, PI / 2)
}

export function foundation() {
  box(0, 0.13, 0, 9.1, 0.42, 6.76, 0xe4dfcd, masonry)
  for (const side of [-1, 1]) {
    const angle = (side * PI) / 2
    box(side * 4.557, 0.344, 0, 0.105, 0.065, 6.788, cream, wood)
    box(side * 4.576, 0.309, 0, 0.068, 0.019, 6.79, slate, zinc)
    box(0, 0.339, side * 3.393, 9.177, 0.074, 0.128, cream, wood)
    box(0, 0.302, side * 3.418, 9.181, 0.017, 0.077, slate, zinc)
    for (const z of [-3.32, 3.32]) {
      box(side * 4.546, 0.128, z, 0.092, 0.379, 0.2, 0xd2c7af, masonry)
      box(side * 4.498, 0.128, z * 1.014, 0.169, 0.384, 0.079, 0xdad1b8, masonry)
    }
    for (const z of [-2.76, -1.19, 0.19, 1.93, 3.07]) {
      for (let i = 0; i < 11; i++) {
        const y = 0.404 + 0.24 * i
        rod([side * 4.602, y, z], [side * 4.607, y, z], 0.0047, 0xbba984)
      }
    }
    for (const x of [-3.88, -0.67, 0.72, 3.77]) {
      for (let i = 0; i < 11; i++) {
        const y = 0.404 + 0.24 * i
        rod([x, y, side * 3.435], [x, y, side * 3.441], 0.0047, 0xbba984)
      }
    }
  }
}

export function eaves(side) {
  // Exposed rafter tails with a small return under the bargeboard.
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.689
    beam([x, 3.362, 3.361 * side], [x, 3.078, 3.71 * side], 0.091, 0.103, cream)
    box(x, 3.079, side * 3.674, 0.109, 0.106, 0.104, porcelain, wood)
  }
  box(0, 3.124, side * 3.715, 9.87, 0.061, 0.176, 0xd9caaa, wood)
  box(0, 3.285, side * 3.736, 9.915, 0.113, 0.177, porcelain, wood)
  // Painted half-round gutter with folded lip, brackets and elbows.
  rod([-4.918, 3.268, side * 3.819], [4.918, 3.268, side * 3.819], 0.07, 0xe6e3d7, zinc)
  rod([-4.934, 3.305, side * 3.883], [4.934, 3.305, side * 3.883], 0.014, 0xeae6d5, zinc)
  snowCap(0, 3.32, side * 3.817, 9.845, 0.087, 0.092)
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.684
    rod([x, 3.268, side * 3.819], [x + 0.033, 3.268, side * 3.819], 0.074, 0x84918b, zinc)
  }
  for (const x of [-4.2, 4.15]) {
    if (side < 0 && x > 0) continue
    const base = ground(x, side * 3.48)
    const elbow = [x, 2.91, side * 3.48]
    const neck = [x, 3.147, side * 3.816]
    rod([x, base + 0.151, side * 3.48], elbow, 0.052, porcelain, zinc)
    rod(elbow, neck, 0.052, porcelain, zinc)
    rod(neck, [x, 3.264, side * 3.816], 0.055, porcelain, zinc)
    orb(...neck, 0.058, cream, zinc)
    orb(...elbow, 0.054, porcelain, zinc)
    const out = [x, base + 0.054, side * 3.661]
    rod([x, base + 0.174, side * 3.48], out, 0.053, porcelain, zinc)
    rod(out, [x, base + 0.05, side * 3.667], 0.043, slate, zinc)
    for (const y of [0.53, 1.63, 2.78, -0.82, -1.87]) {
      if (y < base + 0.2) continue
      rod([x, y, side * 3.48], [x, y + 0.029, side * 3.48], 0.063, 0x52564d, zinc)
      box(x, y, side * 3.422, 0.09, 0.045, 0.08, slate)
    }
  }
}

export function annex() {
  // Boarded underside over the cellar landing, ties and ledger.
  for (let i = 0; i < 14; i++) box(1.9 + i * 0.19, -0.044, -4.517, 0.186, 0.078, 2.311, 0x7d563b, wood)
  for (const z of [-3.567, -4.552, -5.511]) box(3.173, -0.14, z, 2.676, 0.192, 0.141, cedar, wood)
  box(3.148, 0.136, -5.671, 2.808, 0.38, 0.074, 0x8a582f, wood)
  for (const x of [1.791, 4.509]) {
    box(x, 0.135, -4.518, 0.084, 0.375, 2.36, 0x9b6a43, wood)
    box(x, 1.572, -5.672, 0.194, 2.47, 0.188, porcelain, wood)
    // Stop at the outside wall. The high end otherwise crosses the ceiling above the deer.
    box(x, 2.774, -4.638, 0.167, 0.16, 2.603, cream, wood, [-0.11, 0, 0])
  }
  for (let i = 0; i < 8; i++) {
    const x = 1.658 + i * 0.424
    box(x, 2.719, -5.812, 0.089, 0.137, 0.339, cedar, wood, [-0.11, 0, 0])
  }
  box(3.15, 2.756, -5.985, 3.265, 0.161, 0.115, porcelain, wood)
  rod([1.516, 2.777, -6.038], [4.777, 2.777, -6.038], 0.052, cream, zinc)
  snowCap(3.15, 2.837, -6.021, 3.292, 0.059, 0.078)
  box(4.765, 2.828, -4.655, 0.121, 0.17, 2.639, porcelain, wood, [-0.11, 0, 0])
  box(1.534, 2.828, -4.655, 0.121, 0.17, 2.639, porcelain, wood, [-0.11, 0, 0])
  // Recessed thresholds with narrow ribbing and screw heads.
  for (const x of [1.8, 4.5]) {
    const z = x < 3 ? backSteps.z : -4.49
    box(x, 0.364, z, 0.216, 0.026, 1.146, 0x9e8d68, zinc)
    for (let i = -4; i <= 4; i++) box(x + 0.019 * i, 0.379, z, 0.006, 0.005, 1.119, 0xc7b27a, zinc)
  }
  for (const [x, y, w] of [
    [4.741, 0.29, 0.364],
    [5.172, 0.21, 0.458],
  ]) {
    for (let i = 0; i < 3; i++)
      box(x + (w * (i - 1)) / 3, y + 0.004, -4.49, w / 3 - 0.005, 0.024, 1.731, 0x975d35, wood)
    for (const z of [-5.276, -4.491, -3.743]) {
      for (let i = 0; i < 3; i++)
        rod([x + (w * (i - 1)) / 3, y + 0.013, z], [x + (w * (i - 1)) / 3, y + 0.018, z], 0.006, slate, zinc)
    }
    snowCap(x + w / 2 - 0.038, y + 0.015, -4.49, 1.71, 0.024, 0.043, PI / 2)
  }
  // Exposed piers, snow collars and metal saddles.
  for (const x of [1.94, 3.32, 4.34]) {
    const base = ground(x, -5.51)
    if (base >= -0.04) continue
    box(x, (base - 0.04) / 2, -5.51, 0.145, -0.04 - base, 0.145, 0xb8afa2, masonry)
    box(x, base + 0.045, -5.51, 0.247, 0.135, 0.239, 0x958b7e, masonry)
    box(x, -0.214, -5.51, 0.173, 0.19, 0.165, 0x656864, zinc)
    for (const y of [-0.183, -0.274]) rod([x, y, -5.59], [x, y, -5.603], 0.015, brass, zinc)
    if (base < -0.43) beam([x, -0.53, -5.51], [x + 0.396, -0.125, -5.51], 0.107, 0.11, cedar)
  }
}

export function backPorch() {
  const { start, end, z, width, count } = backSteps
  const run = (end - start) / count
  const rise = (floor - cellar) / count

  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * run
    const y = cellar + (i + 1) * rise
    // Red anti-slip tread strips with a little drift of loose snow.
    box(x - 0.057, y + 0.002, z, 0.026, 0.006, width - 0.097, 0x756252)
    box(x - 0.016, y + 0.002, z, 0.018, 0.006, width - 0.097, 0x745d4e)
    box(x - 0.123, y - 0.047, z, 0.027, 0.055, width - 0.024, cream, wood)
    snowCap(x - 0.104, y + 0.001, z, width, 0.025, 0.038, PI / 2)
    for (const side of [-1, 1]) {
      const edge = z + side * (width / 2 - 0.093)
      box(x, y - 0.098, edge, 0.219, 0.047, 0.104, 0x918a79, wood)
      for (const a of [-0.046, 0.075]) rod([x + a, y, edge], [x + a, y + 0.006, edge], 0.008, 0x777e76, zinc)
      const rail = z + (side * width) / 2
      rod([x, y - 0.107, rail], [x, y - 0.107, rail + side * 0.056], 0.024, 0x62665f, zinc)
      rod([x, y - 0.107, rail + side * 0.056], [x, y - 0.107, rail + side * 0.064], 0.013, 0xa19e90, zinc)
    }
  }
  for (const side of [-1, 1]) {
    const rail = z + (side * width) / 2
    const at = (t, offset) => [start + (end - start) * t, cellar + (floor - cellar) * t + offset, rail]
    beam(at(0, 0.98), at(1, 0.98), 0.122, 0.113, cream)
    beam(at(0, 1.044), at(1, 1.044), 0.061, 0.117, frost, snow)
    for (let i = 0; i < 5; i++) {
      const t = i / 4
      const [x, y] = at(t, 0)
      if (i > 0 && i < 4) box(x, y + 0.478, rail, 0.068, 0.962, 0.043, cream, wood)
      for (const offset of [0.35, 0.63, 0.93]) {
        rod([x, y + offset, rail], [x, y + offset, rail + side * 0.054], 0.012, 0x7f796c, zinc)
      }
      if (i === 0 || i === 4) {
        box(x, y + 1.018, rail, 0.141, 0.093, 0.139, porcelain, wood)
        orb(x, y + 1.061, rail, 0.084, frost, snow, 0.046, 0.077)
        box(x, y + 0.067, rail, 0.108, 0.18, 0.094, 0x625d54, zinc)
      }
    }
  }
  box(start - 0.076, cellar - 0.047, z, 0.372, 0.115, width + 0.22, 0x938671, masonry)
  // Clear glass and enamel bulkhead shades on the two existing lamps.
  box(-1.45, -0.481, -3.438, 0.337, 0.202, 0.063, slate, zinc)
  for (const y of [-0.566, -0.397]) box(-1.45, y, -3.53, 0.306, 0.026, 0.193, slate, zinc)
  for (let i = -2; i <= 2; i++) {
    const x = -1.45 + i * 0.056
    rod([x, -0.566, -3.62], [x, -0.397, -3.62], 0.0046, slate, zinc)
  }
  box(1.714, 1.94, -5.01, 0.066, 0.303, 0.164, slate, zinc)
  for (const y of [1.81, 2.05]) box(1.628, y, -5.01, 0.212, 0.035, 0.207, slate, zinc)
  for (const z of [-5.083, -5.038, -4.993, -4.948])
    rod([1.543, 1.81, z], [1.543, 2.05, z], 0.005, slate, zinc)
}
