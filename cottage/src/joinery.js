import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glazing, snowCap } from './frostwork.js'
import { folds, linen } from './interiorCurtains.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, orb, noise, put, snow, frost, PI, cos, sin, gold, wood } from './world.js'

const range = (min, max) => min + (max - min) * T.MathUtils.seededRandom()
const ivory = 0xfff3d6
const brass = 0xc08637
const claret = 0x93152b
const slate = 0x213638
const bead = new RoundedBoxGeometry(0.054, 1, 0.049, 2, 0.011)

function casementLatch(point, panel, x, sill) {
  const at = (dx, dy, depth) => point(x + dx, sill + dy, -depth)
  panel(x, sill + 0.054, -0.163, 0.083, 0.012, 0.049, 0x695538, gold)
  for (const side of [-1, 1]) {
    orb(...at(side * 0.029, 0.061, 0.169), 0.005, brass, gold)
    rod(at(side * 0.012, 0.066, 0.151), at(side * 0.012, 0.066, 0.171), 0.009, brass, gold)
  }
  rod(at(-0.022, 0.067, 0.162), at(0.022, 0.067, 0.162), 0.005, slate, gold)
  rod(at(0, 0.067, 0.162), at(0, 0.082, 0.109), 0.007, brass, gold)
  rod(at(0, 0.082, 0.109), at(0, 0.082, 0.032), 0.007, brass, gold)
  rod(at(0, 0.082, 0.109), at(0.079, 0.109, 0.144), 0.007, brass, gold)
  orb(...at(0.079, 0.109, 0.144), 0.012, brass, gold)
}

export function windowDetails(point, panel, angle, u, width, base, height, cols) {
  const top = base + height,
    center = base + height / 2
  glazing(point, angle, u, width, base, height, cols)
  for (const side of [-1, 1]) {
    const edge = u + (side * width) / 2
    panel(edge + side * 0.048, center, 0.138, 0.032, height, 0.034, 0xd1c2a7)
    panel(edge - side * 0.053, center, 0.05, 0.03, height, 0.064, 0xe6dabe)
    panel(edge + side * 0.025, top, 0.164, 0.135, 0.135, 0.042, ivory)
    for (const y of [top, base]) orb(...point(edge + side * 0.025, y, 0.18), 0.027, brass, gold)
    for (const y of [base + 0.17, top - 0.17]) {
      rod(
        point(edge - side * 0.046, y - 0.06, 0.096),
        point(edge - side * 0.046, y + 0.06, 0.096),
        0.013,
        slate,
      )
    }
    put(
      folds[(side + 1) / 2],
      linen,
      0xffffff,
      point(edge, base - 0.095, 0),
      [1, height + 0.205, 1],
      [0, angle, 0],
    )
    const waist = base - 0.095 + 0.36 * (height + 0.205)
    for (const dy of [-0.013, 0, 0.013])
      rod(
        point(edge + side * 0.18, waist + dy, -0.334),
        point(edge - side * 0.1, waist + dy, -0.334),
        0.008,
        brass,
        gold,
      )
    rod(
      point(edge - side * 0.09, waist, -0.334),
      point(edge - side * 0.115, waist - 0.18, -0.334),
      0.006,
      brass,
      gold,
    )
    orb(...point(edge - side * 0.115, waist - 0.18, -0.334), 0.022, brass, gold, 0.048)
    orb(...point(edge + side * 0.31, top + 0.11, -0.255), 0.047, brass, gold)
    for (let i = 0; i < 6; i++) {
      const a = edge + side * (0.15 - 0.073 * i)
      rod(point(a, top + 0.135, -0.26), point(a, top + 0.07, -0.26), 0.014, claret)
    }
  }
  rod(
    point(u - width / 2 - 0.29, top + 0.11, -0.255),
    point(u + width / 2 + 0.29, top + 0.11, -0.255),
    0.018,
    brass,
    gold,
  )
  panel(u, top + 0.066, 0.138, width + 0.32, 0.035, 0.115, ivory)
  panel(u, base - 0.06, 0.133, width + 0.15, 0.031, 0.098, 0xd6c5a6)
  panel(u, base - 0.09, 0.116, width + 0.09, 0.037, 0.08, ivory)
  // The wooden Advent candle trays on the garden side shelter the inner sill.
  const tray = angle === 0
  if (tray) {
    snowCap(...point(u, base + 0.049, 0.216), width + 0.21, 0.047, 0.047, angle)
    if (base + 0.05 < 1.308) {
      for (const side of [-1, 1]) panel(u + 0.34 * side, base + 0.059, 0.117, 0.11, 0.021, 0.095, claret)
    }
  } else snowCap(...point(u, base + 0.068, 0.157), width + 0.21, 0.076, 0.092, angle)
  snowCap(...point(u, top + 0.085, 0.153), width + 0.29, 0.054, 0.083, angle)
  // Rounded fillets of putty bed the panes on both sides of the muntins.
  for (let i = 1; i < cols; i++) {
    const x = u + width * (i / cols - 0.5)
    put(bead, wood, 0xe8d8bc, point(x, center, 0), [1, height, 1], [0, angle, 0])
  }
  for (const dy of [1 / 3, 2 / 3]) {
    for (let i = 0; i < cols; i++) {
      const x = u + width * ((i + 0.5) / cols - 0.5)
      put(
        bead,
        wood,
        0xe6d6bb,
        point(x, base + height * dy, 0),
        [1, width / cols - 0.043, 1],
        [0, angle, PI / 2, 'YXZ'],
      )
    }
  }
  casementLatch(point, panel, u + width * (Math.floor(cols / 2) / cols - 0.5), base)
  for (let i = 0; i < width * 11; i++) {
    const x = i * 0.091 - width * 0.5
    const sheltered = tray && Math.abs(x) < 0.566
    orb(
      ...point(u + x, base + (sheltered ? 0.052 : 0.08), sheltered ? 0.21 : 0.166),
      0.097,
      frost,
      snow,
      range(0.02, 0.055) * (sheltered ? 0.46 : 1),
      sheltered ? 0.037 : 0.065,
    )
  }
}

// A continuous soft wind-packed snow blanket, rounded over every roof edge.
export function drift(x, y, z, width, depth, angle, thickness) {
  const geo = new RoundedBoxGeometry(width, thickness, depth, 4, thickness * 0.48)
  const p = geo.attributes.position
  // Subdivide the broad top plane for smooth variation.
  const top = new T.PlaneGeometry(
    width - thickness,
    depth - thickness,
    Math.ceil(width * 18),
    Math.ceil(depth * 18),
  )
  top.rotateX(-PI / 2)
  const grid = top.attributes.position
  for (let i = 0; i < grid.count; i++) {
    const a = grid.getX(i),
      b = grid.getZ(i)
    const edge = Math.min((width - thickness) / 2 - Math.abs(a), (depth - thickness) / 2 - Math.abs(b))
    const wind =
      0.089 +
      0.065 * noise.noise(a * 1.3, b * 0.85, 4) +
      0.022 * noise.noise(a * 3.5, b * 4, 8) +
      0.006 * noise.noise(a * 11, b * 11, 7)
    grid.setY(i, thickness / 2 - 0.005 + Math.min(1, edge / 0.44) * wind)
  }
  top.computeVertexNormals()
  for (const geometry of [geo, top]) put(geometry, snow, frost, [x, y, z], [1, 1, 1], [angle, 0, 0])
}

const glassIce = new T.MeshStandardMaterial({
  transparent: true,
  opacity: 0.72,
  roughness: 0.12,
  metalness: 0.15,
  depthWrite: false,
  emissive: 0x334867,
})
const spike = new T.LatheGeometry(
  [
    [0.005, 0],
    [0.12, 0.08],
    [0.34, 0.43],
    [0.35, 0.48],
    [0.44, 0.53],
    [0.59, 0.77],
    [0.66, 0.81],
    [0.7, 0.9],
    [1, 1],
  ].map(([x, y]) => new T.Vector2(x, y)),
  9,
)
export function icicles(left, right, y, z) {
  for (let x = left; x < right; x += range(0.025, 0.086)) {
    const strength = 0.6 + 0.26 * cos(x * 4.6) + 0.19 * sin(x * 11.9)
    const length = range(0.07, 0.51) * strength
    const r = 0.008 + length * 0.062
    const d = z + range(-0.018, 0.018)
    put(spike, glassIce, 0xc9f3ff, [x, y - length, d], [r, length, r], [0, x, 0.015 * sin(33 * x)])
    if (length > 0.25) orb(x, y - length + 0.003, d, 0.005, 0xffedcb, gold, 0.009)
  }
}

const doorPaint = new T.MeshStandardMaterial({
  color: 0x275447,
  roughness: 0.47,
  bumpMap: wood.map,
  bumpScale: 0.00044,
})
const raisedPaint = new T.MeshStandardMaterial({ color: 0x427964, roughness: 0.48 })
const recess = new T.MeshStandardMaterial({ color: 0x0f3025 })
const knob = new T.MeshStandardMaterial({ color: 0xd9a954, metalness: 0.58, roughness: 0.28 })
export function doorPanels(pivot, width, height, pocket = false) {
  function piece(shape, mat, x, y, z) {
    const mesh = new T.Mesh(shape, mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    pivot.add(mesh)
    return mesh
  }
  const center = width / 2
  heart(pivot, center, 1.46)
  piece(new RoundedBoxGeometry(width, height - 0.02, 0.08, 2, 0.007), doorPaint, center, height / 2, 0)
  const handle = new T.LatheGeometry(
    [
      [0.058, 0],
      [0.058, 0.01],
      [0.021, 0.016],
      [0.019, 0.05],
      [0.045, 0.065],
      [0.047, 0.085],
      [0.031, 0.105],
      [0, 0.11],
    ].map(([x, y]) => new T.Vector2(x, y)),
    20,
  )
  for (const side of [-1, 1]) {
    for (const row of [0.24, 0.74])
      for (const col of [0.29, 0.71]) {
        const w = width * 0.35,
          h = height * 0.41
        piece(new RoundedBoxGeometry(w, h, 0.018, 1, 0.008), recess, col * width, row * height, side * 0.035)
        piece(
          new RoundedBoxGeometry(w - 0.012, h - 0.012, 0.046, 1, 0.016),
          raisedPaint,
          col * width,
          row * height,
          side * 0.036,
        )
        piece(
          new RoundedBoxGeometry(w - 0.06, h - 0.06, 0.048, 2, 0.021),
          doorPaint,
          col * width,
          row * height,
          side * 0.047,
        )
      }
    if (pocket) {
      // Recessed finger cups on both faces fit the pocket in the wall.
      piece(new RoundedBoxGeometry(0.065, 0.164, 0.021, 3, 0.01), knob, 0.053, 1, side * 0.041)
      piece(new RoundedBoxGeometry(0.045, 0.125, 0.014, 3, 0.007), recess, 0.053, 1, side * 0.05)
      piece(new RoundedBoxGeometry(0.009, 0.106, 0.018, 2, 0.004), knob, 0.034, 1, side * 0.055)
      continue
    }
    piece(new RoundedBoxGeometry(0.088, 0.284, 0.021, 3, 0.01), knob, width - 0.103, 1, side * 0.041)
    piece(handle, knob, width - 0.103, 1.052, side * 0.052).rotation.x = (side * PI) / 2
    piece(new T.SphereGeometry(0.011, 10, 6), recess, width - 0.103, 0.938, side * 0.051)
    // Escutcheon, countersunk screws and drip moulding at the bottom.
    for (const y of [0.884, 1.115]) {
      piece(new T.CylinderGeometry(0.006, 0.006, 0.008, 9), knob, width - 0.103, y, side * 0.053).rotation.x =
        PI / 2
      piece(new T.BoxGeometry(0.008, 0.0017, 0.002), recess, width - 0.103, y, side * 0.057)
    }
    piece(new T.BoxGeometry(0.006, 0.02, 0.003), recess, width - 0.103, 0.926, side * 0.054)
    piece(
      new RoundedBoxGeometry(width - 0.088, 0.045, 0.049, 2, 0.006),
      raisedPaint,
      center,
      0.065,
      side * 0.051,
    )
    for (const y of [0.27, 1, 1.87])
      piece(new T.CylinderGeometry(0.016, 0.016, 0.135, 16), knob, 0.006, y, side * 0.045)
  }
  assembleDoor(pivot)
}

export function trim(shedZ) {
  // Gable fascia with carved fretwork, scalloped drip edge and nail heads.
  for (const side of [-1, 1]) {
    for (const direction of [-1, 1]) {
      const angle = direction * Math.atan(0.85)
      const x = side * 4.868
      box(x, 4.645, 1.87 * direction, 0.115, 0.125, 5, 0xe5dccb, wood, [angle, 0, 0])
      box(x, 4.573, 1.87 * direction, 0.125, 0.028, 4.96, ivory, wood, [angle, 0, 0])
      for (let i = 0; i < 27; i++) {
        const z = (i + 0.5) * 0.136
        const y = 6.17 - 0.85 * z
        orb(x, y, z * direction, 0.055, ivory, wood, 0.104, 0.105)
        rod([x, y, z * direction], [x + side * 0.065, y, z * direction], 0.029, 0x543323)
      }
    }
    for (const x of [-4.48, 4.48]) {
      box(x, 1.698, side * 3.416, 0.206, 2.691, 0.07, ivory, wood)
      box(x * 1.024, 1.698, side * 3.334, 0.065, 2.69, 0.217, ivory, wood)
      for (const y of [0.45, 1.2, 1.95, 2.7]) orb(x, y, side * 3.452, 0.008, slate)
    }
    // Mortared chimney in alternating courses
    for (let i = 0; i < 10; i++) {
      const y = 6.34 + 0.092 * i
      for (let j = 0; j < 3; j++) {
        const u = (j - 1) * 0.226
        box(-1.05 + u, y, -0.35 + side * 0.35, 0.218, 0.084, 0.022, i % 2 ? 0x744036 : 0x8d4c3d)
        box(-1.05 + side * 0.34, y, -0.35 + u, 0.024, 0.084, 0.218, j % 2 ? 0x864634 : 0x9d5441)
      }
    }
  }
  // Vertical board and batten, corner posts and snow along the woodshed plinth.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = 7.27 + i * 0.159
      const z = shedZ + side * 2.012
      box(x, 1.18, z, 0.155, 2.17, 0.036, i % 3 === 0 ? 0x827767 : 0x918678, wood)
      box(x - 0.079, 1.18, z, 0.036, 2.17, 0.072, 0x706858, wood)
    }
    box(8.7, 2.18, shedZ + side * 2.052, 3.22, 0.13, 0.085, slate, wood)
    box(8.7, 0.185, shedZ + side * 2.05, 3.15, 0.17, 0.096, slate, wood)
    for (const x of [7.17, 10.23]) {
      box(x, 1.129, shedZ + side * 2.014, 0.138, 2.26, 0.138, 0x918778, wood)
      box(x, 2.44, shedZ + side * 1.101, 0.145, 0.21, 2.29, slate, wood, [side * 0.324, 0, 0])
    }
  }
  for (const side of [-1, 1]) {
    const x = 8.7 + side * 1.51
    for (let i = 0; i < 24; i++) {
      const offset = (i - 11.5) / 6
      const h = 2.83 - 0.325 * Math.abs(offset)
      box(x, h / 2, shedZ + offset, 0.046, h, 0.162, i % 3 ? 0x857d70 : 0x948a79, wood)
      box(x + side * 0.025, h / 2, shedZ + offset - 0.081, 0.037, h, 0.029, 0x726959, wood)
    }
  }
  // Small ledged plank door on the gable facing the cottage.
  const iron = 0x282725
  box(7.125, 1.028, shedZ, 0.054, 1.926, 1.028, 0x282620, wood)
  for (let i = -3; i <= 3; i++)
    box(7.085, 1.018, shedZ + i * 0.126, 0.036, 1.779, 0.122, i % 2 ? 0x5c6158 : 0x66685e, wood)
  for (const side of [-1, 1]) {
    box(7.073, 1.023, shedZ + side * 0.49, 0.092, 1.85, 0.077, 0xa49884, wood)
    const y = 1.016 + side * 0.613
    box(7.047, y, shedZ - 0.293, 0.025, 0.048, 0.396, iron)
    rod([7.021, y - 0.055, shedZ - 0.45], [7.021, y + 0.055, shedZ - 0.45], 0.016, iron)
    for (const z of [-0.369, -0.253, -0.147]) orb(7.033, y, shedZ + z, 0.01, 0x615d54)
  }
  box(7.062, 1.965, shedZ, 0.118, 0.102, 1.14, 0xa49884, wood)
  box(7.014, 2.027, shedZ, 0.122, 0.03, 1.136, frost, snow)
  box(7.039, 1, shedZ + 0.346, 0.052, 0.128, 0.046, iron)
  rod([7.022, 1, shedZ + 0.346], [6.99, 1, shedZ + 0.346], 0.013, iron)
  rod([6.99, 1, shedZ + 0.346], [6.99, 1, shedZ + 0.23], 0.014, iron)
  box(7.013, 0.083, shedZ, 0.345, 0.124, 1.16, 0x675e52, wood)
}
const jacket = new RoundedBoxGeometry(0.22, 0.82, 0.341, 4, 0.073)
export function coat(z, tint) {
  put(jacket, linenCoat, tint, [2.061, 1.552, z], [1, 1, 1])
  for (const side of [-1, 1]) {
    const shoulder = [2.09, 1.87, z + side * 0.127]
    const elbow = [2.17, 1.55, z + side * 0.164]
    const cuff = [2.234, 1.286, z + side * 0.127]
    rod(shoulder, elbow, 0.065, tint, linenCoat)
    rod(elbow, cuff, 0.062, tint, linenCoat)
    orb(...shoulder, 0.069, tint, linenCoat)
    orb(...elbow, 0.066, tint, linenCoat)
    rod(cuff, [2.241, 1.254, z + side * 0.126], 0.061, slate)
    box(2.17, 1.41, z + side * 0.082, 0.018, 0.135, 0.096, tint, linenCoat)
    box(2.18, 1.46, z + side * 0.082, 0.018, 0.034, 0.099, tint, linenCoat)
  }
  orb(2.047, 1.956, z, 0.127, tint, linenCoat, 0.092, 0.158)
  for (let i = 0; i < 35; i++) {
    const t = i * 0.092
    orb(2.134, 1.914 + 0.084 * sin(t), z + 0.136 * cos(t), range(0.026, 0.037), 0xe9d6b2)
  }
  box(2.172, 1.554, z, 0.009, 0.682, 0.015, slate)
  for (let i = 0; i < 6; i++) orb(2.18, 1.263 + i * 0.12, z, 0.012, brass, gold)
}
const linenCoat = new T.MeshStandardMaterial({ roughness: 1, bumpScale: 0.001, bumpMap: linen.map })

// Flettet julekurv. Two semicircular handles of paper interlace in a diamond.
function heart(pivot, x, y) {
  const red = new T.MeshStandardMaterial({ color: 0xbc1228, roughness: 0.55 })
  const cream = new T.MeshStandardMaterial({ color: 0xffe4af, roughness: 0.68 })
  const group = new T.Group()
  group.position.set(x, y, 0.114)
  group.rotation.z = PI / 4
  pivot.add(group)
  const cell = new T.BoxGeometry(0.058, 0.058, 0.005)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const patch = new T.Mesh(cell, (i + j) % 2 ? cream : red)
      patch.position.set((i - 1.5) * 0.057, (j - 1.5) * 0.057, ((i + j) % 2) * 0.002)
      group.add(patch)
    }
  for (const side of [0, 1]) {
    const top = new T.Mesh(new T.CircleGeometry(0.114, 32, 0, PI), side ? red : cream)
    top.rotation.z = (-side * PI) / 2
    top.position.set(0.114 * side, 0.114 * (1 - side), 0)
    group.add(top)
  }
  const loop = new T.Mesh(new T.TorusGeometry(0.098, 0.005, 6, 48), gold)
  loop.position.set(x, y + 0.209, 0.105)
  pivot.add(loop)
  const stud = new T.Mesh(new T.SphereGeometry(0.017, 16, 12), gold)
  stud.position.set(x, y + 0.298, 0.103)
  pivot.add(stud)
}

// The handle, hinges and woven ornament all move with the leaf. Collapse the
// static parts of each finish in pivot coordinates instead of submitting each
// of the paper squares and each panel individually on every frame.
export function assembleDoor(pivot) {
  pivot.updateMatrixWorld(true)
  const inverse = pivot.matrixWorld.clone().invert()
  const parts = new Map()
  pivot.traverse((part) => {
    if (!part.isMesh || part.material.transparent) return
    const finish = part.material.metalness > 0.2 ? knob : part.material === recess ? recess : doorPaint
    const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone()
    geo.applyMatrix4(inverse.clone().multiply(part.matrixWorld))
    const color = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < color.length; i += 3) part.material.color.toArray(color, i)
    geo.setAttribute('color', new T.BufferAttribute(color, 3))
    if (!parts.has(finish)) parts.set(finish, [])
    parts.get(finish).push(geo)
  })
  for (const child of [...pivot.children]) {
    if (child.isMesh && child.material.transparent) continue
    pivot.remove(child)
  }
  for (const [finish, geometries] of parts) {
    const mat = finish.clone()
    mat.color.setHex(0xffffff)
    mat.vertexColors = true
    const body = new T.Mesh(mergeGeometries(geometries), mat)
    body.castShadow = body.receiveShadow = true
    pivot.add(body)
  }
}
