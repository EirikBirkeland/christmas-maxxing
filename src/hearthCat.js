import * as T from 'three'
import { V, PI, cos, sin, floor, scene, canvasMap } from './world.js'
import {
  group,
  oval,
  mesh,
  cord,
  fur,
  shadow,
  color,
  smooth,
  lofted,
  combine,
  variation,
} from './animalCoat.js'
const ginger = color(0xc38a53)
const cream = color(0xffefda)
const brindle = color(0x854420)
const dark = new T.MeshStandardMaterial({ color: 0x351c18 })
const coral = new T.MeshStandardMaterial({ color: 0xb96356, roughness: 0.59 })
const whisker = new T.MeshStandardMaterial({ color: 0xffebc8 })
function tabby(stripe, white = 0, shade = 1) {
  return ginger
    .clone()
    .lerp(brindle, smooth(stripe, 0.42, 0.94) * 0.84)
    .lerp(cream, white)
    .multiplyScalar(shade)
}

function cushion(root) {
  const thread = canvasMap(512, (ctx, n) => {
    ctx.fillStyle = '#793138'
    ctx.fillRect(0, 0, n, n)
    for (let i = 0; i < 128; i++) {
      for (let j = 0; j < 128; j++) {
        const tint = variation() * 30
        ctx.fillStyle = 'rgb(' + (143 + tint) + ',' + (46 + tint) + ',' + (53 + tint) + ')'
        ctx.fillRect(i * 4, j * 4, (i + j) % 2 ? 2 : 4, (i + j) % 2 ? 4 : 2)
      }
    }
  })
  thread.colorSpace = T.SRGBColorSpace
  const textile = new T.MeshStandardMaterial({
    map: thread,
    bumpMap: thread,
    bumpScale: 0.00074,
    roughness: 0.97,
  })
  const trim = new T.MeshStandardMaterial({ color: 0xebc383 })
  oval(root, textile, 0, 0.022, 0, 0.356, 0.032, 0.298)
  const rim = new T.TorusGeometry(0.334, 0.003, 7, 84)
  for (const y of [0.025, 0.034]) {
    const cord = mesh(root, rim, trim, 0, y, 0)
    cord.rotation.x = PI / 2
    cord.scale.set(1.023 - y, 0.85 - y, 1)
  }
  shadow(root, 0.91, 0.77, 0.64).position.y = 0.002
  shadow(root, 0.736, 0.62, 0.84).position.y = 0.055
}
function catHead(parent) {
  const head = group(parent, 0.104, 0.178, 0.083)
  head.rotation.set(0.016, -0.32, -0.36, 'YXZ')
  const faceFur = fur(
    head,
    (u, v) => {
      const theta = PI * u,
        phi = 2 * PI * v
      const y = 0.076 * cos(theta)
      return V(0.086 * sin(theta) * sin(phi) * (1 - 0.15 * cos(theta)), y, 0.076 * sin(theta) * cos(phi))
    },
    (p) => {
      const x = Math.abs(p.x)
      const brows = cos(x * 399 + p.y * 2.1 + sin(p.y * 111 + x * 41) * 1.42)
      const cheek = cos(p.y * 385 + sin(x * 62) * 2.7)
      const stripe = T.MathUtils.lerp(cheek, brows, smooth(p.y, 0.002, 0.026))
      const blaze = smooth(0.014 - p.y * 0.28 - x, -0.005, 0.007) * smooth(p.z, 0.027, 0.054)
      return tabby(stripe, Math.max(blaze, smooth(-p.y, 0.021, 0.045)), 0.98)
    },
    13400,
    0.0084,
  )
  const ears = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.051, 0.047, -0.001)
    ear.rotation.set(-0.12, 0.35 * s, -0.41 * s)
    fur(
      ear,
      (u, v) => {
        const width = 0.035 * (1 - u ** 1.43)
        const t = v * 2 * PI
        return V(width * cos(t), u * 0.065, 0.014 * sin(t) * (1 - u) + 0.019 * cos(t) ** 2 * (1 - u))
      },
      (p, u, v) => {
        const pink = smooth(sin(2 * PI * v), 0.3, 0.81) * smooth(u, 0.03, 0.22) * (1 - smooth(u, 0.77, 0.96))
        return tabby(u * 1.43).lerp(color(0xd18b77), pink)
      },
      1900,
      0.0051,
      20,
      24,
    )
    ears.push(ear)
    oval(head, whisker, s * 0.014, -0.023, 0.071, 0.022, 0.019, 0.017)
    const points = []
    for (let i = 0; i < 10; i++) {
      const x = 0.013 + i * 0.00465,
        y = 0.005 + 0.014 * (i / 9 - 0.38) ** 2
      const z = 0.081 * Math.sqrt(1 - (x / 0.084) ** 2 - (y / 0.075) ** 2)
      points.push([s * x, y, z])
    }
    cord(head, dark, 0.00186, points)
    cord(head, dark, 0.00074, [
      [0, -0.016, 0.089],
      [0, -0.027, 0.088],
      [s * 0.01, -0.033, 0.086],
      [s * 0.017, -0.032, 0.085],
    ])
    for (let i = 0; i < 6; i++) {
      const h = -0.017 - i * 0.0028
      const r = 0.099 + 0.011 * sin(i * 3)
      cord(head, whisker, 0.00027, [
        [s * 0.022, h, 0.084],
        [s * 0.046, h + 0.002, 0.094],
        [s * r, h + 0.01 - 0.009 * i, 0.105 - i * 0.006],
      ])
      oval(head, dark, s * (0.021 + 0.003 * cos(i * 2)), h, 0.084, 0.0006, 0.00072, 0.00052)
    }
  }
  oval(head, coral, 0, -0.013, 0.087, 0.012, 0.007, 0.007)
  for (const s of [-1, 1]) oval(head, dark, s * 0.007, -0.013, 0.093, 0.002, 0.0013, 0.001)
  const muzzle = group(head)
  for (const child of [...head.children]) {
    if (child.isMesh && !child.material.vertexColors) muzzle.add(child)
  }
  return { head, ears, muzzle, faceFur }
}

export function hearthCat() {
  const cat = group(scene, 3.012, floor, 1.32)
  cat.rotation.y = -PI / 2 + 0.09
  const bed = group(scene)
  bed.position.copy(cat.position)
  bed.rotation.copy(cat.rotation)
  cushion(bed)
  combine(bed)
  const body = group(cat, 0, 0.054, 0)
  fur(
    body,
    lofted([
      [-0.108, 0.039, 0.114, 0.001, 0.001],
      [-0.133, 0.072, 0.065, 0.081, 0.083],
      [-0.138, 0.09, -0.018, 0.112, 0.102],
      [-0.085, 0.099, -0.094, 0.1, 0.109],
      [0.018, 0.096, -0.105, 0.113, 0.108],
      [0.119, 0.085, -0.079, 0.087, 0.092],
      [0.157, 0.075, -0.005, 0.074, 0.082],
      [0.125, 0.078, 0.052, 0.04, 0.048],
      [0.095, 0.071, 0.068, 0.001, 0.002],
    ]),
    (p, u, v) => {
      const stripe = cos(
        u * 82 + sin(PI * v * 6 + u * 14) * 1.32 + sin(u * 31) * 1.29 + sin(v * 45 + u * 99) * 0.28,
      )
      const white = smooth(0.068 - p.y, 0.011, 0.064)
      return tabby(stripe, white, 0.54 + 0.55 * smooth(p.y, 0.013, 0.151))
    },
    30000,
    0.0124,
    96,
    74,
  )
  // A folded haunch and pale inner thigh close the curl behind the tail.
  fur(
    body,
    (u, v) => {
      const x = 0.113 * sin(u * PI) * cos(2 * PI * v)
      const z = -0.095 * sin(u * PI) * sin(2 * PI * v)
      return V(x - 0.071, 0.065 + 0.065 * cos(PI * u), z + 0.041)
    },
    (p) =>
      tabby(
        cos(p.z * 103 + p.x * 44 + sin(p.x * 64)),
        smooth(p.x + 0.22 * p.z, -0.092, -0.002),
        0.51 + 0.49 * smooth(p.y, 0.044, 0.132),
      ),
    8300,
    0.011,
    40,
    46,
  )
  fur(
    body,
    lofted([
      [-0.083, 0.044, 0.056, 0.001, 0.001],
      [-0.075, 0.049, 0.089, 0.048, 0.044],
      [-0.023, 0.043, 0.112, 0.04, 0.034],
      [0.032, 0.041, 0.103, 0.027, 0.024],
      [0.043, 0.041, 0.097, 0.001, 0.001],
    ]),
    () => cream.clone().multiplyScalar(0.62),
    2100,
    0.008,
    28,
    32,
  )
  const tail = group(cat)
  fur(
    tail,
    lofted([
      [-0.21, 0.116, -0.041, 0.003, 0.004],
      [-0.226, 0.117, 0.027, 0.038, 0.037],
      [-0.196, 0.103, 0.11, 0.04, 0.038],
      [-0.127, 0.089, 0.163, 0.041, 0.035],
      [-0.035, 0.087, 0.18, 0.031, 0.032],
      [0.013, 0.095, 0.161, 0.024, 0.024],
      [0.04, 0.101, 0.151, 0.001, 0.001],
    ]),
    (p, u) => tabby(cos(38 * u), smooth(u, 0.76, 0.96), 0.84),
    7800,
    0.0093,
  )
  const paws = []
  for (const i of [-1, 1]) {
    const paw = group(cat, 0.097 + i * 0.034, 0.079, 0.117 - i * 0.009)
    paws.push(paw)
    paw.rotation.y = -0.23
    fur(
      paw,
      (u, v) =>
        V(0.037 * sin(PI * u) * sin(2 * PI * v), 0.028 * cos(PI * u), 0.055 * sin(PI * u) * cos(2 * PI * v)),
      () => cream,
      1200,
      0.004,
      18,
      24,
    )
    for (let j = -1; j <= 1; j++) oval(paw, whisker, j * 0.016, 0, 0.047, 0.012, 0.013, 0.015)
  }
  const { head, ears, muzzle, faceFur } = catHead(cat)
  combine(cat)
  // The other animals share the coat shader, but their fur must keep its colour.
  const original = body.children[0].material
  const coat = original.clone()
  coat.onBeforeCompile = original.onBeforeCompile
  cat.traverse((node) => {
    if (node.material === original) node.material = coat
  })
  const ash = color(0x433952)
  function pose(t, change, heading, tilt, crouch, reach) {
    const wake = smooth(change, 0.05, 0.52)
    const twist = smooth(change, 0.24, 0.93)
    const shrink = 1 - smooth(change, 0.425, 0.51)
    const breath = sin(2.15 * t + 0.18 * sin(0.73 * t)) + wake * 1.5 * sin(7.5 * t)
    const spasm = sin(47 * t) * sin(21 * t) * sin(change * PI)
    cat.position.copy(bed.position)
    cat.rotation.set(0, bed.rotation.y + heading * wake, 0)
    coat.color.setRGB(1, 1, 1).lerp(ash, smooth(change, 0.06, 0.78))
    body.scale.set(
      1 - twist * 0.24,
      1 + 0.021 * breath + twist * 0.43 - crouch * 0.26,
      1 + 0.012 * breath + twist * 0.39,
    )
    head.position.set(
      0.104 * (1 - wake),
      0.174 + 0.0012 * breath + 0.118 * wake + 0.009 * spasm - crouch * 0.075,
      0.083 + twist * 0.047,
    )
    head.rotation.set(
      0.016 + wake * (tilt - 0.016),
      -0.32 * (1 - wake),
      -0.36 * (1 - wake) + 0.11 * spasm + twist * 0.052 * sin(2.7 * t),
      'YXZ',
    )
    muzzle.visible = shrink > 0
    muzzle.scale.setScalar(shrink)
    faceFur.scale.z = 1 - 0.52 * smooth(change, 0.37, 0.57)
    for (const paw of paws) {
      const fold = smooth(change, 0.23, 0.48)
      paw.visible = fold < 1
      paw.position.y = 0.079 + 0.058 * fold
      paw.scale.setScalar(1 - fold)
    }
    for (const [i, ear] of ears.entries()) {
      const twitch = Math.max(0, cos(t * 0.53 + i * 3)) ** 128
      ear.rotation.x = -0.12 + 0.22 * twitch * sin(t * 31) - 1.36 * twist
      ear.scale.setScalar(1 - twist * 0.94)
    }
    tail.rotation.y = 0.015 * sin(t * 2.68) * Math.max(0, sin(0.44 * t)) ** 5
    tail.scale.setScalar(1 - twist * 0.99)
    body.rotation.x = reach * 0.27
  }
  return { cat, bed, head, pose }
}
