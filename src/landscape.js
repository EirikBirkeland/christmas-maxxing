import * as T from 'three'
import { V, ground, clearing, noise, block, snow, put, frost, PI, cos, sin, canvasMap } from './world.js'
let seed = 12567
function random(low, high) {
  seed = (seed * 16807) % 2147483647
  return low + ((high - low) * seed) / 2147483647
}

// Glacially fractured rock under a wind-scoured cap of snow. The cap
// follows the same surface so the layering remains visible from the hill.
const grit = canvasMap(512, (ctx, n) => {
  const img = ctx.createImageData(n, n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n
      const seam = v + 0.05 * noise.noise(u * 5, v * 6, 4) + u * 0.21
      const g =
        165 + 79 * noise.noise(7 * u, 33 * seam, 3) + 45 * noise.noise(42 * u, 127 * v, 7) + random(-27, 27)
      const lichen = 52 * Math.max(0, noise.noise(13 * u, 13 * v, 1))
      img.data.set([g + lichen, g + lichen, g - lichen, 255], 4 * (y * n + x))
    }
  }
  ctx.putImageData(img, 0, 0)
})
grit.colorSpace = T.SRGBColorSpace
grit.wrapS = grit.wrapT = T.MirroredRepeatWrapping
const gneiss = new T.MeshStandardMaterial({ map: grit, bumpMap: grit, bumpScale: 0.018, roughness: 0.955 })
function granite(variant) {
  const stone = new T.SphereGeometry(1, 22, 16)
  const points = stone.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i)
    const fracture = noise.noise(x * 1.9, y * 2.2 + variant, z * 2.1)
    const lip = 0.034 * noise.noise(x * 6, y * 8, z * 5)
    const r = 1 + 0.26 * fracture + lip
    const h = Math.min(y + 0.12 * fracture, 0.72 + 0.075 * z + 0.09 * x + 0.024 * fracture)
    points.setXYZ(i, x * r + 0.12 * h, h + lip, z * r)
  }
  stone.computeVertexNormals()
  const cap = stone.clone()
  const coating = cap.attributes.position
  for (let i = 0; i < coating.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i),
      y = points.getY(i)
    const slope = Math.min(1, Math.max(0, y + 0.12 * noise.noise(x * 7, variant, z * 7)))
    const scale = 0.71 + 0.348 * T.MathUtils.smoothstep(slope, 0.16, 0.62)
    coating.setXYZ(i, x * scale, y * 0.88 + 0.41 * slope, z * scale)
  }
  cap.computeVertexNormals()
  return { stone, cap }
}
const outcrops = [1, 2, 3].map(granite)
export function rock(x, y, z, w, depth = w, angle = random(-0.28, 0.28)) {
  const { stone, cap } = outcrops[Math.floor(random(0, 3))]
  const rotation = [0.05 * sin(x), random(0, PI * 2), angle]
  const pos = [x, y - 0.069, z]
  const size = [w, w * 0.78, depth]
  put(stone, gneiss, 0xacb2bf, pos, size, rotation)
  put(cap, snow, frost, pos, size, rotation)
}

// Pale birches interrupt the dark spires of the spruce. Each tree forks
// into a few heavy leaders, then fans out into fine, drooping winter whips.
const skin = canvasMap(512, (ctx, n) => {
  ctx.fillStyle = '#c5c0b3'
  ctx.fillRect(0, 0, n, n)
  for (let i = 0; i < 2300; i++) {
    const x = random(0, n),
      y = random(0, n)
    const w = random(2, 97),
      h = random(0.1, 1.35)
    ctx.fillStyle = i % 9 ? '#60594f36' : '#2a2926ae'
    ctx.fillRect(x, y, w, h)
    if (i % 9 === 0) {
      ctx.fillStyle = '#272422a8'
      ctx.fillRect(x + w * 0.2, y - 1, w * 0.46, random(1, 9))
    }
  }
})
skin.colorSpace = T.SRGBColorSpace
const bark = new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 0.006, roughness: 0.94 })
const stem = new T.CylinderGeometry(0.71, 1, 1, 10)
const tip = new T.CylinderGeometry(0.45, 1, 1, 4)
const up = V(0, 1, 0)
const twigs = new T.MeshLambertMaterial()
function branch(a, b, r) {
  const delta = b.clone().sub(a)
  const long = delta.length()
  const rotation = new T.Quaternion().setFromUnitVectors(up, delta.normalize())
  const center = a.clone().lerp(b, 0.5).toArray()
  const trunk = r > 0.026
  put(trunk ? stem : tip, trunk ? bark : twigs, trunk ? 0xece4d4 : 0x564039, center, [r, long, r], rotation)
  if (r > 0.009 && Math.abs(delta.y) < 0.89) {
    center[1] += r * 0.91
    put(tip, snow, frost, center, [r * 0.82, long, r * 0.73], rotation)
  }
}
function birch(x, z, h) {
  const lean = random(0, 6.28)
  const sway = random(0.03, 0.14)
  let base = V(x, ground(x, z) - 0.19, z)
  for (let tier = 0; tier < 11; tier++) {
    const t = tier / 11,
      y = h / 11
    const next = base
      .clone()
      .add(V(y * sway * cos(lean) + random(-0.048, 0.048), y, y * sway * sin(lean) + random(-0.061, 0.061)))
    branch(base, next, h * 0.015 * (1 - t * 0.96))
    if (tier > 1) {
      for (let side = 0; side < 2; side++) {
        const a = lean + tier * 2.39 + side * 2.7 + random(-0.23, 0.23)
        const length = h * random(0.2, 0.37) * (1 - 0.67 * t)
        let start = next
        for (let fork = 0; fork < 5; fork++) {
          const turn = a + random(-0.25, 0.25)
          const step = V(cos(turn), 0.49 + t * 0.83 + random(-0.36, 0.38), sin(turn)).multiplyScalar(
            length * 0.21,
          )
          const end = start.clone().add(step)
          branch(start, end, h * (0.0044 - fork * 0.00077) * (1 - t * 0.63))
          if (fork > 0)
            for (const sign of [-1, 1]) {
              let root = end
              const angle = turn + sign * random(0.46, 1.37)
              const reach = random(0.066, 0.148) * length
              for (let j = 0; j < 3; j++) {
                const off = V(
                  cos(angle),
                  0.6 + t * 0.47 - 0.64 * j + random(-0.19, 0.19),
                  sin(angle),
                ).multiplyScalar(reach)
                const top = root.clone().add(off)
                branch(root, top, h * (0.00139 - j * 0.00038))
                if (j === 1) {
                  const split = off.clone().multiplyScalar(0.92)
                  split.y += reach * 0.86
                  split.z += sign * reach * 0.4
                  branch(root, root.clone().add(split), h * 0.00067)
                }
                root = top
              }
            }
          start = end
        }
      }
    }
    base = next
  }
  block(x, z, h * 0.032, h * 0.032)
}
const straw = new T.MeshLambertMaterial({ side: T.DoubleSide })
function tuft() {
  const vertices = []
  for (let i = 0; i < 30; i++) {
    const x = random(-0.21, 0.21),
      z = random(-0.21, 0.21)
    const a = random(0, 2 * PI),
      dx = 0.017 * cos(a),
      dz = 0.017 * sin(a)
    const h = random(0.39, 1)
    vertices.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.6 + 0.09, h, z * 2.3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  return geo
}
const tussock = tuft()
export function margins() {
  for (const coords of [
    [-9.96, -0.62, 6.61],
    [-10.83, -0.19, 8.23],
    [-8.96, 9.68, 4.33],
    [-9.82, 13.34, 7.8],
    [9.85, 9.08, 6.37],
    [10.5, 9.17, 5.17],
    [12.76, -6.98, 7.7],
    [13.34, -7.32, 6.1],
    [-6.43, -9.75, 6.7],
    [0.72, -10.56, 5.4],
    [8.76, -11.45, 6.41],
    [19.82, 3.24, 6.3],
    [20.49, 3.06, 7.76],
    [17.81, 6.8, 3.8],
    [11.62, 22.28, 7.3],
    [11.13, 22.43, 6.2],
    [-8.8, 17.93, 5.1],
  ])
    birch(...coords)
  for (let i = 0; i < 33; i++) {
    const x = random(11.86, 23.5)
    const z = random(1.85, 6.7) * (i % 2 ? 1 : -1)
    const width = random(0.42, 1.21)
    if (Math.hypot(x - 19.9, z - 3.2) < 1.78 || Math.hypot(x - 17.8, z - 6.8) < 1.25) continue
    rock(x, ground(x, z), z, width, width * 0.86, -0.27)
    block(x, z, width * 1.52, width * 1.39)
  }
  for (let i = 0; i < 236; i++) {
    const a = random(0, 2 * PI),
      r = random(12.8, 23.91)
    const x = cos(a) * r,
      z = sin(a) * r
    if (clearing(x, z)) continue
    for (let j = 0; j < 6; j++) {
      const px = x + random(-0.76, 0.76),
        pz = z + random(-0.76, 0.76)
      const h = random(0.17, 0.51)
      put(
        tussock,
        straw,
        j % 3 ? 0x83613f : 0xc39b68,
        [px, ground(px, pz) - 0.07, pz],
        [h, h, h],
        [0, random(0, 6), 0],
      )
    }
  }
}
