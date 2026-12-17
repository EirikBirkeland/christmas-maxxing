import * as T from 'three'
import { PI, sin, cos } from './world.js'
import { mischief } from './spell.js'
import { turned, variation } from './interiorCraft.js'

// Dimensions here are millimetres. All four units share one rotating root.
// Only the valve gear and spokes need new instance transforms each frame.
const walnut = 0x6a2e12
const coal = 0x19181c,
  steel = 0x727276,
  brass = 0xf2b547,
  gilt = 0xffdf8c
const green = 0x075440,
  red = 0xa70e18,
  ivory = 0xeabe79,
  slate = 0x253441
const enamel = new T.MeshStandardMaterial({ roughness: 0.29, metalness: 0.25 })
enamel.userData.indoor = true
const lit = new T.MeshBasicMaterial()
const amber = new T.Color(3.9, 1.68, 0.38)
const light = new T.Color(6.3, 3.64, 1.41)
const tail = new T.Color(5.9, 0.085, 0.011)
const cube = new T.BoxGeometry()
const drum = new T.CylinderGeometry(1, 1, 1, 18)
const dome = new T.SphereGeometry(1, 14, 9)
const lump = new T.DodecahedronGeometry(1, 0)
const tire = new T.TorusGeometry(0.88, 0.12, 7, 32)
const chimney = turned([
  [14, 0],
  [15, 4],
  [11, 6],
  [11, 29],
  [18, 51],
  [21, 54],
  [21, 61],
  [16, 61],
  [14, 55],
  [6, 27],
  [0, 26],
])
const bell = turned([
  [11, 0],
  [12, 3],
  [8, 6],
  [7, 11],
  [6, 16],
  [4, 19],
  [0, 20],
])
const horizontal = [0, 0, PI / 2],
  wheel = [PI / 2, 0, 0]

function rollingStock(root) {
  const batches = new Map()
  const unit = new T.Object3D(),
    part = new T.Object3D()
  let chassisRadius
  function coach(angle, radius) {
    chassisRadius = radius
    unit.rotation.y = angle
    unit.position.set(radius * sin(angle), 0, radius * cos(angle))
    unit.updateMatrix()
  }
  function add(shape, pos, scale, color, rotation = [0, 0, 0], material = enamel, animate = null) {
    if (!batches.has(shape)) batches.set(shape, new Map())
    const group = batches.get(shape)
    if (!group.has(material)) group.set(material, [])
    part.position.fromArray(pos)
    part.rotation.set(...rotation)
    part.scale.fromArray(scale)
    part.updateMatrix()
    group.get(material).push({ unit: unit.matrix.clone(), part: part.matrix.clone(), color, animate })
  }
  function slab(x, y, z, w, h, d, c, rotation, material) {
    add(cube, [x, y, z], [w, h, d], c, rotation, material)
  }
  function pipe(x, y, z, r, h, c, rotation, material) {
    add(drum, [x, y, z], [r, h, r], c, rotation, material)
  }
  function ball(x, y, z, r, c, mat = enamel) {
    add(dome, [x, y, z], [r, r, r], c, undefined, mat)
  }

  function axle(x, r, driver = false) {
    const y = 22 + r
    // The body spans the chord. Keep the flanges over the curving rails.
    const offset = Math.sqrt(1001 ** 2 - x * x) - chassisRadius
    pipe(x, y, offset, 3, 85, coal, wheel)
    for (const s of [-1, 1]) {
      pipe(x, y, offset + 39 * s, r, 9, coal, wheel)
      add(tire, [x, y, offset + 44 * s], [r, r, 14], steel)
      pipe(x, y, offset + 45 * s, 6.1, 7, brass, wheel)
      const pin = driver ? red : 0x85562f
      for (let k = 0; k < 6; k++) {
        const a = (k * PI) / 6
        add(
          cube,
          [x, y, offset + 44.6 * s],
          [r * 1.65, driver ? 3.1 : 2.6, 1.7],
          pin,
          undefined,
          enamel,
          (pose, distance) => {
            pose.rotation.z = a - distance / r
          },
        )
      }
      if (driver) {
        add(drum, [x, y, 51 * s], [3.8, 14, 3.8], brass, wheel, enamel, (pose, distance) => {
          const a = (s < 0 ? PI / 2 : 0) - distance / r
          pose.position.set(x + 16 * cos(a), y + 16 * sin(a), 51 * s)
        })
      }
    }
  }
  function valveGear(s) {
    // The two sides have a quarter turn of offset. The short diagonal
    // link ends in a crosshead constrained to the cylinder centre line.
    const z = s * 56
    add(cube, [-39, 53, z], [145, 6.4, 3.5], steel, undefined, enamel, (pose, distance) => {
      const a = (s < 0 ? PI / 2 : 0) - distance / 31
      pose.position.set(-39 + 16 * cos(a), 53 + 16 * sin(a), z)
    })
    add(cube, [60, 53, z + 3 * s], [80, 5, 3], gilt, undefined, enamel, (pose, distance) => {
      const a = (s < 0 ? PI / 2 : 0) - distance / 31
      const dy = 16 * sin(a)
      const angle = Math.asin(-dy / 80)
      pose.position.set(28 + 16 * cos(a) + 40 * cos(angle), 53 + dy / 2, z + 3 * s)
      pose.rotation.z = angle
    })
    pipe(120, 53, z, 12, 41, coal, horizontal)
    pipe(94, 53, z + 3 * s, 2.1, 38, steel, horizontal)
    for (const x of [99, 140]) pipe(x, 53, z, 12.4, 4, brass, horizontal)
  }

  function frame(length, paint) {
    slab(0, 77, 0, length, 14, 109, paint)
    slab(0, 83, 0, length + 3, 3, 113, brass)
    slab(0, 66, 0, length - 20, 12, 66, coal)
    for (const s of [-1, 1]) {
      const edge = s * length * 0.5
      slab(edge, 69, 0, 6, 23, 111, red)
      for (const sign of [-1, 1]) {
        pipe(edge + s * 5, 68, 36 * sign, 4, 11, coal, horizontal)
        pipe(edge + s * 11, 68, 36 * sign, 8, 3, steel, horizontal)
      }
      slab(edge, 60, 0, 43, 4, 7, coal)
    }
  }
  function roof(x, y, w) {
    for (let i = -6; i <= 6; i++) {
      const z = i * 9.2
      slab(x, y - 0.0038 * z * z, z, w, 5.2, 10.5, slate, [0.0076 * z, 0, 0])
    }
    for (const side of [-1, 1]) slab(x, y - 13, side * 59, w + 1, 3, 4, brass)
  }
  function wreath(x, y, z, size) {
    for (let i = 0; i < 18; i++) {
      const a = (2 * PI * i) / 18
      add(
        lump,
        [x + size * cos(a), y + size * sin(a), z],
        [size * 0.31, size * 0.34, 3],
        i % 2 ? 0x126135 : 0x194224,
      )
      if (i % 3 === 1) ball(x + size * cos(a), y + size * sin(a), z + 3, 1.6, i % 2 ? red : gilt)
    }
    for (const s of [-1, 1]) slab(x + s * 3, y - size, z + 4, 6, 4, 3, red, [0, 0, s * 0.29])
    ball(x, y - size, z + 6, 1.75, gilt)
  }

  // Brass-banded boiler, pressure dome, whistle and snowplough.
  function locomotive() {
    coach(0, 994)
    frame(314, green)
    for (const x of [-106, -39, 28]) axle(x, 31, true)
    axle(94, 20)
    for (const s of [-1, 1]) {
      valveGear(s)
      pipe(29, 132, s * 49, 1.8, 202, brass, horizontal)
      for (const x of [-62, 1, 58, 122]) pipe(x, 132, s * 45, 2.5, 13, brass, wheel)
      for (const u of [-47, -7, 35, 82]) for (let j = 0; j < 3; j++) ball(u + 4 * j, 108, s * 39, 1.1, brass)
      slab(165, 49, 27 * s, 6, 24, 58, red, [-0.09 * s, 0.38 * s, -0.25])
      for (let k = 1; k <= 5; k++) slab(177 - 4 * k, 49, k * 10 * s, 3, 21, 3, ivory, [0, 0.38 * s, -0.25])
    }
    pipe(36, 128, 0, 44, 214, green, horizontal)
    pipe(123, 128, 0, 45, 45, coal, horizontal)
    for (const x of [-63, -31, 12, 61, 99, 144]) pipe(x, 128, 0, 45.5, 4, brass, horizontal)
    pipe(147, 128, 0, 39, 8, coal, horizontal)
    pipe(152, 128, 0, 27, 5, steel, horizontal)
    pipe(155, 128, 0, 20, 5, brass, horizontal)
    pipe(158, 128, 0, 14, 5, coal, horizontal)
    for (let i = 0; i < 14; i++) ball(151, 128 + 33 * cos(i * 0.449), 33 * sin(i * 0.449), 1.8, brass)
    pipe(146, 178, 0, 15, 22, brass, horizontal)
    pipe(158, 178, 0, 11, 4, light, horizontal, lit)
    slab(144, 165, 0, 7, 12, 11, coal)
    add(chimney, [104, 170, 0], [1, 1, 1], coal)
    pipe(104, 224, 0, 21.3, 4, brass)
    pipe(104, 178, 0, 13.5, 4, brass)
    pipe(-9, 175, 0, 16, 22, brass)
    ball(-9, 186, 0, 16, brass)
    pipe(-42, 185, -7, 3, 33, gilt)
    pipe(-42, 200, -7, 5, 8, brass)
    add(bell, [43, 177, 0], [1, 1, 1], brass)
    pipe(43, 196, 0, 2.5, 32, coal, wheel)
    for (const s of [-1, 1]) pipe(43, 181, s * 14, 2.5, 32, coal)

    // Cab with clerestory roof, divided windows, side ladders and holly.
    slab(-112, 141, 0, 89, 115, 102, red)
    roof(-113, 211, 110)
    for (const s of [-1, 1]) {
      for (const u of [-132, -93]) {
        slab(u, 161, s * 52, 33, 49, 4, brass)
        slab(u, 161, s * 54, 27, 43, 2, amber, undefined, lit)
        slab(u, 171, s * 56, 27, 2, 2, walnut)
      }
      // The silhouette of the driver under a peaked cap.
      ball(-129, 155, 55 * s, 7.3, 0x533732)
      pipe(-129, 162, 55 * s, 8, 4, slate)
      slab(-125, 160, 56 * s, 15, 2, 6, slate)
      slab(-131, 142, 55 * s, 16, 12, 5, slate)
      for (const y of [93, 124, 191]) slab(-112, y, s * 52, 89, 2, 3, gilt)
      for (let i = 0; i < 3; i++) slab(-144, 42 + i * 12, s * 51, 21, 3, 14, steel)
      for (const u of [-154, -134]) pipe(u, 61, s * 48, 1.4, 39, brass)
      for (let k = 0; k < 6; k++) ball(-148 + 14 * k, 98, 53 * s, 1.37, brass)
    }
    for (const s of [-1, 1]) {
      slab(-151, 138, 54 * s, 2, 96, 2, gilt)
      slab(-73, 138, 54 * s, 2, 96, 2, gilt)
    }
    wreath(-113, 109, 54, 12)
  }

  function tender() {
    coach(-0.298, 998)
    frame(205, red)
    for (const x of [-62, 62]) axle(x, 21)
    slab(0, 111, 0, 195, 56, 102, green)
    for (const s of [-1, 1]) {
      for (const y of [88, 131]) slab(0, y, 52 * s, 194, 2.5, 3, brass)
      for (const u of [-91, -52, 52, 91]) slab(u, 110, s * 52, 3, 42, 3, brass)
    }
    for (const s of [-1, 1]) {
      for (const end of [-1, 1]) slab(98 * end, 110, s * 29, 2, 54, 43, green)
    }
    for (let i = 0; i < 71; i++) {
      const x = variation(-79, 79),
        z = variation(-35, 35)
      add(lump, [x, 144 + variation(-5, 10), z], [12, 8, 11], i % 2 ? slate : coal, [i, 2 * i, 0])
    }
    wreath(0, 109, 55, 15)
    for (const x of [-59, 4, 62]) {
      const h = variation(31, 51)
      slab(x, 152 + h / 2, 7, 48, h, 52, x === 4 ? red : ivory)
      slab(x, 152 + h / 2, 7, 7, h + 2, 53, x === 4 ? gilt : red)
      slab(x, 152 + h / 2, 7, 49, h + 3, 6, x === 4 ? gilt : red)
      for (const s of [-1, 1]) slab(x + 6 * s, 155 + h, 7, 13, 6, 4, red, [0, 0, s * 0.31])
    }
  }
  function passenger(angle, paint, last = false) {
    coach(angle, 994)
    frame(298, paint)
    for (const x of [-101, 101]) axle(x, 22)
    slab(0, 56, 0, 92, 24, 75, coal)
    slab(0, 135, 0, 278, 103, 101, paint)
    roof(0, 199, 302)
    slab(0, 206, 0, 193, 12, 46, slate)
    for (let vent = -2; vent <= 2; vent++) {
      pipe(vent * 41, 213, 0, 5, 6, coal)
      pipe(vent * 41, 217, 0, 8, 3, steel)
    }
    for (const s of [-1, 1]) {
      for (const y of [93, 124, 182]) slab(0, y, 51 * s, 279, 2, 3, gilt)
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 38
        slab(x, 153, 52 * s, 33, 44, 3, brass)
        slab(x, 153, 54 * s, 28, 39, 1, amber, undefined, lit)
        slab(x, 163, 55 * s, 30, 2, 1, coal)
        slab(x, 153, 55 * s, 1.6, 41, 1, coal)
        for (const side of [-1, 1]) slab(x + side * 11, 153, 56 * s, 3, 37, 1, red)
        if ((i + (last ? 1 : 0)) % 3 === 1) {
          const silhouette = last ? 0x331d1a : 0x152932
          ball(x + 4, 149, s * 55, 5.4, silhouette)
          slab(x + 4, 138, s * 55, 11, 9, 4, silhouette)
          if (i % 2) slab(x + 4, 154, s * 55, 14, 2, 4, silhouette)
        }
        const pattern = i % 2 === 0 ? gilt : brass
        slab(x, 110, 51 * s, 23, 12, 2, pattern)
        slab(x, 110, 53 * s, 20, 10, 2, paint)
        ball(x, 110, 54 * s, 2.3, gilt)
      }
      for (const u of [-141, 141]) {
        slab(u, 67, s * 48, 24, 4, 22, steel)
        pipe(u, 102, s * 52, 1.7, 66, brass)
      }
      for (let i = -24; i <= 24; i++) {
        const y = 115 - 12 * Math.abs(cos((i * PI) / 16))
        add(lump, [5.4 * i, y, 55 * s], [4.3, 3.7, 3.9], i % 2 ? 0x225821 : 0x163e27)
        if (i % 4 === 0) ball(5.4 * i, y, 60 * s, 2.3, i % 3 ? amber : tail, lit)
      }
      if (last) {
        pipe(-144, 105, s * 36, 8, 11, brass, horizontal)
        pipe(-151, 105, s * 36, 6, 4, tail, horizontal, lit)
      }
    }
  }

  locomotive()
  tender()
  passenger(-0.585, red)
  passenger(-0.921, green, true)
  const moving = []
  const animatedBuffers = []
  for (const [shape, group] of batches) {
    for (const [material, items] of group) {
      const mesh = new T.InstancedMesh(shape, material, items.length)
      mesh.scale.setScalar(0.001)
      items.forEach((item, index) => {
        const matrix = new T.Matrix4().multiplyMatrices(item.unit, item.part)
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index, new T.Color(item.color))
        if (item.animate) {
          const pose = new T.Object3D()
          item.part.decompose(pose.position, pose.quaternion, pose.scale)
          moving.push((distance) => {
            item.animate(pose, distance)
            pose.updateMatrix()
            mesh.setMatrixAt(index, matrix.multiplyMatrices(item.unit, pose.matrix))
          })
        }
      })
      if (items.some((item) => item.animate)) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        animatedBuffers.push(mesh.instanceMatrix)
      }
      root.add(mesh)
    }
  }
  batches.clear()
  return (angle) => {
    const distance = angle * 1001
    for (const update of moving) update(distance)
    for (const buffer of animatedBuffers) buffer.needsUpdate = true
    lit.color.setRGB(1 - 0.33 * mischief.value, 1 - 0.22 * mischief.value, 1 + 0.08 * mischief.value)
  }
}
export { rollingStock }
