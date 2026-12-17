import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap, PI, V, sin, cos } from './world.js'

// Barbs rise from an off-centre rachis at an acute angle. Vary their spacing
// and direction along the vane and break the outer edge into fine fingers.
let state = 1238
const random = () => (state = (state * 16807) % 2147483647) / 2147483647
const vaneMap = canvasMap(512, (ctx, n) => {
  const image = ctx.createImageData(n, n)
  for (let j = 0; j < n; j++) {
    const t = j / n
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 2 - 1
      const w = Math.abs(u)
      const cut = t - 0.102 * w - 0.018 * w * w + 0.0016 * sin(u * 19 + t * 34) + 0.017 * sin(t * 11)
      const barb = sin(790 * cut + 2.6 * sin(cut * 193)) * 0.5 + 0.5
      const split = Math.pow(0.5 + 0.5 * cos(213 * cut + 0.7 * sin(38 * t)), 22)
      const shaft = Math.exp(-Math.abs(u) * 70)
      const pigment = 216 + barb * 34 - random() * 20 + shaft * 35 - 26 * split * w
      const edge = T.MathUtils.smoothstep(w, 0.81, 0.99)
      const offset = (i + j * n) * 4
      image.data[offset] = pigment
      image.data[offset + 1] = pigment
      image.data[offset + 2] = pigment
      image.data[offset + 3] = 255 * (1 - edge * (split * 0.91 + 0.58 * (1 - barb)))
    }
  }
  ctx.putImageData(image, 0, 0)
})
vaneMap.anisotropy = 8
export const vanes = new T.MeshStandardMaterial({
  map: vaneMap,
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.69,
  alphaTest: 0.45,
})

// Model a feather by sweeping a tapered cross section on a curved centreline.
// Distal flight feathers are longer and narrower than the coverts that lap them.
export function quill(path, normal, width, pigment, bar, camber) {
  const curve = new T.CatmullRomCurve3(path.map((p) => V(...p)))
  const shape = new T.BufferGeometry()
  const vertices = [],
    colors = [],
    tex = [],
    index = []
  const sections = [-1, -0.903, -0.61, -0.2, -0.029, 0, 0.029, 0.2, 0.61, 0.903, 1]
  const count = sections.length
  const axis = V(...normal).normalize()
  const dark = new T.Color(pigment)
  const pale = new T.Color(0xebece6)
  const variation = 0.86 + random() * 0.24
  const slit = 0.73 + random() * 0.16
  const notch = random() > 0.5 ? 1 : -1
  const segments = 30
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const center = curve.getPoint(t)
    const forward = curve.getTangent(t)
    const cross = axis.clone().cross(forward).normalize()
    const outward = forward.clone().cross(cross).normalize()
    const half = width * (0.45 + 0.55 * Math.min(1, t * 3)) * Math.pow(Math.max(0.001, 1 - t ** 5), 0.49)
    for (let k = 0; k < count; k++) {
      const u = sections[k],
        w = Math.abs(u)
      const gap = notch === Math.sign(u) && Math.abs(t - slit) < 0.017 ? 0.17 : 0
      const point = center
        .clone()
        .addScaledVector(cross, u * half * (1 + 0.133 * u - gap * w))
        .addScaledVector(outward, camber * (1 - w * w) * sin(t * PI * 0.98))
        .addScaledVector(forward, -0.52 * w * w)
      vertices.push(...point.toArray())
      const axisShade = Math.exp(-53 * w) * 1.04
      const border = T.MathUtils.smoothstep(w, 0.82, 1)
      const light = (0.73 + 0.34 * t + axisShade + 0.69 * border) * variation
      const tint = dark.clone()
      if (bar) tint.lerp(pale, T.MathUtils.smoothstep(t + 0.028 * u, 0.72, 0.813))
      tint.multiplyScalar(light)
      colors.push(...tint.toArray())
      tex.push(0.5 + 0.5 * u, t)
      if (k * i) {
        const n = i * count + k
        index.push(n - count - 1, n - 1, n, n - count - 1, n, n - count)
      }
    }
  }
  // Add a broken fringe over the contour and around the white wing bar.
  // Re-use the edge vertices to carry the exact underlying pigmentation.
  for (let i = 6; i < segments; i++)
    for (const j of [0, count - 1]) {
      const k = i * count + j
      const root = V().fromArray(vertices, k * 3)
      const next = V().fromArray(vertices, (k + count) * 3)
      const out = root
        .clone()
        .sub(V().fromArray(vertices, 3 * (k + (j ? -1 : 1))))
        .normalize()
      const dir = next.clone().sub(root).normalize()
      for (let v = 0; v < 3; v++) {
        const a = root.clone().lerp(next, (v + random()) / 3)
        const b = a
          .clone()
          .addScaledVector(out, 0.18 + random() * 0.38)
          .addScaledVector(dir, 0.47 + random() * 0.75)
        const c = a.clone().addScaledVector(dir, 0.28)
        const n = vertices.length / 3
        vertices.push(...a.toArray(), ...b.toArray(), ...c.toArray())
        const factor = 0.58 + random() * 0.53
        for (let m = 0; m < 3; m++) {
          colors.push(colors[3 * k] * factor, colors[3 * k + 1] * factor, colors[3 * k + 2] * factor)
          tex.push(0.34, 0.37)
        }
        index.push(n, n + 1, n + 2)
      }
    }
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

export function wings(body, male) {
  const pieces = []
  for (const side of [-1, 1]) {
    // The primaries trail the rump. A narrow flash of blue runs along the
    // outer web. Keep the tips slightly separated when seen in profile.
    for (let i = 0; i < 10; i++) {
      const t = i / 9
      const path = [
        [2, 6 + 16 * t, side * (23 - 11 * t)],
        [-18, -4 + 18 * t, side * (24 - 6 * t)],
        [-33, -8 + 16 * t, side * (18 - 3 * t)],
        [-57 + 21 * t + random() * 1.53, -16 + 18 * t, side * (9 + 6 * t)],
      ]
      const tint = [0x31394b, 0x2a3544, 0x384558, 0x333b48][i % 4]
      pieces.push(quill(path, [0, 0.28, side], 3.47, tint, false, 0.93))
    }
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      const path = [
        [8, 2 + 16 * t, side * (24 - 6 * t)],
        [-5, 1 + 17 * t, side * (27.6 - 6.8 * t)],
        [-15, -4 + 17 * t, side * (25.74 - 4.2 * t)],
        [-21.93 - 9 * t - 2 * sin(t * PI) + 1.43 * random(), -10.5 + 20 * t, side * (22.7 - 7.5 * t)],
      ]
      pieces.push(quill(path, [0, 0.39, side], 3.95, 0x383e49, true, 1.18))
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7
      const path = [
        [14, 7 + 14 * t, side * (22 - 5 * t)],
        [4, 6 + 15 * t, side * (26.6 - 5.57 * t)],
        [-4, 4 + 14 * t, side * (28.41 - 5 * t)],
        [-11.2 - 8 * t - random() * 2.77, -0.7 + 16 * t, side * (26.72 - 6.31 * t)],
      ]
      pieces.push(quill(path, [0, 0.41, side], 3.7, male ? 0x6e7884 : 0x776f69, false, 1.19))
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const path = [
        [15, 13 + 12 * t, side * (20 - 10 * t)],
        [8, 12 + 12 * t, side * (26.24 - 10 * t)],
        [2, 10 + 12 * t, side * (28.5 - 8 * t)],
        [-5.8 - 8 * t - random() * 1.44, 6 + 14 * t, side * (28.47 - 9 * t)],
      ]
      pieces.push(quill(path, [0, 0.52, side], 3.37, male ? 0x8894a2 : 0x92877e, false, 0.97))
    }
  }
  const folded = new T.Mesh(mergeGeometries(pieces), vanes)
  body.add(folded)
  const fan = []
  for (let i = -5; i <= 5; i++) {
    const path = [
      [0, 0, i * 1.45],
      [-18, -3, i * 1.8],
      [-39, -7.7, i * 2.2],
      [-57 + Math.abs(i) * 0.43, -11 - 0.083 * i * i, i * 2.58],
    ]
    fan.push(quill(path, [0, 1, 0.06 * i], 3.61, i % 2 ? 0x1c2230 : 0x232b35, false, 0.94))
  }
  const tail = new T.Mesh(mergeGeometries(fan), vanes)
  tail.position.set(-31, -5, 0)
  body.add(tail)
  return { tail, folded }
}

// The flight silhouette opens at the shoulder. Separate secondaries and
// primaries let the wrist yield behind the leading edge on the recovery stroke.
export function flyingWing(body, male, side) {
  const arm = new T.Group()
  arm.position.set(6, 12, 14 * side)
  body.add(arm)
  const wrist = new T.Group()
  wrist.position.set(8, 1, side * 42)
  arm.add(wrist)
  const secondaries = [],
    primaries = []
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    const z = side * (1 + t * 49)
    const pigment = i % 2 ? 0x353d48 : 0x252e3d
    secondaries.push(
      quill(
        [
          [6 + t * 4, 0, z * 0.74],
          [0, 0, z * 0.84],
          [-16, 0, z * 0.95],
          [-52 + t * 13, -4, z],
        ],
        [0, 1, 0],
        5.56,
        pigment,
        false,
        1.8,
      ),
    )
    secondaries.push(
      quill(
        [
          [11 + t * 4, 0, z * 0.71],
          [3, 2, z * 0.81],
          [-12, 2, z * 0.94],
          [-29 + t * 6, 1, z],
        ],
        [0, 1, 0],
        5.58,
        0x303744,
        true,
        1.94,
      ),
    )
    secondaries.push(
      quill(
        [
          [9 + t * 6, 1, z * 0.76],
          [4, 3, z * 0.84],
          [-6, 3, z * 0.95],
          [-16 + t * 5, 3, z],
        ],
        [0, 1, 0],
        5.12,
        male ? 0x7e8992 : 0x827775,
        false,
        1.72,
      ),
    )
  }
  for (let i = 0; i < 12; i++) {
    const t = i / 11
    const offset = 71 * sin(t * 1.75)
    const z = side * (8 + offset)
    const x = -53 + 50 * t
    primaries.push(
      quill(
        [
          [2 - t, -0.5, -7 * side],
          [x * 0.23, 0, z * 0.29],
          [x * 0.66, -1, z * 0.7],
          [x, -3 - t * 4, z],
        ],
        [0, 1, 0],
        6.72 - t * 2.7,
        i % 2 ? 0x1b222d : 0x2c3342,
        false,
        1.65,
      ),
    )
    primaries.push(
      quill(
        [
          [4, 1, -9 * side],
          [x * 0.15, 1, z * 0.12],
          [x * 0.43, 1, z * 0.36],
          [x * 0.62, 0, z * 0.49],
        ],
        [0, 1, 0],
        4.48,
        0x424958,
        t < 0.54,
        1.31,
      ),
    )
  }
  arm.add(new T.Mesh(mergeGeometries(secondaries), vanes))
  wrist.add(new T.Mesh(mergeGeometries(primaries), vanes))
  arm.visible = false
  return (extension, phase, stroke) => {
    arm.visible = extension > 0.008
    if (!arm.visible) return
    const rise = cos(phase)
    const recovery = Math.max(0, -sin(phase))
    arm.rotation.set(-side * (0.19 + rise * stroke), -side * (1 - extension) * 1.34, 0.041, 'YXZ')
    arm.scale.z = 0.17 + 0.83 * extension
    arm.scale.x = 0.51 + 0.49 * extension
    wrist.rotation.y = -side * (0.18 + 0.69 * recovery * stroke)
    wrist.rotation.x = side * 0.58 * stroke * sin(phase + 0.42)
    wrist.rotation.z = 0.49 * stroke * cos(phase)
  }
}
