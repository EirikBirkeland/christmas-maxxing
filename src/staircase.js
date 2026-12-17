import * as T from 'three'
import { floor, loft, loftSteps, canvasMap, block, put, box, beam, rod, orb, wood, gold } from './world.js'
import { turnedLeg, turned } from './interiorCraft.js'
import { plank } from './interiorTimber.js'
import { wire } from './christmasSpruce.js'

const { start, end, z, width, count } = loftSteps
const step = (end - start) / count
const rise = (loft - floor) / count
const oak = 0xa46132,
  walnut = 0x572f22,
  brass = 0xc99452
const sides = [z - width / 2, z + width / 2]

// Cut only the boards that cross the stairwell, even when a rail falls
// between board edges. The beams below it follow the opening.
export function loftFloor() {
  const floorboard = (left, right, low, high) => {
    if (right <= left || high <= low) return
    box((left + right) / 2, loft - 0.09, (low + high) / 2, right - left, 0.18, high - low, oak, wood)
  }
  for (let row = -17; row < 17; row++) {
    const low = row * 0.196,
      high = low + 0.196
    const a = Math.max(low, sides[0]),
      b = Math.min(high, sides[1])
    if (a >= b) {
      floorboard(-4.5, 4.5, low, high)
      continue
    }
    floorboard(-4.5, 4.5, low, a)
    floorboard(-4.5, 4.5, b, high)
    floorboard(-4.5, start - 0.08, a, b)
    floorboard(end, 4.5, a, b)
  }
  for (const x of [-3.8, -2.45, 0.78, 2.12, 3.55]) {
    if (x < start - 0.15 || x > end + 0.07) box(x, 2.88, 0, 0.14, 0.18, 6.65, walnut, wood)
  }
  for (const side of [-1, 1]) {
    const edge = z + side * (width / 2 + 0.07)
    box((start + end) / 2 - 0.04, loft - 0.13, edge, end - start + 0.13, 0.22, 0.15, walnut, wood)
  }
}

const finial = turned(
  [
    [0, 0],
    [0.035, 0],
    [0.036, 0.008],
    [0.026, 0.014],
    [0.024, 0.023],
    [0.035, 0.026],
    [0.035, 0.034],
    [0.028, 0.038],
    [0.037, 0.044],
    [0.047, 0.055],
    [0.052, 0.073],
    [0.051, 0.085],
    [0.046, 0.101],
    [0.033, 0.116],
    [0.016, 0.125],
    [0, 0.128],
  ],
  32,
)
function post(x, y, side, height) {
  plank(x, y + height / 2, side, 0.079, height, 0.079, walnut, 0.006)
  for (const h of [0.1, height - 0.093, height]) plank(x, y + h, side, 0.094, 0.025, 0.094, oak, 0.004)
  box(x, y + height + 0.04, side, 0.077, 0.01, 0.077, brass, gold)
  put(finial, wood, oak, [x, y + height + 0.012, side], [1, 1, 1])
}

function rail(side) {
  beam([start, floor - 0.08, side], [end, loft - 0.1, side], 0.16, 0.095, walnut)
  const slope = Math.atan2(loft - floor - 0.1, end - start)
  const length = Math.hypot(end - start, loft - floor - 0.1)
  const cx = (start + end) / 2,
    cy = (floor + loft) / 2 + 0.93
  plank(cx, cy, side, length, 0.081, 0.094, 0x9b5229, 0.035, 'rail', [0, 0, slope])
  plank(cx, cy - 0.069, side, length, 0.021, 0.064, walnut, 0.006, 'rail', [0, 0, slope])
  post(start, floor, side, 1)
  post(end, loft - rise, side, rise + 0.94)
  post(start - 0.04, loft, side, 0.94)
  for (let tread = 0; tread < count; tread++) {
    const x = start + (tread + 0.5) * step
    const height = 0.98 - rise / 2 - (0.1 * (tread + 0.5)) / count
    turnedLeg(x, floor + rise * (tread + 1) - 0.055, side, 0.027, height + 0.055, walnut)
  }
  const spindles = Math.ceil((end - start) / 0.145)
  for (let index = 1; index < spindles; index++)
    turnedLeg(start + (index * (end - start)) / spindles, loft, side, 0.023, 0.9, walnut)
  plank((start + end) / 2 - 0.02, loft + 0.9, side, end - start + 0.06, 0.08, 0.093, oak, 0.027, 'rail')
  block((start + end) / 2, side, end - start, 0.046, floor, loft + 1.08)
}

// A continuous narrow strip of woven wool wraps around the rounded noses.
// Texture coordinates follow the length of the fabric over each bend.
function runner(d) {
  const cloth = canvasMap(1024, (ctx, n) => {
    // The central wool is softened by feet. Keep contrast at the woven
    // borders with two ranks of small ochre and ivory lozenges.
    ctx.fillStyle = '#832033'
    ctx.fillRect(0, 0, n, n)
    function lozenge(x, y, r, colour) {
      ctx.fillStyle = colour
      ctx.beginPath()
      for (let i = 0; i <= 4; i++) {
        const a = (i * Math.PI) / 2
        ctx.lineTo(x + r * Math.sin(a), y + r * Math.cos(a))
      }
      ctx.fill()
    }
    for (let row = -1; row < 17; row++)
      for (let col = 0; col < 8; col++) {
        const x = col * 128 + 64 * (row % 2),
          y = row * 64
        lozenge(x, y, 59, '#8c2834')
        lozenge(x, y, 53, '#76182d')
        lozenge(x, y, 46, '#8b2430')
        lozenge(x, y, 7, '#9d4040')
        for (const side of [-1, 1]) {
          lozenge(x + 24 * side, y, 7, '#76182d')
          lozenge(x, y + 24 * side, 7, '#76182d')
        }
      }
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side === 1 ? 0 : n, 0)
      ctx.scale(side, 1)
      ctx.fillStyle = '#3a1830'
      ctx.fillRect(0, 0, 118, n)
      ctx.fillStyle = '#ce9354'
      for (const x of [9, 18, 28, 89, 102, 111, 129]) ctx.fillRect(x, 0, 4, n)
      ctx.fillStyle = '#f6d095'
      ctx.fillRect(21, 0, 4, n)
      for (let y = 0; y <= n; y += 64) {
        lozenge(60, y, 28, '#ce9354')
        lozenge(60, y, 22, '#80312b')
        lozenge(60, y, 14, '#efd29d')
        lozenge(60, y, 8, '#492136')
        for (const offset of [-16, 16]) lozenge(60 + offset, y + 32, 5, '#dfb07d')
      }
      ctx.restore()
    }
    const data = ctx.getImageData(0, 0, n, n)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const index = (y * n + x) * 4
        const weft = ((y >> 2) + (x >> 2)) % 2
        const ridge = weft ? x % 4 : y % 4
        const pile = 0.98 + 0.135 * Math.cos(1.57 * ridge) + 0.081 * Math.sin(17 * x + 61 * y)
        for (let c = 0; c < 3; c++) data.data[index + c] *= pile
      }
    ctx.putImageData(data, 0, 0)
  })
  cloth.colorSpace = T.SRGBColorSpace
  cloth.wrapT = T.RepeatWrapping
  cloth.anisotropy = 8
  const material = new T.MeshStandardMaterial({
    map: cloth,
    bumpMap: cloth,
    bumpScale: 0.0018,
    roughness: 0.93,
    vertexColors: true,
  })
  const profile = [
    [-0.014, 0],
    [-0.014, rise - 0.068],
    [-0.033, rise - 0.054],
    [-0.038, rise - 0.035],
    [-0.038, rise - 0.008],
    [-0.032, rise + 0.003],
    [-0.019, rise + 0.009],
    [step - 0.028, rise + 0.009],
    [step - 0.014, rise + 0.016],
  ]
  const across = 30
  const strip = new T.PlaneGeometry(1, 1, across, count * (profile.length - 1))
  const { position, uv } = strip.attributes
  const colours = new T.BufferAttribute(new Float32Array(3 * position.count), 3)
  const selvedge = [null, null]
  let row = 0,
    length = 0,
    previous
  for (let tread = 0; tread < count; tread++) {
    for (const [offset, height] of profile) {
      if (tread && height === 0) continue
      const x = start + tread * step + offset,
        y = floor + tread * rise + height
      if (previous) length += Math.hypot(x - previous.x, y - previous.y)
      previous = { x, y }
      for (let col = 0; col <= across; col++) {
        const u = col / across
        const vertex = position.count - (row + 1) * (across + 1) + col
        const edge = Math.min(u, 1 - u)
        const waviness = Math.sin(11 * length + 42 * u) * 0.0016
        const binding = Math.max(0, 1 - edge * 30)
        const sag = 0.003 * Math.sin(u * Math.PI) ** 4
        const along = z + (u - 0.5) * d + 0.003 * Math.sin(5 * length)
        const top = height > rise ? 1 : 0
        const p = [
          x - (1 - top) * (binding * 0.0018 + waviness),
          y + top * (waviness + binding * 0.0016 - sag),
          along,
        ]
        position.setXYZ(vertex, ...p)
        uv.setXY(vertex, u, length / d)
        const light = 0.96 + 0.068 * Math.cos(31 * length + u * 15)
        const faded = top * 0.16 * Math.sin(Math.PI * u) ** 4
        colours.setXYZ(vertex, light + faded, light + faded * 1.6, light + faded * 1.55)
        if (col === 0 || col === across) {
          if (selvedge[u]) wire(selvedge[u], p, 0.0038, 0xc29056)
          selvedge[u] = p
        }
      }
      row++
    }
  }
  strip.setAttribute('color', colours)
  strip.computeVertexNormals()
  put(strip, material, 0xffffff, [0, 0, 0], [1, 1, 1])
}

// Brass eyes screwed to the wood hold each stair rod at the root of a riser.
const collar = turned(
  [
    [0.009, -0.012],
    [0.012, -0.01],
    [0.012, -0.006],
    [0.016, -0.005],
    [0.016, 0.005],
    [0.012, 0.006],
    [0.012, 0.01],
    [0.009, 0.012],
  ],
  18,
)
export function staircase() {
  const clothWidth = width * 0.56
  for (let tread = 0; tread < count; tread++) {
    const x = start + tread * step,
      y = floor + (tread + 1) * rise
    plank(
      x + step / 2 - 0.012,
      y - 0.031,
      z,
      step + 0.032,
      0.062,
      width,
      tread % 3 ? 0xb06e40 : 0xa7653b,
      0.013,
      'step',
    )
    // The box-only lamp bake needs the flat underside behind each rounded tread.
    box(x + step / 2, y - 0.031, z, step, 0.043, width - 0.03, walnut, wood)
    box(x + 0.015, y - rise / 2 - 0.026, z, 0.045, rise - 0.046, width - 0.04, walnut, wood)
    const across = (dx, dy, w, radius, color, material) =>
      rod([x + dx, y + dy, z - w / 2], [x + dx, y + dy, z + w / 2], radius, color, material)
    across(-0.02, 0.022 - rise, clothWidth + 0.148, 0.006, brass, gold)
    across(-0.018, -0.053, width - 0.052, 0.008, walnut, wood)
    for (const direction of [-1, 1]) {
      const middle = z + direction * (clothWidth / 2 + 0.036)
      const level = y + 0.022 - rise
      orb(x - 0.02, level, z + direction * (clothWidth / 2 + 0.074), 0.012, brass, gold)
      put(collar, gold, brass, [x - 0.02, level, middle], [1, 1, 1], [Math.PI / 2, 0, 0])
      box(x - 0.011, level, middle, 0.012, 0.048, 0.023, brass, gold)
      rod([x - 0.015, level, middle], [x - 0.02, level, middle], 0.009, brass, gold)
      for (const h of [-0.016, 0.016]) orb(x - 0.018, level + h, middle, 0.0027, walnut)
      for (const f of [0.244, 0.728]) {
        const center = z + direction * (width / 2 - 0.084)
        const u = x + step * f
        rod([u, y - 0.004, center], [u, y + 0.0005, center], 0.0083, 0x8d4b27, wood)
      }
    }
  }
  runner(clothWidth)
  for (const side of sides) rail(side)
  block(end + 0.03, z, 0.09, width, floor, loft - 0.57)
  const back = start - 0.045
  for (let spindle = 1; spindle < 8; spindle++)
    turnedLeg(back, loft, z + width * (spindle / 8 - 0.5), 0.024, 0.9, walnut)
  plank(back, loft + 0.9, z, 0.093, 0.08, width, oak, 0.027, 'rail')
  block(back, z, 0.09, width + 0.04, loft, loft + 1)
}
