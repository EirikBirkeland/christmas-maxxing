import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap, noise, box, orb, put, rod, PI, sin, cos, wood, gold } from './world.js'
import { variation, turned } from './interiorCraft.js'
import { fabric, blue, wool } from './interiorTextiles.js'

// Cut and fire the clay. Warm red faces, rough aggregate, worn corners.
const clay = canvasMap(512, (ctx, n) => {
  const pixels = ctx.createImageData(n, n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const blotch = noise.noise(x * 0.018, y * 0.024, 5)
      const speckle = noise.noise(x * 0.113, y * 0.175, 8)
      const v = 204 + blotch * 53 + speckle * 27 + variation(-15, 15)
      const inclusion = variation(0, 1) < 0.006 ? 42 : 0
      const i = 4 * (y * n + x)
      pixels.data[i] = v + inclusion
      pixels.data[i + 1] = v - 6 + inclusion
      pixels.data[i + 2] = v - 7 + inclusion
      pixels.data[i + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
})
clay.colorSpace = T.SRGBColorSpace
clay.anisotropy = 4
const brick = new T.MeshStandardMaterial({ map: clay, bumpMap: clay, bumpScale: 0.0023, roughness: 0.93 })
const bevel = new RoundedBoxGeometry(1, 1, 1, 2, 0.045)
const clayColors = [0x9f513d, 0xb87152, 0xc6805d, 0x903e2d, 0xb75f48, 0x984b37]
const iron = 0x231e20,
  goldLeaf = 0xc89755
function chimneyBreast() {
  // Flush mortar behind the brick joints, running bond with half bricks.
  box(4.218, 2.288, 1.5, 0.346, 1.471, 1.824, 0x937662, brick)
  box(4.305, 1.022, 1.5, 0.184, 1.105, 1.862, 0x281a17, brick)
  for (const side of [-1, 1]) box(4.022, 1.024, 1.5 + 0.807 * side, 0.688, 1.119, 0.271, 0x85675c, brick)
  for (let j = 0; j < 20; j++) {
    const half = j % 2 === 0
    const count = half ? 7 : 6
    const above = j >= 9
    for (let i = 0; i < count; i++) {
      if (j < 8 && i !== 0 && i !== count - 1) continue
      const end = half && (i === 0 || i === count - 1)
      const width = j < 8 ? 0.302 : end ? 0.141 : 0.302
      const outer = 1.5 + (i === 0 ? -1 : 1) * 0.786
      const z = j < 8 ? outer : end ? 1.5 + (i === 0 ? -1 : 1) * 0.864 : 1.5 + (i - (count - 1) * 0.5) * 0.315
      const color = clayColors[Math.floor(variation(0, clayColors.length))]
      put(
        bevel,
        brick,
        color,
        [above ? 4.207 : 3.988, 0.58 + j * 0.122, z],
        [above ? 0.36 : 0.678, variation(0.108, 0.115), width],
        [variation(-0.009, 0.009), 0, 0],
      )
    }
  }
  // Slab, projecting oak shelf and the moulded iron firebox.
  put(bevel, brick, 0x4b4543, [4.02, 0.443, 1.5], [1.33, 0.16, 2.2])
  box(4.02, 0.395, 1.5, 1.34, 0.037, 2.206, 0x251d1a)
  box(3.927, 1.678, 1.5, 0.872, 0.152, 2.237, 0x5b2e1d, wood)
  box(3.913, 1.734, 1.5, 0.906, 0.044, 2.277, 0x814428, wood)
  box(3.92, 1.618, 1.5, 0.814, 0.032, 2.171, 0xac6a37, wood)
  box(3.939, 1.593, 1.5, 0.782, 0.035, 2.109, 0x663217, wood)
  box(3.904, 1.455, 1.5, 0.551, 0.261, 1.315, iron)
  box(3.621, 1.448, 1.5, 0.026, 0.08, 1.355, 0x674332)
  for (const side of [-1, 1]) {
    const z = 1.5 + side * 0.61
    box(3.91, 0.961, z, 0.647, 0.868, 0.103, iron)
    box(3.58, 0.976, z, 0.052, 0.893, 0.137, iron)
    for (const d of [-0.047, 0.047]) rod([3.552, 0.54, z + d], [3.552, 1.425, z + d], 0.008, 0x9c744b, gold)
    for (const h of [0.585, 1.317, 1.374]) box(3.572, h, z, 0.083, 0.036, 0.17, 0x372626)
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5
      rod([3.546, 1.026, z], [3.546, 1.026 + 0.115 * cos(a), z + 0.043 * sin(a)], 0.007, goldLeaf, gold, true)
    }
  }
  box(3.572, 1.403, 1.5, 0.078, 0.079, 1.435, iron)
  for (let i = 0; i < 34; i++) {
    const z = 0.824 + i * 0.041
    orb(3.53, 1.407, z, 0.0092, goldLeaf, gold)
  }
}

// Stocking knitted around a curved last, tapering down from cuff to toe.
const sock = new T.PlaneGeometry(1, 1, 36, 42)
const path = new T.CatmullRomCurve3([
  new T.Vector3(0, 0, 0.041),
  new T.Vector3(0, -0.152, 0.025),
  new T.Vector3(-0.003, -0.319, 0.012),
  new T.Vector3(-0.005, -0.396, -0.017),
  new T.Vector3(0, -0.415, -0.126),
  new T.Vector3(0, -0.393, -0.216),
])
const { uv, position } = sock.attributes
for (let i = 0; i < position.count; i++) {
  const a = 2 * PI * uv.getX(i)
  const t = 1 - uv.getY(i)
  const point = path.getPointAt(t)
  const tangent = path.getTangentAt(t)
  const taper = Math.min(1, Math.sqrt(8 * (1 - t)))
  const radius = (0.091 + 0.014 * (1 - t) + 0.0016 * sin(68 * t + 6 * a)) * taper
  position.setXYZ(
    i,
    point.x + radius * sin(a) * 0.655,
    point.y + tangent.z * radius * cos(a),
    point.z - tangent.y * radius * cos(a),
  )
}
sock.computeVertexNormals()
const rubySock = fabric.clone()
const blueSock = blue.clone()
rubySock.side = blueSock.side = T.DoubleSide
const cuff = turned(
  [
    [0.085, 0],
    [0.112, 0.009],
    [0.118, 0.034],
    [0.117, 0.094],
    [0.108, 0.108],
    [0.099, 0.108],
    [0.098, 0.087],
    [0.097, 0.009],
  ],
  36,
)
export function stockings() {
  for (const z of [0.865, 1.488, 2.133]) {
    const y = 1.573 + (z < 1 ? 0.014 : z > 2 ? -0.011 : 0)
    put(sock, z === 1.488 ? blueSock : rubySock, 0xffffff, [3.433, y, z], [1, 1, 1])
    put(cuff, wool, 0xffefd1, [3.433, y - 0.044, z + 0.034], [0.72, 1, 1])
    for (let i = 0; i < 30; i++) {
      const a = (i * PI) / 15
      orb(3.433 + 0.081 * sin(a), y + 0.009, z + 0.034 + 0.111 * cos(a), 0.012, 0xffebce, wool, 0.045)
    }
    orb(3.383, y - 0.394, z - 0.17, 0.013, 0xe6bf87, gold)
  }
}
export { chimneyBreast }
