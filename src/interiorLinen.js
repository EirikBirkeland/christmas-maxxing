import { plank } from './interiorTimber.js'
import * as T from 'three'
import { put, box, rod, orb, canvasMap, PI, sin, cos, wood, gold } from './world.js'
import { variation, turnedLeg } from './interiorCraft.js'
import { wool, cushion, piping } from './interiorTextiles.js'

// A charted eight-leaf rose with contrasting lice and diamond borders.
// Draw stitches on a regular grid so the motifs stay legible up close.
function selbuKnit(ground, contrast, stripe) {
  const pattern = canvasMap(1024, (ctx, n) => {
    ctx.fillStyle = ground
    ctx.fillRect(0, 0, n, n)
    const chart = [
      '.......#.......',
      '.#....###....#.',
      '..##.#####.##..',
      '..###.###.###..',
      '...##..#..##...',
      '..#..#.#.#..#..',
      '.###..###..###.',
      '###############',
    ]
    for (let row = 0; row < 128; row++) {
      for (let col = 0; col < 128; col++) {
        const u = col % 32,
          v = row % 32
        const x = Math.abs(u - 16),
          y = Math.abs(v - 16)
        const d = x + y
        let color
        if (x <= 7 && y <= 7 && chart[7 - y][7 - x] === '#') color = contrast
        else if (d === 11 || d === 13 || d === 19 || d === 21) color = stripe
        else if ((x === 0 && y === 0) || d > 28 || (x % 4 === 0 && y % 4 === 0 && d >= 12)) color = contrast
        if (color) {
          ctx.fillStyle = color
          ctx.fillRect(8 * col, 8 * row, 8, 8)
        }
        ctx.fillStyle = 'rgba(12,3,0,.19)'
        ctx.fillRect(8 * col, 8 * row, 1, 6)
        ctx.fillRect(8 * col + 3, 8 * row + 2, 2, 5)
        ctx.fillStyle = 'rgba(244,224,173,.12)'
        ctx.fillRect(8 * col + 5, 8 * row, 2, 5)
        ctx.fillRect(8 * col + 1, 8 * row, 2, 5)
      }
    }
  })
  pattern.colorSpace = T.SRGBColorSpace
  pattern.anisotropy = 8
  pattern.wrapS = pattern.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map: pattern,
    bumpMap: pattern,
    bumpScale: 0.00065,
    roughness: 0.95,
    side: T.DoubleSide,
    vertexColors: true,
  })
}
const cranberry = selbuKnit('#941328', '#f6e7c7', '#cc914f')
const fjord = selbuKnit('#1d3444', '#f8ead6', '#62918d')
// Cut the herringbone at the same scale across a broad seat or a narrow arm.
const tweed = wool.clone()
tweed.emissive.setHex(0x080d13)
tweed.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `
    #include <uv_vertex>
    vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 p=span*position;
    vMapUv=vec2(p.x+.65*p.y,p.y+.93*p.z)*2.93;
    vBumpMapUv=vMapUv;
  `,
  )
}
const upholstery = wool.clone()
upholstery.vertexColors = true
upholstery.side = T.DoubleSide
const white = 0xffffff

// Make one parametrised sheet with subtle occlusion in the valleys.
function cloth(cols, rows, surface) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const { uv, position } = g.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const [x, y, z, shade = 1] = surface(uv.getX(i), uv.getY(i))
    position.setXYZ(i, x, y, z)
    colors.push(shade, shade, shade)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

// Fold the pillow's top and underside into the same welt seam. Mattress
// protectors and sofa cushions have small ridges close to the stitching.
const pillow = cloth(48, 78, (u, v) => {
  const face = v >= 0.5 ? 1 : -1
  const x = u * 2 - 1,
    y = 1 - 4 * Math.abs(v - 0.5)
  const clearance = Math.max(0, (1 - x * x) * (1 - y * y))
  const crease = sin(31 * x + 3 * y) * cos(22 * y + x) * Math.exp(-clearance * 6)
  const loft = Math.pow(clearance, 0.48)
  const puff = loft * (1 + 0.24 * crease + 0.024 * sin(11 * x + 5 * y))
  const hem = 0.024 * Math.exp(-clearance * 42)
  return [
    x * (0.43 + 0.07 * y * y),
    y * (0.43 + 0.07 * x * x),
    face * (0.49 * puff + hem),
    0.88 + 0.1 * loft + 0.12 * crease,
  ]
})
// Map each half to the full height of the pattern.
const pillowUV = pillow.attributes.uv
for (let i = 0; i < pillowUV.count; i++) pillowUV.setY(i, 1 - 2 * Math.abs(pillowUV.getY(i) - 0.5))

const tufted = cloth(38, 36, (u, v) => {
  const x = 2 * u - 1,
    y = 2 * v - 1
  const r = Math.hypot(x, y)
  const dimple = Math.exp(-30 * r * r)
  const crease = cos(6 * Math.atan2(x, y) + 1) * Math.exp(-3 * r)
  const volume = Math.max(0, (1 - x ** 4) * (1 - y ** 4))
  const bulge = 0.067 * volume - 0.066 * dimple + 0.016 * crease
  return [0.31 * x, 0.322 * y, bulge, 0.55 + 0.48 * volume - 0.6 * dimple + 0.39 * crease]
})

// The folded throw follows the back rest, sags at the change in
// direction, then falls forward, ending in hand-knotted wool tassels.
function throwPosition(u, v) {
  const t = 1 - v * 1.264
  const fold = sin(24 * u + 3 * t) + 0.41 * sin(39 * u - 4 * t) + 0.62 * sin(11 * u + 3 * t)
  const s = 0.5 + 0.5 * cos(PI * Math.min(1, Math.max(0, (t - 0.36) / 0.17)))
  const y1 = 1.641 - 1.532 * Math.max(0, t)
  const y2 = 1.007 - 0.041 * Math.max(0, t - 0.48)
  const fall = Math.max(0, t - 0.744)
  const y = s * Math.max(0.993, y1) + (1 - s) * y2 - 1.36 * fall + 0.008 * fold
  const z = -1.938 + 0.235 * Math.min(1, t / 0.028) + 1.32 * Math.max(0, Math.min(0.34, t - 0.398))
  if (t < 0) {
    const back = Math.max(0, -t - 0.132)
    const edge = -1.938 + 1.986 * Math.max(-0.132, t)
    return [
      0.545 * u - 0.2725 - 0.06 + 0.015 * sin(u * 4),
      1.641 - 2.057 * back + 0.009 * fold,
      edge + 0.014 * fold,
      0.79 + 0.117 * fold,
    ]
  }
  const x = (u - 0.5) * 0.545 + 0.135 * (t - 0.45) + 0.018 * sin(8 * t + u * 4)
  return [x, y + 0.01 * sin(14 * u), z + 0.021 * fold + 0.038 * fall, 0.79 + 0.117 * fold]
}
const throwBlanket = cloth(62, 94, throwPosition)
const throwUvs = throwBlanket.attributes.uv
for (let i = 0; i < throwUvs.count; i++) throwUvs.setY(i, throwUvs.getY(i) * 3.92)
function wrappedSofa(x) {
  const ink = 0x587f94,
    navy = 0x405f76
  cushion(x, 0.653, -1.74, 2.19, 0.276, 0.74, navy, tweed)
  cushion(x, 1.167, -2.077, 2.264, 0.84, 0.188, navy, tweed)
  for (const offset of [-0.64, 0, 0.64]) {
    const cx = x + offset
    cushion(cx, 0.867, -1.685, 0.638, 0.215, 0.72, ink, tweed)
    cushion(cx, 1.26, -1.958, 0.64, 0.68, 0.238, ink, tweed, [-0.12, 0, 0])
    put(tufted, upholstery, ink, [cx, 1.273, -1.836], [1, 1, 1], [-0.12, 0, 0])
    orb(cx, 1.263, -1.831, 0.025, 0x192a42, wool, 0.025, 0.014)
    for (const y of [0.814, 0.941]) piping(cx, y, -1.685, 0.639, 0.721, 0.096, 0x8a9fa7)
  }
  for (const s of [-1, 1]) {
    const cx = x + s * 1.08
    cushion(cx, 0.92, -1.74, 0.21, 0.68, 0.82, navy, tweed)
    cushion(cx, 1.264, -1.74, 0.255, 0.168, 0.806, ink, tweed)
    piping(cx, 1.295, -1.74, 0.256, 0.807, 0.063, 0x93afb9)
    for (let i = 0; i < 9; i++) orb(cx, 0.703 + 0.063 * i, -1.329, 0.01, 0xb58d59, gold)
    put(
      pillow,
      s === 1 ? cranberry : fjord,
      white,
      [x + s * 0.71, 1.216, -1.633],
      [0.503, 0.519, 0.236],
      [-0.321, -s * 0.21, 0.19 * s],
    )
  }
  put(throwBlanket, cranberry, white, [x - 0.25, 0, 0], [1, 1, 1])
  for (let i = 0; i <= 40; i++) {
    const [u, y, z] = throwPosition(i / 40, 0)
    const tx = x - 0.25 + u
    rod(
      [tx, y, z],
      [tx + variation(-0.007, 0.008), y - variation(0.055, 0.084), z + 0.004],
      0.0037,
      0xf1d8a1,
      wool,
    )
  }
}
export function sofa() {
  wrappedSofa(2.48)
}

// A thick feather quilt, slipped slightly down the bed. The side panels
// drape past the mattress and the centre is puckered at stitched channels.
function coverPoint(u, v) {
  const x = 2 * u - 1
  const ax = Math.abs(x)
  const fall = Math.max(0, ax - 0.744)
  const channels = sin(u * PI * 8) ** 2 * sin(v * PI * 6) ** 2
  const crease = 0.018 * sin(21 * u + 4 * v) + 0.012 * sin(37 * u - 8 * v) + 0.007 * sin(63 * u + 4 * v)
  const tuck = 0.038 * Math.pow(Math.max(0, 1 - ax * ax), 0.35)
  const z = 2.43 - 1.315 * v + 0.034 * sin(11 * u) + 0.012 * sin(27 * u)
  const y = 3.819 + tuck + 0.046 * channels + crease - fall * 1.192 - 0.092 * Math.pow(1 - v, 13)
  return [
    Math.sign(x) * (0.821 * Math.min(ax, 0.744) + 0.043 * (1 - Math.exp(-21 * fall))) +
      fall * 0.054 * cos(v * 39),
    y,
    z,
    0.76 + 0.21 * channels - 0.64 * fall + 3 * crease,
  ]
}
const duvet = cloth(98, 72, coverPoint)
const fold = cloth(98, 28, (u, v) => {
  const [x, y, z, c] = coverPoint(u, 0.832 + 0.185 * v)
  return [x, y + 0.043 + 0.017 * sin(PI * v), z, c]
})
const counterpane = cloth(106, 36, (u, v) => {
  const [x, y, z, c] = coverPoint(u, 0.109 + 0.345 * v + 0.037 * u)
  return [x * 1.017, y + 0.023, z, c]
})

export function eiderdown(x, side) {
  const quilt = side === 1 ? cranberry : fjord
  const accent = side === 1 ? fjord : cranberry
  const duvetColor = side === 1 ? 0x7c2630 : 0x324a5b
  cushion(x, 3.61, 1.48, 1.21, 0.22, 2, 0xffedcf, wool)
  put(duvet, upholstery, duvetColor, [x, 0, 0], [1, 1, 1])
  put(fold, upholstery, 0xffedd2, [x, 0, 0], [1, 1, 1])
  put(counterpane, accent, white, [x, 0, 0], [1, 1, 1])
  put(pillow, upholstery, 0xffefcf, [x, 3.811, 0.807], [1.093, 0.65, 0.24], [-1.496, 0.041 * side, 0])
  put(
    pillow,
    quilt,
    white,
    [x - 0.037 * side, 3.986, 0.828],
    [0.436, 0.389, 0.185],
    [-0.49, 0.12 * side, 0.066 * side],
  )
  for (const s of [-1, 1]) {
    const u = s === 1 ? 1 : 0
    for (let i = 0; i <= 19; i++) {
      const [dx, y, z] = coverPoint(u, 0.109 + (0.345 * i) / 19 + 0.037 * u)
      const tx = x + dx * 1.017
      rod([tx, y + 0.023, z], [tx + 0.012 * s, y - variation(0.042, 0.071), z + 0.004], 0.005, 0xebd4ab, wool)
    }
  }
  // Turned corner posts and scalloped headboard against the ridge.
  for (const s of [-1, 1]) {
    const cx = x + s * 0.574
    turnedLeg(cx, 3.15, 0.483, 0.048, 0.803, 0x593122)
    orb(cx, 3.989, 0.483, 0.055, 0xa66a32, wood)
    orb(cx, 4.043, 0.483, 0.022, 0xc88545, gold)
  }
  plank(x, 3.706, 0.48, 1.146, 0.441, 0.062, 0x8d4d31, 0.012)
  plank(x, 3.927, 0.48, 1.191, 0.057, 0.088, 0x76412a, 0.019, 'rail')
  for (const y of [3.566, 3.873]) {
    box(x, y, 0.444, 1.083, 0.012, 0.009, 0xb58642, wood)
  }
  box(x, 3.718, 0.441, 0.981, 0.212, 0.014, 0x633127, wood)
  plank(x, 3.718, 0.433, 0.954, 0.19, 0.012, 0x945438, 0.005)
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.176
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4
      rod([u, 3.716, 0.423], [u + 0.063 * sin(a), 3.716 + 0.063 * cos(a), 0.423], 0.009, 0xc68c4e, wood, true)
    }
    orb(u, 3.716, 0.422, 0.016, 0xddab5e, gold)
  }
}
