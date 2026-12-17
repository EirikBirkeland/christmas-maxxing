import * as T from 'three'
import { assembly, camera, scene, wood, PI, sin, cos } from './world.js'
import { mischief } from './spell.js'

const trees = []
const { smoothstep, lerp } = T.MathUtils
const bark = wood.clone()
bark.vertexColors = true
bark.bumpScale = 0.0007
bark.side = T.DoubleSide
const charcoal = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const dark = 0x160d13,
  root = 0x492322,
  cut = 0xb37344
const knot = new T.Color(0x060309)
const glow = new T.Color(1, 0.096, 0.009)
const core = new T.Color(3.1, 1.37, 0.31)

// Coordinates on the tree are in thousandths of its height. All of the
// twigs and splinters on one moving part share a single indexed mesh.
class Branches {
  positions = []
  colors = []
  uv = []
  indices = []
  point(p, color, u, v) {
    this.positions.push(...p)
    this.colors.push(color.r, color.g, color.b)
    this.uv.push(u, v)
  }
  strip(rows, cols, sample) {
    const first = this.positions.length / 3
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        sample(row / rows, col / cols)
        if (!row || !col) continue
        const d = first + row * (cols + 1) + col
        const b = d - cols - 1
        this.indices.push(b - 1, b, d, d, d - 1, b - 1)
      }
    }
  }
  branch(path, width, base, tip, steps = 12) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    const { normals, binormals } = curve.computeFrenetFrames(steps, false)
    const start = new T.Color(base),
      end = new T.Color(tip)
    const count = width > 9 ? 12 : 7
    const grain = path[0][1] * 0.31 + width
    this.strip(steps, count, (t, u) => {
      const i = Math.round(t * steps),
        a = u * 2 * PI + t * 0.83
      const flute = sin(5 * a + grain + t * 2.44) + 0.49 * cos(3 * a + grain)
      const r = width * (0.022 + (1 - t) ** 0.81) * (1 + 0.114 * flute + 0.081 * cos(19 * t + grain))
      const p = curve
        .getPointAt(t)
        .addScaledVector(normals[i], r * cos(a))
        .addScaledVector(binormals[i], r * sin(a))
      const color = start
        .clone()
        .lerp(end, t * t)
        .multiplyScalar(0.83 + 0.23 * flute)
      this.point(p.toArray(), color, t * 2, u)
    })
  }
  mesh(parent, material = bark, bend = false) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.indices)
    // Both the lower lip and the recess close along the same arc.
    if (bend) {
      const positions = geometry.attributes.position
      const closed = positions.clone()
      for (let $_ = 0; $_ < positions.count; $_++) {
        const x = positions.getX($_)
        const flex = Math.max(0, 1 - (x / 192) ** 2)
        const bottom = material === charcoal ? 1 - geometry.attributes.uv.getY($_) : 1
        closed.setY($_, positions.getY($_) + flex * bottom * 43)
        closed.setZ($_, positions.getZ($_) - flex * bottom * 7)
      }
      geometry.morphAttributes.position = [closed]
    }
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    parent.add(mesh)
    return mesh
  }
}

// The upper and lower lips wrap around the cone of the spruce. A hollow
// goes back into the trunk, with embers well behind the splintered edges.
function lip(x, lower) {
  const u = x / 195
  const y = lower ? 301 + 184 * Math.abs(u) ** 2.12 : 450 + 35 * u * u - 6 * cos(u * 8)
  const z = lower ? 296 - 165 * u * u : 251 - 120 * u * u
  return [x, y, z]
}
function throat(parent) {
  const inside = new Branches()
  inside.strip(24, 52, (v, u) => {
    const x = 390 * (u - 0.5)
    const [, top, near] = lip(x, false)
    const [, bottom, far] = lip(x, true)
    const hollow = sin(PI * v) * sin(PI * u)
    const heat = hollow ** 5 * (0.109 + 0.051 * sin(31 * u + 10 * v) + 0.022 * cos(49 * u - 4 * v))
    const color = knot.clone().lerp(glow, heat)
    const y = lerp(bottom - 8, top + 9, v)
    const z = lerp(far, near, v) - 11 - hollow * 77
    inside.point([x, y, z], color, u, v)
  })
  return inside.mesh(parent, charcoal, true)
}

function jaws(parent, lower) {
  const jaw = new Branches()
  const direction = lower ? 1 : -1
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const points = []
      for (let $_ = 0; $_ <= 8; $_++) {
        const [x, y, z] = lip(side * $_ * 23, lower)
        points.push([
          x,
          y - direction * (row * 5 + 7 + sin($_ * 4 + row) * 4),
          z + 6 * cos($_ * 2.2 + row) - row * 3,
        ])
      }
      points.push([side * 215, 512 + row * 8, 80 - row * 6])
      jaw.branch(points, 12 - row, root, row % 2 ? cut : dark, 24)
    }
  }
  const count = lower ? 21 : 19
  for (let $_ = 0; $_ < count; $_++) {
    const phase = $_ * 2.398 + (lower ? 1.53 : 0.24)
    const pos = ($_ / (count - 1) - 0.5) * 1.84 + 0.012 * sin(phase)
    const [x, y, z] = lip(195 * pos, lower)
    const fang = !lower && Math.abs($_ - 9) === 5
    const length = (fang ? 89 : (lower ? 38 : 51) + 16 * sin(phase)) * (1 - pos * pos) ** 0.53
    const bend = 8 * sin(phase * 4) - 13 * pos
    jaw.branch(
      [
        [x, y - direction * 9, z - 1],
        [x + bend * 0.14, y + length * direction * 0.32, z + 5],
        [x + bend * 0.53, y + length * direction * 0.71, z + 1],
        [x + bend, y + direction * length, z - 9],
      ],
      fang ? 14 : 9 + 1.8 * sin(phase),
      0xb6794d,
      0xfff9da,
    )
    // A broken second rank, deeper inside the hollow.
    if ($_ % 3)
      jaw.branch(
        [
          [x + 7, y, z - 12],
          [x + 5, y + direction * length * 0.31, z - 16],
          [x, y + direction * length * 0.63, z - 23],
        ],
        6,
        root,
        0xdaa46a,
      )
  }
  return jaw.mesh(parent, bark, lower)
}

function eyes(parent, branches, side) {
  const socket = new Branches()
  const light = new Branches()
  function slit(u, v) {
    const x = side * (21 + 125 * u)
    const y = 541 + 71 * u + side * 4 + 6 * sin(u * 4.1 + side)
    const z = 214 - 84 * u ** 1.7
    const width = sin(u * PI) ** 0.68
    return [x, y + v * width, z]
  }
  socket.strip(8, 36, (v, u) => {
    const [x, y, z] = slit(u, 64 * (v - 0.5))
    socket.point([x, y, z], knot, u, v)
  })
  light.strip(14, 48, (v, u) => {
    const [x, y, z] = slit(u, (v - 0.5) * (26 + 4 * sin(u * 21 + side)))
    const flare = Math.exp(-((u - 0.46) ** 2 * 74 + (v - 0.5) ** 2 * 14))
    const color = knot
      .clone()
      .lerp(glow, Math.sin(v * PI) ** 0.7 * Math.sin(u * PI) ** 0.5)
      .lerp(core, flare)
    light.point([x, y, z + 2], color, u, v)
  })
  socket.mesh(parent, charcoal)
  for (const edge of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const points = Array.from({ length: 9 }, ($_, i) => {
        const [x, y, z] = slit(i / 8, edge * (18 + 6 * row + sin(row * 2.4 + i) * 5))
        return [x, y, z + 5 - row * 2]
      })
      points.push([side * (164 + row * 6), 621 + edge * row * 9, 98 - row * 11])
      branches.branch(points, 11, root, row === 0 ? cut : dark, 20)
    }
  }
  return light.mesh(parent, charcoal)
}

function crown(parent) {
  const roots = new Branches()
  const gaze = []
  for (const side of [-1, 1]) {
    gaze.push(eyes(parent, roots, side))
    for (let i = 0; i < 8; i++) {
      const s = sin(7 * i + 0.4 * side)
      roots.branch(
        [
          [17 * side, 493 + i * 3, 201],
          [side * (33 + 7 * i), 526, 209 - i * 3],
          [side * (105 + 9 * i), 548 + 14 * s, 174 - 8 * i],
          [side * (167 + i * 7), 526 + i * 13, 69 - i * 7],
        ],
        14,
        root,
        cut,
      )
      roots.branch(
        [
          [side * (9 + i * 8), 534 + i * 4, 208 - i * 6],
          [side * (12 + i * 9), 625 + i * 4, 167 - 4 * i],
          [side * (44 + i * 10), 692 + 14 * s, 103 - 4 * i],
          [side * (94 + 13 * i + s * 16), 698 + i * 7 + 39 * s, 35 - i * 6],
        ],
        15,
        root,
        0x8a593d,
      )
    }
    // Thin broken twigs carry the lower branches into the grain of the jaw.
    for (let i = 0; i < 13; i++) {
      const twist = sin(i * 7.54 + side)
      const x = 72 + 8.2 * i + twist * 3
      const [u, y, z] = lip(side * x, true)
      const height = sin(i * 2.23 + side) * 39
      const length = 101 + 22 * twist + 13 * cos(i * 2.48)
      roots.branch(
        [
          [u, y - 17, z - 38],
          [side * (x + 44), y - 23 + twist * 14, z - 27],
          [side * (x + 0.8 * length), y - 18 + height, z - 55],
          [side * (x + length), y + height + 16, z - 97],
        ],
        9 + 3 * twist,
        dark,
        root,
      )
      roots.branch(
        [
          [side * (x + 44), y - 23 + twist * 14, z - 27],
          [side * (x + 78), y + height - 43, z - 31],
          [side * (x + 89 + twist * 11), y + height - 24, z - 38],
        ],
        4,
        root,
        cut,
      )
    }
    // Twisted shoots well clear of the wall, bending back toward the star.
    roots.branch(
      [
        [48 * side, 559, 171],
        [194 * side, 604, 79],
        [239 * side, 685, 37],
        [221 * side, 737, 33],
        [248 * side, 818, 12],
      ],
      24,
      dark,
      cut,
    )
    roots.branch(
      [
        [213 * side, 654, 52],
        [271 * side, 707, 35],
        [294 * side, 774, 40],
      ],
      13,
      root,
      cut,
    )
    roots.branch(
      [
        [227 * side, 711, 31],
        [194 * side, 759, 35],
        [190 * side, 822, 21],
      ],
      12,
      root,
      cut,
    )
    roots.branch(
      [
        [224 * side, 739, 37],
        [246 * side, 769, 53],
        [261 * side, 805, 42],
      ],
      8,
      root,
      cut,
    )
    roots.branch(
      [
        [246 * side, 685, 51],
        [277 * side, 686, 66],
        [299 * side, 699, 77],
      ],
      6,
      root,
      cut,
    )
  }
  roots.mesh(parent)
  return gaze
}

function creature(pivot, h) {
  const trunk = new T.Group()
  trunk.visible = false
  trunk.scale.setScalar(h / 1000)
  pivot.add(trunk)
  const hollow = throat(trunk)
  const upper = jaws(trunk, false)
  const jaw = jaws(trunk, true)
  const gaze = crown(trunk)
  return (amount, t) => {
    trunk.visible = amount > 0
    if (!trunk.visible) return
    trunk.scale.set(((0.6 + 0.4 * amount) * h) / 1000, h / 1000, (h / 1000) * amount)
    const breath = 0.5 + 0.5 * sin(1.38 * t + 0.84 * sin(1.05 * t) + 0.39 * sin(t * 2.31))
    jaw.morphTargetInfluences[0] = breath
    hollow.morphTargetInfluences[0] = breath
    upper.position.y = 4 * breath
    for (let $_ = 0; $_ < gaze.length; $_++) {
      const open = 0.88 + 0.12 * sin(3 * t + $_)
      gaze[$_].scale.y = open
      gaze[$_].position.y = 575 * (1 - open)
    }
  }
}

// Mark the shoots crossing the face once, together with their decorations.
// They part in 3D as the bark comes forward. No texture or screen projection.
function partBoughs(group, x, y, z, h) {
  const affected = []
  for (const mesh of group.children) {
    const matrices = mesh.instanceMatrix.array
    const parts = []
    for (let i = 0; i < mesh.count; i++) {
      const index = i * 16 + 12
      const a = matrices[index],
        b = matrices[index + 1],
        c = matrices[index + 2]
      const u = (a - x) / h,
        v = (b - y) / h,
        w = (c - z) / h
      const half = 0.186 - (v - 0.36) * 0.19
      const weight =
        smoothstep(w, 0.005, 0.092) *
        smoothstep(v, 0.205, 0.31) *
        (1 - smoothstep(v, 0.62, 0.735)) *
        (1 - smoothstep(Math.abs(u), half - 0.02, half + 0.065))
      if (weight > 0) parts.push({ index, a, b, c, offset: h * weight, side: Math.sign(u), rise: v - 0.45 })
    }
    if (parts.length) affected.push({ mesh, parts })
  }
  let last = 0
  return (amount) => {
    if (last === amount) return
    last = amount
    for (const { mesh, parts } of affected) {
      const matrices = mesh.instanceMatrix.array
      for (const { index, a, b, c, side, rise, offset } of parts) {
        const shift = amount * offset
        matrices[index] = a + shift * side * 0.044
        matrices[index + 1] = b + shift * rise * 0.26
        matrices[index + 2] = c - shift * 0.192
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}

export function treeCrown(x, y, z, h, build) {
  const pivot = new T.Group()
  pivot.position.set(x, y, z)
  scene.add(pivot)
  const tree = assembly(build)
  tree.position.set(-x, -y, -z)
  pivot.add(tree)
  const stir = creature(pivot, h)
  trees.push({ pivot, tree, h, stir })
}

export function animateTrees() {
  for (const entry of trees) {
    const { x, y, z } = entry.pivot.position
    entry.part = partBoughs(entry.tree, x, y, z, entry.h)
    entry.yaw = 0
    entry.stir(1, 0)
  }
  let awake = true
  return (time, dt) => {
    const amount = mischief.value
    if (!amount && !awake) return
    for (const entry of trees) {
      const { pivot, h, stir, part } = entry
      const dx = camera.position.x - pivot.position.x,
        dz = camera.position.z - pivot.position.z
      const target = Math.atan2(dx, dz)
      if (!awake) entry.yaw = target
      if (amount === 1) entry.yaw = Math.atan2(sin(entry.yaw), cos(entry.yaw))
      const delta = target - entry.yaw
      entry.yaw += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 4))
      pivot.rotation.y = entry.yaw * amount
      part(amount)
      stir(amount, time + h)
    }
    awake = amount > 0
  }
}
