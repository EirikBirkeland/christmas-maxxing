import * as T from 'three'
import { Carving } from './carving.js'
import { PI, sin, cos, put, glow } from './world.js'
import { warm } from './illumination.js'
import { contact } from './interiorCraft.js'

const origin = [3.756, 1.756, 1.5]
const facing = -PI / 2
const walnut = 0x6e3520,
  oak = 0xb16732,
  pine = 0xd49853,
  straw = 0xebbc62
const lapis = 0x265297,
  claret = 0x9d2731,
  jade = 0x215b51,
  ivory = 0xffefd1,
  gilt = 0xffca61
const hair = 0x57271d,
  ink = 0x31171a,
  skin = 0xf5b37d,
  rose = 0xd47756
const tau = 2 * PI
let seed = 2512
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

// Cross sections of the carved robes, with folds spreading out at the hem.
// The last two columns shift each ring off-centre to bend the figure.
function drape(part, color, rows, pleats = 0) {
  const segments = 36
  const geometry = new T.PlaneGeometry(1, 1, segments, rows.length - 1)
  const { position } = geometry.attributes
  rows.forEach(([height, width, depth, x = 0, z = 0], row) => {
    for (let $_ = 0; $_ <= segments; $_++) {
      const a = (tau * $_) / segments
      const fold =
        1 + pleats * (0.67 + (0.33 * row) / rows.length) * (sin(8 * a + height * 0.01) + 0.44 * sin(5 * a))
      position.setXYZ(row * (segments + 1) + $_, x + width * fold * sin(a), height, z + depth * fold * cos(a))
    }
  })
  geometry.computeVertexNormals()
  part.add(geometry, color)
}

function stable(base, metal) {
  base.block(0, 10, 0, 970, 20, 388, walnut, 6)
  base.block(0, 24, 0, 953, 10, 375, oak, 3)
  metal.block(0, 20, 0, 962, 3, 382, gilt, 1)
  for (let $_ = 0; $_ < 8; $_++) base.block(0, 30, ($_ - 3.5) * 46, 946, 8, 45, $_ % 2 ? 0x874726 : 0x90502c)
  // Indigo night sky painted on individual boards beneath a timber gable.
  for (let $_ = -7; $_ <= 7; $_++) {
    const height = 444 - Math.abs($_) * 17
    base.block($_ * 53, height / 2, -165, 52.8, height, 17, $_ % 2 ? 0x172443 : 0x182a4b)
  }
  for (let $_ = 0; $_ < 89; $_++) {
    const x = random() * 730 - 365,
      y = 86 + random() * (337 - 0.34 * Math.abs(x))
    if (Math.hypot(x, y - 337) < 75) continue
    const size = 0.8 + random() * 1.95
    metal.oval(x, y, -155, size, size, 1, gilt, [], 6)
  }
  for (const side of [-1, 1]) {
    for (const z of [-136, 42]) {
      const x = side * 405
      base.block(x, 184, z, 43, 312, 45, oak, 3)
      for (const y of [43, 297]) base.block(x, y, z, 54, 22, 54, walnut, 3)
      base.rail([x, 219, z], [side * 284, 362, z], 23, 26, pine)
      for (const y of [63, 233, 291]) metal.oval(x, y, z + 23, 4, 4, 3, gilt)
    }
    base.block(side * 405, 318, -50, 59, 29, 275, walnut, 2)
    base.rail([0, 465, -47], [side * 485, 301, -47], 29, 286, walnut)
    for (let row = 0; row < 5; row++) {
      for (let tile = 0; tile < 7; tile++) {
        const x = row * 94 + 51
        base.block(
          side * x,
          480 - x * 0.338,
          -176 + tile * 43,
          111,
          14,
          42,
          random() > 0.5 ? 0x85421f : 0x9b532c,
          2,
          [0, 0, -side * 0.28],
        )
      }
    }
    base.rail([0, 465, 103], [side * 486, 301, 103], 38, 20, oak, 2)
    metal.rail([0, 462, 114], [side * 480, 300, 114], 4, 3, gilt)
    for (let $_ = 0; $_ < 17; $_++) {
      const x = 25 + 26 * $_
      base.oval(x * side, 450 - 0.337 * x, 110, 9, 8, 6, walnut, [], 10)
      metal.oval(x * side, 450 - 0.337 * x, 116, 2.2, 2.2, 1.6, gilt, [], 8)
    }
  }
  base.block(0, 481, -43, 31, 23, 314, walnut, 7)
  // A wheat ear carved in relief opposite the cross.
  metal.stroke(
    [
      [401, 99, 66],
      [405, 151, 66],
      [404, 205, 66],
    ],
    1.8,
    gilt,
  )
  for (let $_ = 0; $_ < 9; $_++) {
    const side = $_ % 2 ? -1 : 1
    metal.oval(405 + side * 7, 130 + 8 * $_, 66, 3.4, 11, 2.4, gilt, [0, 0, -0.63 * side])
  }
  // A little gilded Latin cross, set into the left upright.
  base.block(-405, 155, 67, 20, 112, 9, walnut, 2)
  base.block(-405, 177, 67, 76, 20, 9, walnut, 2)
  metal.block(-405, 155, 73, 12, 104, 5, gilt)
  metal.block(-405, 177, 73, 68, 12, 5, gilt)
  metal.oval(-405, 177, 76, 5, 5, 3, ivory)
}

function bethlehem(metal) {
  // Eight folded brass rays, with the long lower point aimed at the cradle.
  const star = new Carving()
  const rim = []
  for (let $_ = 0; $_ < 16; $_++) {
    const angle = (PI * $_) / 8
    const length = $_ % 2 ? 16 : $_ === 8 ? 95 : $_ % 4 ? 42 : 69
    rim.push([sin(angle) * length, cos(angle) * length, 0])
  }
  const vertices = []
  for (let $_ = 0; $_ < 16; $_++) vertices.push(0, 0, 19, ...rim[($_ + 1) % 16], ...rim[$_])
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2))
  shape.computeVertexNormals()
  metal.at(0, 349, -85).add(shape, gilt)
  metal.rail([0, 416, -85], [0, 464, -85], 2, 2, gilt, 0)
  star.oval(0, 349, -65, 10, 10, 5, 0xffe091)
  const light = glow.clone()
  light.vertexColors = true
  put(star.geometry(), light, 0xffffff, origin, [0.001, 0.001, 0.001], [0, facing, 0])
  warm(origin[0] + 0.06, origin[1] + 0.345, origin[2], 0.39, 1.65)
}

// Painted faces share the same proportions. The sleeping infant has a
// rounder jaw and smaller features. Both eyelids follow the cheek surface.
function face(part, baby = false) {
  const radius = baby ? 38 : 45
  const depth = baby ? 36 : 43
  const complexion = baby ? 0xffc396 : skin
  part.oval(0, 0, 0, radius, baby ? 37 : 53, depth, complexion, [], 32)
  for (const side of [-1, 1]) {
    const at = part.at(0, 0, 0, [0, side * 0.385, 0])
    at.stroke(
      [
        [-8, 0, depth - 1],
        [-4, -2.6, depth],
        [0, -3.3, depth],
        [5, -2.5, depth],
        [9, 0.2, depth - 1],
      ],
      1.35,
      ink,
    )
    if (!baby)
      at.stroke(
        [
          [-10, 10, depth - 2],
          [0, 13, depth - 1],
          [10, 11, depth - 2],
        ],
        1.9,
        hair,
      )
    at.oval(side * 5, -10, depth - 1.8, 6.5, 3.9, 1.1, rose)
    part.oval(side * (radius - 1), -4, 0, 6, 10, 6, complexion)
  }
  part.oval(0, -7, depth - 0.8, baby ? 4 : 5, baby ? 4 : 8, 5, complexion)
  const lip = baby ? -16 : -20
  part.stroke(
    [
      [-5, lip, depth - 4],
      [0, lip - 1, depth - 3],
      [5, lip, depth - 4],
    ],
    1.35,
    0x9b4539,
  )
}

function mary(base, metal) {
  const pose = [0, 0.58, 0]
  const body = base.at(-193, 34, -23, pose)
  const trim = metal.at(-193, 34, -23, pose)
  drape(
    body,
    lapis,
    [
      [193, 2, 2, 0, 27],
      [180, 47, 50, 0, 22],
      [167, 69, 57, 0, 14],
      [133, 68, 64, 0, 5],
      [89, 70, 73],
      [35, 91, 102, 0, 10],
      [9, 97, 109, 0, 10],
      [0, 94, 107, 0, 10],
    ],
    0.058,
  )
  body.oval(0, 69, 65, 71, 68, 57, claret)
  for (const side of [-1, 1]) {
    body.oval(side * 38, 28, 85, 42, 31, 51, claret)
    body.oval(side * 49, 142, 42, 26, 49, 32, lapis, [-0.62, 0, side * 0.32])
    body.oval(side * 34, 131, 80, 25, 46, 27, lapis, [0.97, 0, side * 0.45])
    trim.oval(side * 21, 148, 105, 22, 12, 16, gilt, [0.68, 0, side * 0.4])
    body.oval(side * 10, 159, 111, 10, 27, 13, skin, [0.27, 0, side * 0.25])
    body.oval(side * 7, 156, 121, 5, 14, 6, skin, [0.18, 0, -side * 0.21])
    trim.stroke(
      [
        [side * 33, 101, 89],
        [side * 45, 73, 106],
        [side * 74, 38, 92],
        [side * 86, 7, 72],
      ],
      2.5,
      gilt,
    )
  }
  const tilt = [0.344, 0.14, -0.105]
  const head = body.at(0, 226, 44, tilt)
  const edge = trim.at(0, 226, 44, tilt)
  head.oval(0, 0, -10, 56, 62, 47, hair)
  face(head)
  // The veil forms an open hood, sweeping down behind the shoulders.
  const veil = new T.PlaneGeometry(1, 1, 48, 18)
  const { position } = veil.attributes
  const border = []
  for (let row = 0; row <= 18; row++) {
    const t = row / 18
    for (let $_ = 0; $_ <= 48; $_++) {
      const u = (24 - $_) / 16
      const angle = (PI / 2) * T.MathUtils.clamp(u, -1, 1)
      const tail = Math.max(0, Math.abs(u) - 1) * 2
      const wave = sin(t * 13 + tail * 6)
      const width = 50 + 16 * sin(PI * t) + 36 * tail + 3 * wave
      const x = width * sin(angle)
      const y = (49 + 24 * sin(PI * t)) * cos(angle) - 125 * tail
      const z = 42 - 113 * t + tail * (30 + wave * 6)
      position.setXYZ(row * 49 + $_, x, y, z)
      if (!row) border.push([x, y, z])
    }
  }
  // Line the inside so that the folds also read from a low viewing angle.
  const lining = veil.clone()
  const triangles = lining.index.array
  for (let $_ = 0; $_ < triangles.length; $_ += 3) {
    const first = triangles[$_]
    triangles[$_] = triangles[$_ + 1]
    triangles[$_ + 1] = first
  }
  lining.computeVertexNormals()
  head.add(lining, 0xe6c991)
  veil.computeVertexNormals()
  head.add(veil, ivory)
  edge.stroke(border, 3, gilt, 60)
  for (const side of [-1, 1]) {
    head.oval(side * 19, 37, 20, 27, 12, 13, hair, [0, 0, -side * 0.5])
    head.stroke(
      [
        [side * 51, -6, 33],
        [side * 65, -47, 45],
        [side * 72, -82, 56],
        [side * 86, -124, 60],
      ],
      10,
      ivory,
    )
  }
}

function joseph(base, metal) {
  const body = base.at(193, 34, -44, [0, -0.68, 0])
  const trim = metal.at(193, 34, -44, [0, -0.68, 0])
  drape(
    body,
    jade,
    [
      [214, 5, 5, 0, 21],
      [202, 62, 53, 0, 20],
      [185, 77, 62, 0, 9],
      [127, 70, 65],
      [65, 88, 78],
      [14, 95, 83],
      [0, 93, 83],
    ],
    0.047,
  )
  drape(
    trim,
    gilt,
    [
      [17, 95, 86],
      [12, 97, 86],
    ],
    0.047,
  )
  body.oval(39, 155, 20, 48, 93, 63, 0x984525, [-0.22, 0, 0.43])
  body.oval(-53, 175, 42, 32, 59, 37, jade, [-0.56, 0, -0.22])
  body.oval(-29, 164, 78, 28, 53, 31, jade, [0.65, 0, -0.63])
  body.oval(1, 173, 94, 17, 26, 14, skin, [0.23, 0, -0.84])
  body.oval(10, 167, 105, 7, 13, 7, skin, [0, 0, -0.91])
  body.oval(77, 148, 61, 35, 55, 31, 0x984525, [1.1, 0, -0.3])
  body.oval(85, 156, 106, 20, 20, 22, skin)
  for (let $_ = 0; $_ < 4; $_++) body.oval(87, 146 + $_ * 7, 123, 13, 4.4, 5, skin)
  body.oval(75, 159, 120, 6, 13, 6, skin, [0.18, 0, 0.75])
  trim.stroke(
    [
      [-41, 217, 69],
      [-14, 199, 78],
      [34, 150, 83],
      [60, 99, 64],
      [62, 20, 69],
    ],
    3.2,
    gilt,
  )
  const head = body.at(0, 262, 44, [0.26, -0.09, 0.11])
  head.oval(0, 11, -17, 53, 57, 48, hair)
  face(head)
  drape(
    head,
    hair,
    [
      [0, 38, 20, 0, 12],
      [-22, 43, 31, 0, 13],
      [-43, 34, 36, 0, 22],
      [-62, 16, 15, 0, 28],
      [-66, 1, 1, 0, 23],
    ],
    0.06,
  )
  for (const side of [-1, 1]) {
    head.oval(side * 15, -19, 46, 19, 7, 8, 0x723521, [0, 0, -side * 0.31])
    for (let $_ = 0; $_ < 5; $_++) {
      head.oval(side * (8 + 8 * $_), 48 - $_ * $_ * 1.6, 20 - $_ * 3, 14, 18, 14, $_ % 2 ? hair : 0x662e1e, [
        0,
        0,
        -side * 0.62,
      ])
      head.oval(side * (20 + $_ * 4), -33 + $_ * 5, 31 - $_ * 4, 11, 22, 11, hair, [0.15, 0, side * 0.43])
    }
  }
  base.stroke(
    [
      [204, 33, 130],
      [191, 189, 94],
      [180, 308, 79],
      [189, 330, 79],
      [210, 333, 79],
      [218, 314, 79],
      [208, 305, 79],
    ],
    6,
    oak,
    36,
    10,
  )
  metal.oval(208, 305, 79, 7, 7, 7, gilt)
}

function manger(base, metal) {
  const cradle = base.at(0, 34, 67)
  for (const side of [-1, 1]) {
    for (const foot of [-1, 1]) {
      cradle.rail([side * 90, 3, foot * 57], [side * 90, 84, -foot * 63], 17, 13, oak)
    }
    cradle.oval(side * 99, 43, 0, 4, 5, 5, walnut)
    cradle.block(0, 61, side * 39, 215, 57, 8, pine, 2, [side * 0.75, 0, 0])
    cradle.block(0, 84, side * 58, 235, 13, 13, walnut)
    for (const x of [-90, 90]) cradle.oval(x, 84, side * 65, 3.5, 3.5, 2, straw)
  }
  // Fine split stalks catch the light around the edge of the trough.
  cradle.oval(0, 85, 0, 115, 21, 62, straw)
  const hay = [0xd79738, 0xffd077, 0xb86d24, 0xffde93]
  for (let $_ = 0; $_ < 165; $_++) {
    const a = random() * tau
    const x = cos(a) * 99,
      z = sin(a) * 45
    const dx = cos(a + 0.6 * random()) * 30
    const dy = 11 * random()
    cradle.stroke(
      [
        [x * 0.77, 77, z * 0.58],
        [x, 87 + dy, z],
        [x + dx, 78 + 24 * random(), z * 1.52],
      ],
      1.25,
      hay[$_ % hay.length],
      4,
      4,
    )
  }
  for (const side of [-1, 1]) {
    for (const offset of [-1, 1]) {
      cradle.oval(side * 94, 62 + offset * 10, 40 + offset * 9, 3.6, 3.6, 4, walnut)
    }
  }
  // A cream wrap under the child and two soft diagonal folds over the chest.
  const baby = cradle.at(-4, 108, 1, [-0.12, -0.085, -0.225])
  baby.oval(2, -5, 0, 110, 27, 51, ivory, [], 28)
  baby.oval(31, 6, 1, 68, 36, 40, 0xfff6e2, [], 28)
  for (let $_ = 0; $_ < 3; $_++) {
    baby.oval(
      20 + $_ * 26,
      8,
      2,
      21,
      35 - $_ * 2,
      41 - $_ * 2,
      $_ === 1 ? 0xffe6ba : 0xfff5de,
      [0, 0.23, $_ === 1 ? 0.42 : -0.54],
      22,
    )
  }
  const head = baby.at(-49, 19, 6, [-0.46, 0.16, 1.02])
  head.oval(0, 0, -6, 42, 41, 35, ivory)
  face(head, true)
  for (let $_ = -2; $_ <= 2; $_++) {
    head.oval($_ * 9, 32 - 1.33 * $_ * $_, 13, 8, 6, 8, 0x8c502b, [0, 0, -0.52])
  }
  head.stroke(
    [
      [-7, 34, 16],
      [3, 33, 18],
      [8, 29, 22],
      [3, 25, 25],
      [-2, 26, 24],
    ],
    2.6,
    0x8c502b,
  )
  baby.oval(-8, 35, 18, 12, 10, 10, skin)
  baby.oval(-14, 38, 20, 6, 6, 5, skin)
  metal.at(-56, 176, 51, [-0.37, 0.1, 0]).add(new T.TorusGeometry(53, 2.5, 8, 64), gilt)
  warm(origin[0] - 0.133, origin[1] + 0.23, origin[2] - 0.03, 0.29, 1.24)
}

function lamb(base) {
  const wool = 0xffe7bc
  const animal = base.at(-288, 34, 96, [0, 0.36, 0])
  animal.oval(-7, 35, 0, 70, 37, 38, wool)
  for (const side of [-1, 1]) animal.oval(35, 10, side * 24, 44, 10, 9, pine)
  for (let $_ = 0; $_ < 62; $_++) {
    const a = random() * tau,
      b = random() * 1.94
    animal.oval(-12 + cos(a) * sin(b) * 55, 34 + cos(b) * 27, sin(a) * sin(b) * 30, 14, 14, 14, wool, [], 9)
  }
  const head = animal.at(47, 68, 8, [0.18, 0.46, -0.18])
  head.oval(0, 0, 0, 26, 26, 27, 0xf7c990)
  head.oval(0, -11, 17, 19, 16, 20, ivory)
  head.oval(0, -10, 36, 6, 4, 3, ink)
  for (const side of [-1, 1]) {
    head.oval(side * 30, 5, 0, 21, 7, 9, pine, [0, 0, side * 0.52])
    head.oval(side * 14, 1, 22, 3.3, 4, 3, ink)
    head.oval(side * 10, 21, 4, 14, 11, 17, wool)
    head.oval(side * 4, 23, 18, 11, 9, 11, wool)
  }
}

// Keep both posts in frame on narrow phones. Step left of the tree when
// the camera has to back up farther than the open floor by the fireplace.
export function nativityView(aspect) {
  const distance = T.MathUtils.clamp(0.11 + 0.8 / aspect, 0.611, 2.04)
  const offset = 0.244 * T.MathUtils.smoothstep(distance, 1.27, 1.59)
  const yaw = facing - Math.atan(offset / distance)
  return [origin[0] - distance, origin[2] - offset, yaw, Math.atan(0.163 / distance), 1.79]
}

export function nativity() {
  const base = new Carving(),
    metal = new Carving()
  stable(base, metal)
  bethlehem(metal)
  mary(base, metal)
  joseph(base, metal)
  manger(base, metal)
  lamb(base)
  base.mount(origin, facing)
  metal.mount(origin, facing, true)
  for (const [x, z, width, depth] of [
    [-0.195, -0.02, 0.33, 0.34],
    [0.19, -0.04, 0.34, 0.34],
    [0, 0.067, 0.37, 0.22],
    [-0.29, 0.096, 0.22, 0.15],
  ])
    contact(origin[0] - z, origin[1] + 0.034, origin[2] + x, depth, width)
}
