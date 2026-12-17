import { cuckoo } from './cuckoo.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PI, cos, sin, scene, wood, gold, orb, put, canvasMap, noise, block } from './world.js'
import { evening } from './evening.js'
import { mischief } from './spell.js'
import { turned, rosemaling } from './interiorCraft.js'
import { bead } from './christmasSpruce.js'

// The dial sits between the curtain rod and the frame on the west wall.
// Local coordinates are measured from its spindle, looking at the clock.
const home = (x, y, depth) => [-4.426 + depth, 2.14 + y, -0.25 - x]
const faceWall = [0, PI / 2, 0]
const amber = 0xdba049
const pine = 0x793c27
const shadow = 0x34241b
const gilding = 0xe6bf78
const ink = 0x171c25
const tau = 2 * PI

function outline() {
  const shape = new T.Shape()
  shape.moveTo(0, 0.342)
  // Mirror both the order and the control points of the carver's curves.
  const curves = [
    [0.025, 0.304, 0.045, 0.311, 0.079, 0.293],
    [0.098, 0.283, 0.111, 0.257, 0.103, 0.226],
    [0.134, 0.191, 0.232, 0.202, 0.218, 0.137],
    [0.212, 0.116, 0.191, 0.117, 0.218, 0.076],
    [0.258, 0.012, 0.241, -0.092, 0.187, -0.139],
    [0.238, -0.159, 0.198, -0.224, 0.158, -0.202],
    [0.115, -0.239, 0.103, -0.266, 0.132, -0.346],
    [0.161, -0.433, 0.174, -0.476, 0.113, -0.537],
    [0.141, -0.571, 0.099, -0.597, 0.075, -0.582],
    [0.042, -0.6, 0.03, -0.644, 0, -0.659],
  ]
  for (const curve of curves) shape.bezierCurveTo(...curve)
  for (let i = curves.length - 1; i >= 0; i--) {
    const [a, b, c, d] = curves[i]
    const [x, y] = i === 0 ? [0, 0.342] : curves[i - 1].slice(4)
    shape.bezierCurveTo(-c, d, -a, b, -x, y)
  }
  shape.closePath()
  return shape
}

function carvedFace() {
  const shape = outline()
  const light = new T.Path()
  light.moveTo(-0.035, -0.199)
  light.lineTo(0.035, -0.199)
  light.bezierCurveTo(0.044, -0.293, 0.087, -0.323, 0.089, -0.415)
  light.bezierCurveTo(0.092, -0.535, -0.092, -0.535, -0.089, -0.415)
  light.bezierCurveTo(-0.087, -0.323, -0.044, -0.293, -0.035, -0.199)
  light.closePath()
  shape.holes.push(light)
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 12,
  })
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) * 1.88 + 0.5, position.getY(i) * 0.94 + 0.65)
  return geometry
}

// Two long acanthus strokes joined by little curling leaves. Their raised
// ridges follow the waist of the clock into the pendant below the glass.
function rose(g, x, y, r) {
  g.save()
  g.translate(x, y)
  g.scale(r, r)
  for (let petal = 0; petal < 8; petal++) {
    g.rotate(PI / 4)
    g.fillStyle = petal % 2 ? '#b4472f' : '#ce6241'
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-0.56, -0.49, -0.29, -0.8, 0, -1.03)
    g.bezierCurveTo(0.29, -0.8, 0.56, -0.49, 0, 0)
    g.fill()
    g.strokeStyle = '#eec881'
    g.lineWidth = 0.037
    g.stroke()
  }
  g.beginPath()
  g.arc(0, 0, 0.231, 0, tau)
  g.fillStyle = '#f6d47d'
  g.fill()
  g.restore()
}
function paintCase(ctx, n) {
  const pixels = ctx.createImageData(n, n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n
      const line = 2 * sin(i * 0.74 + 12 * noise.noise(u * 4, v * 2, 1))
      const age = 13 * noise.noise(u * 11, v * 3, 3) + 6 * noise.noise(u * 222, v * 4, 5) + line
      pixels.data.set([37 + age, 83 + age * 1.4, 77 + age, 255], (j * n + i) * 4)
    }
  ctx.putImageData(pixels, 0, 0)
  ctx.translate(n / 2, n * 0.35)
  ctx.scale((n * 1.88) / 1000, (n * 0.94) / 1000)
  rose(ctx, 0, -261, 37)
  rose(ctx, 0, 555, 32)
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    for (const [offset, stroke, width] of [
      [0, '#122d32', 11],
      [0, '#be8b44', 6],
      [2, '#f2d297', 2],
    ]) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(16 + offset, 595)
      ctx.bezierCurveTo(190 + offset, 477, 145 + offset, 420, 89 + offset, 282)
      ctx.bezierCurveTo(56 + offset, 195, 159 + offset, 180, 151 + offset, 227)
      ctx.bezierCurveTo(143 + offset, 255, 107 + offset, 237, 131 + offset, 221)
      ctx.stroke()
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 0.29 - 1.15
      ctx.save()
      ctx.translate(112 + 25 * cos(a * 2.17) - 24 * a * a, 404 + 109 * a)
      ctx.rotate(a * 0.71)
      ctx.fillStyle = i % 2 ? '#dda148' : '#8aae88'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(-25, -3, -16, -34, -11, -36)
      ctx.quadraticCurveTo(-3, -28, 0, 0)
      ctx.fill()
      ctx.restore()
    }
    rose(ctx, 77, 247, 20)
    rose(ctx, 173, -137, 22)
    rose(ctx, 204, 0, 15)
    ctx.restore()
  }
}

function casework() {
  block(-4.352, -0.25, 0.155, 0.49, 1.455, 2.484)
  const panel = carvedFace()
  const shell = new T.ExtrudeGeometry(outline(), {
    depth: 0.026,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    curveSegments: 11,
    bevelSegments: 2,
  })
  const varnish = canvasMap(1024, paintCase)
  varnish.colorSpace = T.SRGBColorSpace
  varnish.anisotropy = 8
  const painted = new T.MeshStandardMaterial({
    map: varnish,
    roughness: 0.47,
    bumpMap: varnish,
    bumpScale: 0.00041,
  })
  put(shell, wood, shadow, home(0, 0, 0.003), [1, 1, 1], faceWall)
  // Expose a dark well behind the swinging brass bob.
  put(panel, wood, pine, home(0, 0, 0.029), [0.98, 0.99, 2.8], faceWall)
  put(panel, gold, amber, home(0, 0, 0.092), [1.015, 1.007, 0.4], faceWall)
  put(panel, wood, shadow, home(0, 0, 0.101), [0.989, 0.989, 0.32], faceWall)
  put(panel, painted, 0xffffff, home(0, 0, 0.109), [0.96, 0.97, 0.44], faceWall)
  for (const side of [-1, 1]) {
    for (const [u, v, r] of [
      [0.182, 0.154, 0.016],
      [0.182, -0.172, 0.013],
      [0.098, -0.556, 0.009],
    ]) {
      orb(...home(side * u, v, 0.121), 0.005, amber, gold, r, r)
      bead(...home(side * u, v, 0.127), r * 0.46, gilding, gold)
    }
  }
  const finial = turned([
    [0, 0],
    [0.005, 0.004],
    [0.018, 0.023],
    [0.016, 0.036],
    [0.009, 0.041],
    [0.017, 0.046],
    [0.016, 0.051],
    [0, 0.051],
  ])
  put(finial, gold, amber, home(0, -0.685, 0.071), [1, 1, 1])
}

function dial(ctx, n) {
  ctx.translate(n / 2, n / 2)
  const ivory = ctx.createRadialGradient(-108, -194, 26, 0, 0, n / 2)
  ivory.addColorStop(0, '#fff9e4')
  ivory.addColorStop(0.85, '#f7e6c8')
  ivory.addColorStop(1, '#c69f70')
  ctx.fillStyle = ivory
  ctx.fillRect(-n / 2, -n / 2, n, n)
  function circle(r, width, tint) {
    ctx.strokeStyle = tint
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.stroke()
  }
  const midnight = '#1b1e27'
  circle(470, 4, midnight)
  circle(437, 2.5, midnight)
  circle(306, 4, '#98743b')
  circle(295, 1.7, '#9f7438')
  const hours = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  ctx.fillStyle = midnight
  ctx.font = 'bold 113px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) {
      ctx.fillText(hours[i / 5], 0, -361, 159)
      ctx.beginPath()
      ctx.arc(0, -454, 10.5, 0, tau)
      ctx.fill()
    } else ctx.fillRect(-2.4, -470, 4.8, 33)
    ctx.rotate(tau / 60)
  }
  ctx.font = 'italic 57px Georgia, serif'
  ctx.fillText('Duesund', 0, -127)
  for (const side of [-1, 1]) {
    rosemaling(ctx, side * 154, 86, 72, side > 0 ? 2.25 : 0.89)
    ctx.save()
    ctx.translate(164 * side, 12)
    circle(19, 6, '#a27434')
    circle(11, 14, midnight)
    ctx.restore()
  }
  ctx.translate(0, 161)
  circle(92, 3, midnight)
  for (let i = 0; i < 60; i++) {
    ctx.fillRect(-1.75, -93, 3.5, i % 5 ? 7 : 15)
    ctx.rotate(tau / 60)
  }
}

const dialRadius = 0.166
const brass = gold.clone()
brass.color.setHex(gilding)
brass.userData.indoor = true
// Keep the porcelain and all the lettering registered under the glass.
// Fine fissures run out of the two winding holes as the spell takes hold.
function crackedDial(porcelain) {
  const broken = canvasMap(1024, (ctx, n) => {
    dial(ctx, n)
    ctx.translate(0, -161)
    const stain = ctx.createRadialGradient(0, 0, 43, 0, 0, 503)
    stain.addColorStop(0, '#69543837')
    stain.addColorStop(0.74, '#65503362')
    stain.addColorStop(1, '#251813d6')
    ctx.fillStyle = stain
    ctx.fillRect(-512, -512, 1024, 1024)
    function split(x, y, angle, steps, width) {
      for (let $_ = 0; $_ < steps; $_++) {
        const heading = angle + 0.78 * sin(31.7 * x + y)
        const dx = x + 26 * cos(heading),
          dy = y + 26 * sin(heading)
        ctx.strokeStyle = '#3c1719'
        ctx.lineWidth = width * (1 - $_ / steps)
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(dx, dy)
        ctx.stroke()
        if (width > 3 && $_ % 5 === 2) split(dx, dy, heading - 1.04, 6, width * 0.45)
        x = dx
        y = dy
      }
    }
    for (const side of [-1, 1]) {
      const x = 164 * side
      split(x, 12, side > 0 ? -0.97 : -2.82, 22, 6)
      split(x, 12, side > 0 ? 0.57 : 1.99, 17, 5)
      const rust = ctx.createRadialGradient(x, 12, 8, x, 16, 42)
      rust.addColorStop(0, '#22150e8a')
      rust.addColorStop(0.31, '#652e0d65')
      rust.addColorStop(1, '#7d522300')
      ctx.fillStyle = rust
      ctx.fillRect(x - 42, -26, 84, 84)
    }
    split(0, 0, -1.42, 24, 6)
  })
  broken.colorSpace = T.SRGBColorSpace
  broken.anisotropy = 8
  porcelain.onBeforeCompile = (shader) => {
    shader.uniforms.brokenDial = { value: broken }
    shader.uniforms.spell = mischief
    shader.fragmentShader =
      'uniform sampler2D brokenDial; uniform float spell;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec3 cracks=texture2D(brokenDial,vMapUv).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,cracks,spell);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        totalEmissiveRadiance=mix(totalEmissiveRadiance,cracks*vec3(.117,.086,.055),spell);
      `,
        )
  }
}

function bezel() {
  const face = canvasMap(1024, dial)
  face.colorSpace = T.SRGBColorSpace
  face.anisotropy = 8
  const porcelain = new T.MeshStandardMaterial({
    map: face,
    roughness: 0.39,
    emissiveMap: face,
    emissive: 0x4b4942,
  })
  crackedDial(porcelain)
  put(new T.CircleGeometry(dialRadius, 96), porcelain, 0xffffff, home(0, 0, 0.131), [1, 1, 1], faceWall)
  const rim = turned(
    [
      [0.161, 0.126],
      [0.162, 0.135],
      [0.164, 0.14],
      [0.17, 0.141],
      [0.172, 0.139],
      [0.174, 0.134],
      [0.182, 0.13],
      [0.185, 0.126],
      [0.185, 0.116],
      [0.16, 0.116],
    ].reverse(),
    96,
  )
  put(rim, gold, amber, home(0, 0, 0), [1, 1, 1], [PI / 2, PI / 2, 0, 'YXZ'])
  const cover = new T.SphereGeometry(1, 64, 16, 0, tau, 0, PI / 2)
  const glass = new T.MeshStandardMaterial({
    color: 0xe5f6fa,
    roughness: 0.11,
    metalness: 0.72,
    transparent: true,
    opacity: 0.048,
    depthWrite: false,
  })
  put(cover, glass, 0xffffff, home(0, 0, 0.14), [0.166, 0.015, 0.166], [0, 0, -PI / 2])
  for (let i = 0; i < 88; i++) {
    const a = (tau * i) / 88
    bead(...home(0.18 * sin(a), 0.18 * cos(a), 0.131), 0.0039, gilding, gold)
  }
  for (const side of [-1, 1]) {
    rodScroll(side)
    bead(...home(0.059 * side, 0.26, 0.119), 0.006, gilding, gold)
  }
  orb(...home(0, 0, 0.147), 0.004, gilding, gold, 0.009, 0.009)
  bead(...home(0, -0.0522, 0.137), 0.004, amber, gold)
}

function rodScroll(side) {
  const curve = new T.CatmullRomCurve3(
    [
      [0.025, 0.309],
      [0.066, 0.282],
      [0.081, 0.247],
      [0.076, 0.222],
      [0.055, 0.207],
      [0.034, 0.217],
      [0.034, 0.236],
      [0.049, 0.238],
    ].map(([u, v]) => new T.Vector3(...home(u * side, v, 0.123))),
  )
  put(new T.TubeGeometry(curve, 36, 0.005, 8), gold, amber, [0, 0, 0], [1, 1, 1])
}

const movement = new T.Group()
movement.rotation.y = PI / 2
movement.position.set(...home(0, 0, 0))
scene.add(movement)
function movingPart(shape, material, y, z) {
  const part = new T.Mesh(shape, material)
  part.position.set(0, y, z)
  movement.add(part)
  return part
}
const blued = new T.MeshStandardMaterial({ color: ink, metalness: 0.23, roughness: 0.47 })
blued.userData.indoor = true
function hand(length, width, depth) {
  const shape = new T.Shape()
  shape.moveTo(0, length)
  shape.bezierCurveTo(width * 0.17, length * 0.89, width * 2.3, length * 0.77, width * 0.52, length * 0.59)
  shape.lineTo(width * 0.35, 0.018)
  shape.quadraticCurveTo(width * 1.59, 0, width * 0.36, -0.021)
  shape.lineTo(-width * 0.36, -0.021)
  shape.quadraticCurveTo(-width * 1.59, 0, -width * 0.35, 0.018)
  shape.lineTo(-width * 0.52, length * 0.59)
  shape.bezierCurveTo(-width * 2.3, length * 0.77, -width * 0.17, length * 0.89, 0, length)
  const cutout = new T.Path()
  cutout.absellipse(0, length * 0.738, width * 0.54, length * 0.085, 0, tau, true)
  shape.holes.push(cutout)
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.0018,
    bevelThickness: 0.0004,
    bevelSize: 0.0002,
    bevelSegments: 1,
  })
  return movingPart(geometry, blued, 0, depth)
}
const hour = hand(0.102, 0.011, 0.139)
const minute = hand(0.144, 0.007, 0.143)
const seconds = movingPart(
  new T.BoxGeometry(0.0021, 0.034, 0.0017).translate(0, 0.0104, 0),
  new T.MeshStandardMaterial({ color: 0xb21118 }),
  -0.0522,
  0.134,
)
const arm = mergeGeometries([
  new T.CylinderGeometry(0.0038, 0.0038, 0.25, 12).translate(0, -0.125, 0),
  new T.SphereGeometry(0.061, 44, 24).scale(1, 1, 0.27).translate(0, -0.25, 0),
  new T.TorusGeometry(0.051, 0.002, 9, 56).translate(0, -0.25, 0.009),
  new T.TorusGeometry(0.045, 0.0015, 9, 56).translate(0, -0.25, 0.011),
  new T.CylinderGeometry(0.005, 0.005, 0.016, 12).translate(0, -0.313, 0),
  new T.SphereGeometry(0.009, 14, 8).scale(1, 1, 0.4).translate(0, -0.25, 0.016),
  ...Array.from({ length: 12 }, ($_, i) =>
    new T.SphereGeometry(1, 12, 8)
      .scale(0.0046, 0.0156, 0.0026)
      .rotateX(-0.128)
      .translate(0, 0.025, 0.014)
      .rotateZ((i * PI) / 6)
      .translate(0, -0.25, 0),
  ),
])
const pendulum = movingPart(arm, brass, -0.163, 0.066)
casework()
bezel()

const animate = cuckoo(movement, pendulum)
const interval = 10 * 60
const screamInterval = 2 * 60
let startedAt
let previous = 0
let turnedAt = 0

document.addEventListener('visibilitychange', () => {
  if (startedAt !== undefined) previous = performance.now() / 1000 - startedAt
})

export function clockwork(t, now) {
  // RequestAnimationFrame time is independent of the cottage's evening,
  // view shortcuts and capped simulation timestep. Never queue missed calls.
  if (startedAt === undefined) startedAt = now
  const elapsed = now - startedAt
  const cycle = Math.max(1, Math.round(elapsed / interval))
  const due = cycle * interval
  const phase = elapsed - due
  const crossed = (period) => {
    const mark = Math.floor(elapsed / period) * period
    return previous < mark && elapsed - mark < 0.25 && !document.hidden
  }
  const cues = { call: crossed(interval), scream: crossed(screamInterval) }
  previous = elapsed
  animate(t, phase)
  const tick = Math.floor(t)
  if (mischief.value === 0) turnedAt = t
  const minutes = evening.minute - mischief.value * (13 + 2.12 * (t - turnedAt))
  hour.rotation.z = (-tau * minutes) / 720
  minute.rotation.z = (-tau * minutes) / 60
  seconds.rotation.z = (-tau * tick) / 60
  pendulum.rotation.z = 0.107 * cos(PI * t)
  brass.emissive.setRGB(0.022 * mischief.value, 0.008 * mischief.value, 0.002 * mischief.value)
  return cues
}
