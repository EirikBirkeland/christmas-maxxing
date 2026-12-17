import { flight } from './finchFlight.js'
import { mischief } from './spell.js'
import * as T from 'three'
import { wings } from './finchWings.js'
import { feet, bill } from './finchAnatomy.js'
import { scene, camera, ground, V, sin, cos, PI } from './world.js'

// Sculpt in millimetres. +X points towards the bill, +Z is the right flank.
const plumage = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.91 })

// Cool grazing light catches the fine ends above the darker contour plumage.
plumage.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=grazing*(vec3(.032,.043,.068)+.091*diffuseColor.rgb);
    #include <opaque_fragment>
  `,
  )
}
const iris = new T.MeshStandardMaterial({ color: 0x6e4837, roughness: 0.24 })
const pupil = new T.MeshStandardMaterial({ color: 0x0a090c, roughness: 0.095, metalness: 0.31 })
const glint = new T.MeshBasicMaterial({ color: new T.Color(1.42, 1.73, 1.97) })
const eyelid = new T.MeshStandardMaterial({ color: 0x666677, roughness: 0.71 })
const reflection = new T.MeshBasicMaterial({ color: 0x678aa4 })
const ring = new T.TorusGeometry(4.12, 0.308, 8, 36)
const seed = new T.MeshStandardMaterial({ color: 0xdbad66 })
let seedState = 5371
const random = () => (seedState = (seedState * 16807) % 2147483647) / 2147483647
function group(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  parent.add(node)
  node.position.set(x, y, z)
  return node
}
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
const sphere = new T.SphereGeometry(1, 24, 16)
function oval(parent, material, at, w, h, d) {
  const piece = mesh(parent, sphere, material, ...at)
  piece.scale.set(w, h, d)
  return piece
}
function geometry(vertices, colors) {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return shape
}

// Contour feathers lie tangent to a tapered breast and crown. Layer the barbs
// along the growth direction so the colour and silhouette break up at grazing angles.
function down(parent, point, tint, count, crown = false) {
  const verts = [],
    rgb = [],
    indices = []
  function surface(u, a) {
    const p = point(u, a)
    const c = tint(p)
    verts.push(...p.toArray())
    rgb.push(...c.toArray())
    return p
  }
  const rows = count < 500 ? 12 : 64
  const columns = count < 500 ? 16 : 80
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= columns; j++) {
      surface((PI * i) / rows, (j * PI * 2) / columns)
      if (i * j) {
        const k = i * (columns + 1) + j
        indices.push(k - columns - 2, k - 1, k, k - columns - 2, k, k - columns - 1)
      }
    }
  const base = geometry(verts, rgb)
  base.setIndex(indices)
  base.computeVertexNormals()
  mesh(parent, base, plumage)
  const fluff = [],
    tones = [],
    normals = []
  for (let i = 0; i < count; i++) {
    const u = Math.acos(2 * random() - 1),
      a = 2 * PI * random()
    const p = point(u, a)
    const tangent = point(u + 0.001, a)
      .sub(p)
      .normalize()
    const side = point(u, a + 0.001)
      .sub(p)
      .normalize()
    const n = tangent.clone().cross(side).normalize()
    const wispy = i % 3 === 0
    const c = tint(p).multiplyScalar((wispy ? 0.82 : 0.61) + random() * 0.68)
    const size = 0.45 + random() * 0.72
    const length = crown ? 2.1 : 4.15
    const spread = crown ? 0.29 : 0.38
    const tuft = sin(0.53 * p.x + 0.22 * p.z) * cos(p.y * 0.7)
    tangent.addScaledVector(side, tuft * 0.19 + random() * 0.14 - 0.07)
    tangent.multiplyScalar(length * size)
    side.multiplyScalar(size * spread * (wispy ? 0.47 : 1))
    const tip = p
      .clone()
      .add(tangent)
      .addScaledVector(n, (wispy ? 1.62 : 0.83) * size * (crown ? 0.46 : 1))
    p.addScaledVector(n, 0.055)
    for (const [v, shade] of [
      [p.clone().sub(side), 0.92],
      [tip, 1.22],
      [p.add(side), 1],
    ]) {
      fluff.push(...v.toArray())
      tones.push(c.r * shade, c.g * shade, c.b * shade)
      normals.push(...n.toArray())
    }
  }
  const fibers = geometry(fluff, tones)
  fibers.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  mesh(parent, fibers, plumage)
}

function bullfinch(male, x, angle) {
  const root = group(scene, x, ground(7.6, 5.8) + 1.24, 5.8)
  root.scale.setScalar(0.00149)
  const toes = group(root)
  feet(toes, male)
  const body = group(root, 0, 45, 0)
  body.rotation.y = angle
  const bib = new T.Color(male ? 0xe3543a : 0xbfa38c)
  const chin = new T.Color(male ? 0xfb9071 : 0xe1c3a7)
  const belly = new T.Color(male ? 0xc44237 : 0x917864)
  const mantle = new T.Color(male ? 0x78828e : 0x8c817b)
  const white = new T.Color(0xece8dc)
  const cap = new T.Color(0x25252d)
  const sheen = new T.Color(0x414955)
  down(
    body,
    (u, a) => {
      const k = cos(u),
        r = sin(u) * (1 + 0.16 * k)
      return V(k * 43, r * 29.7 * cos(a) + k * 11.4, r * 26 * sin(a))
    },
    (p) => {
      const back = T.MathUtils.smoothstep(p.y - 0.58 * p.x, 5, 16)
      const rump = T.MathUtils.smoothstep(-p.x, 26, 37)
      const flank = T.MathUtils.smoothstep(-p.x * 0.61 - p.y, 18, 32)
      const throat = T.MathUtils.smoothstep(p.y + 0.39 * p.x, 8, 26)
      const local = 0.95 + 0.053 * sin(p.x * 0.97 + p.y * 0.42) * cos(p.z * 0.77)
      return bib
        .clone()
        .lerp(chin, throat * 0.68)
        .lerp(belly, flank)
        .lerp(mantle, back)
        .multiplyScalar(local)
        .lerp(white, Math.max(rump, T.MathUtils.smoothstep(-p.x * 0.74 - p.y, 26, 33)))
    },
    20500,
  )
  const { tail, folded } = wings(body, male)
  const head = group(body, 22, 23.25, 0)
  down(
    head,
    (u, a) => V(21 * cos(u), 19 * sin(u) * cos(a), 20 * sin(u) * sin(a)),
    (p) => {
      const edge = p.y + Math.max(0, p.x - 7) * 0.86 - Math.max(0, -p.x - 4) * 0.28
      const line = T.MathUtils.smoothstep(edge, -3.24 + 0.28 * sin(p.x), -1.64)
      const crest = T.MathUtils.smoothstep(p.y - 0.42 * p.x, 3, 20)
      return bib
        .clone()
        .lerp(chin, 0.58)
        .lerp(mantle, T.MathUtils.smoothstep(-p.x, 2, 17))
        .lerp(cap, line)
        .lerp(sheen, crest * 0.85)
    },
    8800,
    true,
  )
  // Feathers above the bare tarsus soften the transition into the belly.
  const cuffs = group(root, 0, 0, 0)
  const stocking = new T.Color(male ? 0x9e655c : 0x918272)
  for (const side of [-1, 1]) {
    const center = side * (male ? 10 : 9.5)
    down(
      cuffs,
      (u, a) => {
        const r = sin(u) * (0.84 + 0.34 * cos(u))
        return V(center + r * 5 * cos(a), 24 + 7.1 * cos(u), -1.3 + r * 5.6 * sin(a))
      },
      () => stocking.clone(),
      340,
      true,
    )
  }
  const eyes = []
  for (const s of [-1, 1]) {
    const eye = group(head, 9.47, 2.2, s * 17.9)
    eye.rotation.y = s * 0.49
    mesh(eye, ring, eyelid, 0, 0, 0.05 * s)
    oval(eye, iris, [0, 0, 0], 4.09, 3.94, 1.97)
    oval(eye, pupil, [0, 0, s * 0.87], 3.33, 3.38, 1.65)
    oval(eye, reflection, [0.28, 1.84, s * 2.21], 1.47, 0.49, 0.26)
    oval(eye, glint, [1.13, 1.29, s * 2.37], 0.66, 0.59, 0.35)
    oval(eye, glint, [-1.48, 0.64, s * 2.36], 0.201, 0.208, 0.155)
    eyes.push(eye)
  }
  bill(head, false)
  const jaw = bill(head, true)
  const grain = oval(head, seed, [28, -4, 0], 2.3, 1.17, 0.93)
  const fly = flight(root, body, head, cuffs, toes, tail, folded, male)
  const phase = male ? 1.73 : 0
  const poses = male
    ? [-0.13, 0.47, 0.78, -0.29, 0.18, 0.12, 0.62]
    : [0.064, -0.5, -0.19, 0.27, -0.66, -0.21, 0.32, -0.066]
  let watch = 0,
    last = 0
  return (time) => {
    const curse = mischief.value
    const dt = time - last
    last = time
    const feeding = 1 - curse
    const t = time + phase
    const beat = t * (male ? 0.91 : 0.77)
    const i = Math.floor(beat) % poses.length
    const turn = T.MathUtils.smoothstep(beat % 1, 0.04, 0.18)
    const peck = feeding * Math.pow(Math.max(0, cos(t * (male ? 1.24 : 1.02))), 28)
    const blink = feeding * Math.pow(Math.max(0, cos(t * 2.04 + 0.72 * sin(t))), 520)
    const chew =
      feeding * Math.max(0, sin(t * 19)) * Math.pow(Math.max(0, cos((t - 0.42) * (male ? 1.24 : 1.02))), 6)
    const breath = sin(t * 6.8 + sin(t))
    body.scale.y = 1 + 0.012 * breath
    body.rotation.y = angle + feeding * 0.037 * sin(1.89 * t) + 0.05 * peck
    cuffs.position.y = breath * 0.39 - peck * 1.2
    body.rotation.z = 0.055 + feeding * 0.027 * sin(2.4 * t) - peck * 0.69
    body.position.y = 45 + 0.38 * breath - peck * 4
    head.rotation.y = T.MathUtils.lerp(poses[i], poses[(i + 1) % poses.length], turn) + 0.037 * sin(4 * t)
    head.rotation.z = 0.06 * sin(t * 3.25) - peck * 0.66
    head.rotation.x = 0.085 * sin(1.75 * t) + 0.246 * Math.max(0, sin(1.07 * t)) ** 12
    head.position.x = 22 + 1.12 * peck + 0.27 * breath
    head.position.y = 23.25 + feeding * 0.38 * sin(3.1 * t) - 0.9 * peck
    // Both birds stop feeding. A small, staggered turn follows the
    // player with one eye each, even when the player makes no sound.
    if (curse > 0) {
      const dx = camera.position.x - x,
        dz = camera.position.z - 5.8
      const target = Math.atan2(-dz, dx) - angle
      const gaze = Math.atan2(sin(target), cos(target)) + (male ? -0.59 : 0.59)
      watch = T.MathUtils.damp(watch, T.MathUtils.clamp(gaze, -1.2, 1.2), male ? 5.8 : 3.1, dt)
      head.rotation.y = T.MathUtils.lerp(head.rotation.y, watch, curse)
      head.rotation.x = T.MathUtils.lerp(head.rotation.x, male ? 0.19 : -0.13, curse)
      head.rotation.z = T.MathUtils.lerp(head.rotation.z, 0.07, curse)
    }
    for (const eye of eyes) eye.scale.y = 1 - 0.99 * blink
    jaw.position.y = -4.1 - 1.4 * chew
    grain.visible = chew > 0.2 && peck < 0.26
    tail.rotation.z = feeding * (0.068 * sin(t * 3.2) + 0.18 * Math.pow(Math.max(0, sin(t * 2.3)), 12))
    fly(time)
  }
}
const hen = bullfinch(false, 7.31, -0.287)
const cock = bullfinch(true, 7.935, -2.862)
export function birds(t) {
  const amount = mischief.value
  plumage.color.setRGB(1 - 0.23 * amount, 0.999 - 0.15 * amount, 1 - 0.07 * amount)
  hen(t)
  cock(t)
}
