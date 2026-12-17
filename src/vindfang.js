import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, orb, put, rod, gold, canvasMap, floor, noise, PI, sin, cos } from './world.js'
import { wetSurface } from './melt.js'

let seed = 5739
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const slate = canvasMap(512, (ctx, n) => {
  const pixels = ctx.createImageData(n, n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const index = 4 * (x + n * y)
      const cleave = y * 0.017 + 0.006 * x + 0.67 * noise.noise(x * 0.008, y * 0.011, 8)
      const plane = noise.noise(x * 0.014, cleave, 1)
      const strata = noise.noise(x * 0.022, cleave * 6.7, 0.4)
      const mica = noise.noise(x * 0.14, cleave * 15, 10)
      const fleck = random() < 0.005 ? 47 : 0
      const v =
        199 + plane * 19 + Math.round(plane * 6) * 1.9 + strata * 9 + mica * 17 + fleck + 19 * random()
      pixels.data[index] = v
      pixels.data[index + 1] = v + 3
      pixels.data[index + 2] = v + 6
      pixels.data[index + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
})
slate.colorSpace = T.SRGBColorSpace
slate.anisotropy = 8
const tiles = new T.MeshStandardMaterial({ map: slate, roughness: 0.62, bumpMap: slate, bumpScale: 0.00115 })
wetSurface(tiles, false)
const slab = new RoundedBoxGeometry(1, 1, 1, 2, 0.011)
box(3.15, 0.156, -4.49, 2.73, 0.396, 2.35, 0x665c54)
for (let i = 0; i < 6; i++)
  for (let j = 0; j < 5; j++) {
    const shade = [0x96877d, 0x908982, 0x958a84, 0x96867e, 0x8f8681][Math.floor(random() * 5)]
    put(
      slab,
      tiles,
      shade,
      [3.15 + (i - 2.5) * 0.45, floor - 0.014, -4.49 + (j - 2) * 0.47],
      [0.447, 0.028, 0.466],
      [0, PI * Math.round(random()), 0],
    )
  }

// A ribbed wool runner with a narrow two-colour selvedge and woven diamonds.
const weave = canvasMap(1024, (ctx, n) => {
  const pixels = ctx.createImageData(n, n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n,
        y = (j + 0.5) / n
      const end = Math.min(x, 1 - x) * 1.3,
        side = Math.min(y, 1 - y) * 0.83
      const edge = Math.min(end, side)
      const motif = Math.abs(((y * 0.83 * 10) % 1) - 0.5) + Math.abs(end - 0.081) * 10
      const stripe = end > 0.036 && end < 0.126 && side > 0.026
      const pale =
        (stripe && ((motif < 0.4 && motif > 0.28) || motif < 0.108)) ||
        (edge > 0.012 && edge < 0.017) ||
        (Math.abs(end - 0.14) < 0.004 && side > 0.015)
      const inset =
        edge < 0.011 ||
        Math.abs(end - 0.152) < 0.004 ||
        Math.abs(end - 0.032) < 0.005 ||
        (stripe && motif < 0.46)
      const yarn = cos(2 * PI * (x * 249 + 0.092 * sin(y * 359))) + 0.41 * cos(2 * PI * (y * 160 + x * 35))
      const twist = 0.83 + 0.124 * yarn + 0.2 * random() + 0.058 * sin(i * 0.9)
      const index = (j * n + i) * 4
      pixels.data[index] = (pale ? 224 : inset ? 71 : 160) * twist
      pixels.data[index + 1] = (pale ? 193 : inset ? 20 : 31) * twist
      pixels.data[index + 2] = (pale ? 153 : inset ? 23 : 50) * twist
      pixels.data[index + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
})
weave.colorSpace = T.SRGBColorSpace
weave.anisotropy = 8
const mat = new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 0.004, roughness: 1 })
wetSurface(mat, true)
put(new RoundedBoxGeometry(1.3, 0.022, 0.83, 3, 0.009), mat, 0xffffff, [3.756, 0.37, -4.49], [1, 1, 1])
for (const s of [-1, 1])
  for (let i = 0; i < 132; i++) {
    const z = -4.893 + 0.0061 * i
    const x = 3.756 + s * 0.646
    rod(
      [x, 0.374, z],
      [x + s * (0.012 + 0.012 * random()), 0.364, z + 0.004 * (random() - 0.5)],
      0.00235,
      i % 6 === 0 ? 0x5c1920 : 0x922432,
    )
  }

// Four boots tucked under the low shoe bench. The last is built in rings
// from the welt to the ankle, with a separate sole and shearling collar.
const hide = new T.MeshStandardMaterial({ roughness: 0.49, bumpMap: slate, bumpScale: 0.0008 })
const rubber = new T.MeshStandardMaterial({ roughness: 0.84 })
function last(rings) {
  const points = [],
    uv = [],
    indices = [],
    count = 36
  const rounded = (v) => Math.sign(v) * Math.abs(v) ** 0.79
  rings.forEach(([y, center, radius, width], index) => {
    for (let i = 0; i <= count; i++) {
      const a = (2 * PI * i) / count,
        c = rounded(cos(a)),
        s = rounded(sin(a))
      points.push(center + radius * c, y, width * s * (1 + 0.073 * c))
      uv.push(i / count, index / (rings.length - 1))
      if (i === count || !index) continue
      const k = index * (count + 1) + i,
        prev = k - count - 1
      indices.push(prev, k, k + 1, prev, k + 1, prev + 1)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}
const upper = last([
  [0.026, 0.073, 0.155, 0.065],
  [0.055, 0.073, 0.155, 0.064],
  [0.077, 0.065, 0.147, 0.063],
  [0.091, 0.048, 0.133, 0.062],
  [0.102, 0.022, 0.106, 0.062],
  [0.13, 0.004, 0.084, 0.063],
  [0.144, 0.001, 0.078, 0.062],
  [0.155, 0, 0.074, 0.06],
  [0.163, 0, 0.076, 0.064],
  [0.174, 0, 0.071, 0.061],
  [0.193, -0.002, 0.074, 0.062],
  [0.257, -0.009, 0.073, 0.062],
  [0.265, -0.009, 0.071, 0.06],
  [0.266, -0.009, 0.056, 0.049],
  [0.19, -0.004, 0.05, 0.044],
  [0.187, -0.005, 0, 0],
])
const sole = last([
  [0, 0.075, 0.154, 0.065],
  [0.012, 0.075, 0.16, 0.069],
  [0.031, 0.075, 0.16, 0.069],
  [0.036, 0.075, 0.152, 0.067],
])
for (let shoe = 0; shoe < 4; shoe++) {
  const z = -5.4 + shoe * 0.15,
    x = [2.245, 2.206, 2.264, 2.233][shoe]
  const s = shoe < 2 ? 1 : 0.77
  const ink = shoe < 2 ? 0x783921 : 0x9d2922
  const a = [0.103, -0.015, 0.11, -0.146][shoe]
  const at = (u, y, v) => [
    x + s * (cos(a) * u + sin(a) * v),
    floor + y * s,
    z + s * (cos(a) * v - sin(a) * u),
  ]
  put(upper, hide, ink, at(0, 0, 0), [s, s, s], [0, a, 0])
  put(sole, rubber, 0x211b1c, at(0, 0, 0), [s, s, s], [0, a, 0])
  for (let i = 0; i < 28; i++) {
    const angle = (i * PI) / 14
    orb(
      ...at(-0.009 + 0.068 * cos(angle), 0.251, 0.061 * sin(angle)),
      s * (0.012 + random() * 0.005),
      0xeddcba,
      rubber,
      0.022 * s,
      0.013 * s,
    )
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.105 + 0.029 * i
    const vamp = (k) => 0.073 + 0.039 * Math.exp(-1.36 * k) - 0.002 * k
    for (const side of [-1, 1]) {
      const point = at(vamp(i), y, side * 0.033)
      orb(...point, 0.007 * s, 0xd9ab56, gold)
      if (i < 4) rod(point, at(vamp(i + 1), y + 0.029, -side * 0.033), 0.0035 * s, 0xf7d794)
    }
  }
  for (let i = 0; i < 11; i++) {
    const phi = (i * PI) / 11 - PI / 2
    const welt = (delta) => at(0.073 + 0.157 * cos(phi + delta), 0.042, 0.069 * sin(phi + delta))
    rod(welt(0), welt(0.16), 0.0015 * s, 0xddb479)
  }
}
