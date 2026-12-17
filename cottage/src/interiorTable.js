import { plank } from './interiorTimber.js'
import { sprig } from './trimmings.js'
import * as T from 'three'
import { put, box, rod, orb, PI, cos, sin, canvasMap, wood, gold, plain, glow, bulb } from './world.js'
import { clock, mischief } from './spell.js'
import { contact, rosemaling, turned, turnedLeg } from './interiorCraft.js'
import { warm } from './illumination.js'
import { fabric, cushion, piping } from './interiorTextiles.js'

const brass = 0xcd9546,
  cream = 0xffefc6,
  scarlet = 0x961728,
  walnut = 0x633024
const porcelain = new T.MeshStandardMaterial({ roughness: 0.211 })
const fineRing = new T.TorusGeometry(1, 0.025, 6, 42)
const cakePlate = turned(
  [
    [0, 0],
    [0.073, 0],
    [0.073, 0.006],
    [0.102, 0.009],
    [0.146, 0.031],
    [0.147, 0.035],
    [0.143, 0.037],
    [0.11, 0.024],
    [0.093, 0.016],
    [0, 0.016],
  ],
  64,
)
const decorations = canvasMap(1024, (ctx, n) => {
  ctx.fillStyle = '#faf2d8'
  ctx.fillRect(0, 0, n, n)
  ctx.translate(n / 2, n / 2)
  for (let i = 0; i < 12; i++) {
    ctx.rotate(PI / 6)
    rosemaling(ctx, 0, 424, 83, 0.07)
  }
  for (const [r, c, width] of [
    [341, '#9b352c', 3],
    [350, '#bc8939', 6],
    [478, '#b68339', 4],
    [488, '#a63330', 6],
  ]) {
    ctx.beginPath()
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.arc(0, 0, r, 0, PI * 2)
    ctx.stroke()
  }
})
decorations.colorSpace = T.SRGBColorSpace
decorations.anisotropy = 8
const decorated = new T.MeshStandardMaterial({ map: decorations, roughness: 0.25 })
const plateVertices = cakePlate.attributes.position
for (let i = 0; i < plateVertices.count; i++) {
  cakePlate.attributes.uv.setXY(i, 0.5 + plateVertices.getX(i) / 0.294, 0.5 + plateVertices.getZ(i) / 0.294)
}
const cup = turned(
  [
    [0, 0],
    [0.038, 0],
    [0.043, 0.003],
    [0.047, 0.01],
    [0.054, 0.064],
    [0.054, 0.106],
    [0.052, 0.108],
    [0.049, 0.107],
    [0.047, 0.031],
    [0, 0.031],
  ],
  42,
)
const handle = new T.TorusGeometry(0.032, 0.007, 8, 26, PI * 1.23)
const vapour = new T.PlaneGeometry(1, 1)
const steam = new T.ShaderMaterial({
  uniforms: { clock, mischief },
  transparent: true,
  depthWrite: false,
  vertexShader: `
    varying vec2 st;
    varying float offset;
    void main(){
      st=uv;
      vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      offset=instanceMatrix[3].x*2.1;
      center.x+=position.x * instanceMatrix[0].x;
      center.xyz+=mat3(viewMatrix)*vec3(0.,uv.y*instanceMatrix[1].y,0.);
      gl_Position=projectionMatrix*center;
    }`,
  fragmentShader: `
    uniform float clock, mischief;
    varying vec2 st;
    varying float offset;
    void main(){
      float h=st.y;
      float t=clock*.92+offset;
      float curl=sin(11.*h-2.8*t)+.55*sin(18.*h-3.2*t);
      float base=st.x-.5+.12*curl*h;
      float wisp=sin(18.*h-3.4*t+3.*base);
      float swirl=base-(.071+h*.066)*wisp;
      float density=exp(-178.*swirl*swirl)+.68*exp(-160.*base*base);
      float a=smoothstep(.0,.091,h)*pow(1.-h,1.36);
      gl_FragColor=vec4(mix(vec3(1.,.83,.7),vec3(.56,.69,.76),mischief),.128*density*a);
    }`,
})
export function waft(x, y, z, w, h) {
  put(vapour, steam, 0xffffff, [x, y, z], [w, h, 1])
}
export function cocoa(x, y, z, side = 1) {
  put(cup, porcelain, scarlet, [x, y, z], [1, 1, 1])
  contact(x, y, z, 0.166)
  put(
    handle,
    porcelain,
    scarlet,
    [x + side * 0.054, y + 0.056, z],
    [1, 1, 1],
    [0, side === 1 ? 0 : PI, -PI * 0.615],
  )
  for (const h of [0.032, 0.103, 0.108])
    put(fineRing, gold, brass, [x, y + h, z], [h === 0.032 ? 0.05 : 0.053, 0.052, 0.052], [PI / 2, 0, 0])
  rod([x, y + 0.094, z], [x, y + 0.097, z], 0.049, 0x4e2410, porcelain)
  for (let i = 0; i < 3; i++) {
    const a = 2.1 * i
    cushion(x + 0.023 * cos(a), y + 0.101, z + 0.023 * sin(a), 0.021, 0.019, 0.024, cream, plain, [
      0,
      a,
      0.09,
    ])
  }
  waft(x, y + 0.107, z, 0.193, 0.232)
}

const spindle = turned(
  [
    [0, 0],
    [0.016, 0],
    [0.016, 0.039],
    [0.019, 0.046],
    [0.019, 0.054],
    [0.012, 0.061],
    [0.009, 0.115],
    [0.013, 0.21],
    [0.019, 0.26],
    [0.019, 0.273],
    [0.016, 0.28],
    [0.019, 0.284],
    [0.018, 0.294],
    [0.013, 0.303],
    [0.009, 0.356],
    [0.016, 0.395],
    [0.019, 0.4],
    [0.019, 0.42],
    [0.014, 0.423],
    [0.014, 0.55],
    [0, 0.55],
  ],
  16,
)
// Real loft in each seat pad, pulled down around the four covered buttons.
// Keep the pattern on the upper cloth and let the piping meet a plain gusset.
const seat = new T.PlaneGeometry(1, 1, 40, 40)
const seatColour = new T.BufferAttribute(new Float32Array(3 * seat.attributes.position.count), 3)
const pad = fabric.clone()
pad.vertexColors = true
for (let i = 0; i < seat.attributes.position.count; i++) {
  const u = 2 * seat.attributes.uv.getX(i) - 1
  const v = 2 * seat.attributes.uv.getY(i) - 1
  const fullness = Math.max(0, (1 - u ** 6) * (1 - v ** 6))
  const a = Math.abs(u) - 0.5,
    b = Math.abs(v) - 0.5
  const radius = a * a + b * b
  const stitch = Math.exp(-66 * radius)
  const gather = 0.0027 * Math.cos(6 * Math.atan2(a, b)) * Math.exp(-24 * radius)
  const height = 0.872 + 0.032 * Math.pow(fullness, 0.38) - 0.021 * stitch + gather
  const light = 0.82 + 0.18 * fullness - 0.28 * stitch + gather * 41
  seat.attributes.position.setXYZ(i, u * (0.226 - 0.016 * v ** 10), height, -v * (0.197 - 0.016 * u ** 10))
  seatColour.setXYZ(i, light, light, light)
}
seat.setAttribute('color', seatColour)
seat.computeVertexNormals()
function chair(x, z, side) {
  for (const s of [-1, 1]) {
    for (const step of [-1, 1]) turnedLeg(x + s * 0.191, 0.36, z + step * 0.177, 0.031, 0.461, walnut)
    rod([x + s * 0.194, 0.514, z - 0.177], [x + s * 0.194, 0.514, z + 0.177], 0.016, walnut, wood)
    rod([x - 0.19, 0.54, z + s * 0.177], [x + 0.19, 0.54, z + s * 0.177], 0.016, walnut, wood)
  }
  plank(x, 0.81, z, 0.503, 0.08, 0.477, 0x99522c, 0.022, 'rail')
  cushion(x, 0.86, z, 0.452, 0.039, 0.394, 0x671324, plain)
  put(seat, pad, 0xffffff, [x, 0, z], [1, 1, 1])
  piping(x, 0.873, z, 0.454, 0.396, 0.056, 0xe7c28c)
  for (const s of [-1, 1]) {
    // A pair of ties fixes the removable Christmas pad to the outer spindles.
    const u = x + s * 0.201
    const corner = z + side * 0.208
    put(fineRing, plain, 0x9f1428, [u, 0.867, corner], [0.019, 0.019, 0.019], [PI / 2, 0, 0])
    const ends = [u, 0.866, corner + 0.022 * side]
    rod([u, 0.866, corner], ends, 0.007, scarlet, plain)
    for (const direction of [-1, 1]) {
      orb(x + 0.113 * s, 0.887, z + 0.0985 * direction, 0.0098, 0x9c2c2b, plain, 0.0043, 0.0098)
      rod(ends, [u + 0.025 * direction, 0.814, corner + 0.018 * side], 0.005, scarlet, plain)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const u = x + 0.101 * i
    put(spindle, wood, walnut, [u, 0.837, z + side * 0.205], [1, 1, 1], [side * 0.09, 0, 0])
  }
  const back = z + side * 0.257
  plank(x, 1.391, back, 0.498, 0.107, 0.065, 0x8f4628, 0.017, 'rail', [side * 0.09, 0, 0])
  for (const s of [-1, 1]) {
    orb(x + s * 0.202, 1.451, z + side * 0.26, 0.026, walnut, wood)
    orb(x + s * 0.202, 1.472, z + side * 0.26, 0.012, brass, gold)
    // String inlay and small pegged joints are visible from either side.
    for (const face of [-1, 1]) {
      const edge = back + face * 0.0326 + side * s * 0.0024
      box(x, 1.391 + s * 0.027, edge, 0.408, 0.002, 0.0016, 0xd59854, wood)
      orb(x + s * 0.189, 1.391, back + face * 0.0323, 0.008, 0xb36a3e, wood, 0.008, 0.0016)
    }
  }
}

const biscuit = new T.Shape()
for (let i = 0; i < 12; i++) {
  const r = i % 2 === 0 ? 0.047 : 0.027
  const a = (i * PI) / 6
  const x = r * sin(a),
    y = r * cos(a)
  if (i === 0) biscuit.moveTo(x, y)
  else biscuit.lineTo(x, y)
}
biscuit.closePath()
const star = new T.ExtrudeGeometry(biscuit, {
  depth: 0.009,
  bevelSize: 0.002,
  bevelThickness: 0.002,
  bevelSegments: 2,
})
function cookie(x, y, z) {
  put(star, plain, 0xb06128, [x, y, z], [1, 1, 1], [-PI / 2, 0, 0])
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const r = i % 2 === 0 ? 0.034 : 0.018
    const at = (d, t) => [x + d * sin(t), y + 0.012, z + d * cos(t)]
    rod(at(r, a), at(0.052 - r, a + PI / 6), 0.002, cream)
  }
  orb(x, y + 0.014, z, 0.008, scarlet)
}
export function placeSetting(x, side) {
  const z = 1.71 + side * 0.31,
    y = 1.158
  chair(x, 1.71 + side * 0.76, side)
  contact(x, y, z, 0.363)
  put(cakePlate, decorated, 0xffffff, [x, y, z], [1, 1, 1])
  put(fineRing, gold, brass, [x, y + 0.036, z], [0.145, 0.145, 0.145], [PI / 2, 0, 0])
  cocoa(x + side * 0.257, y, z - side * 0.085, side)
  cookie(x - 0.042, y + 0.017, z - 0.021)
  cookie(x + 0.043, y + 0.017, z + 0.026)
  for (const s of [-1, 1]) {
    const u = x + 0.184 * s
    rod([u, y + 0.009, z + 0.11 * side], [u, y + 0.009, z - 0.084 * side], 0.006, brass, gold)
    orb(u, y + 0.009, z + 0.084 * side, 0.01, brass, gold, 0.005, 0.039)
    if (s === side) orb(u, y + 0.009, z - 0.079 * side, 0.019, brass, gold, 0.007, 0.039)
    else
      for (let k = -1; k <= 1; k++)
        rod(
          [u, y + 0.009, z - 0.048 * side],
          [u + k * 0.013, y + 0.009, z - 0.102 * side],
          0.003,
          brass,
          gold,
        )
  }
}

// Drape the runner over the two ends of the table without stretching
// its woven stars. Leave space between the porcelain and the cloth.
const runner = new T.PlaneGeometry(1, 1, 90, 18)
const uv = runner.attributes.uv
for (let i = 0; i < uv.count; i++) {
  const t = 2.52 * (uv.getX(i) - 0.5)
  const edge = Math.max(0, Math.abs(t) - 1.009)
  const ripple = sin(uv.getY(i) * 23 + 2 * t)
  const u =
    Math.sign(t) *
    (Math.min(Math.abs(t), 1.009) + (0.017 + edge * 0.068 * ripple) * (1 - Math.exp(-edge * 46)))
  runner.attributes.position.setXYZ(i, u, 1.172 - edge + ripple * 0.002, (0.5 - uv.getY(i)) * 0.276)
  uv.setX(i, uv.getX(i) * 8)
}
runner.computeVertexNormals()
const weave = fabric.map.clone()
weave.wrapS = T.RepeatWrapping
weave.needsUpdate = true
const linen = new T.MeshStandardMaterial({
  map: weave,
  side: T.DoubleSide,
  bumpMap: weave,
  bumpScale: 0.00051,
  roughness: 0.95,
})
export function setting() {
  // A thick lined runner with bound edges and short hand-tied fringe.
  box(-2.5, 1.164, 1.71, 2.018, 0.012, 0.274, 0x792228)
  put(runner, linen, 0xffffff, [-2.5, 0, 1.71], [1, 1, 1])
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 38; i++) {
      const t = i / 38
      const u = -2.5 + side * (1.009 + 0.017 + 0.251 * 0.068 * sin(t * 23 + 2 * side * 1.26))
      const v = 1.71 + (0.5 - t) * 0.276
      const h = 0.921 + sin(t * 23 + 2 * side * 1.26) * 0.002
      rod(
        [u, h + 0.001, v],
        [u + 0.004 * side, h - 0.031 - 0.005 * cos(i), v + 0.002 * sin(i * 3)],
        0.00255,
        i % 5 ? 0xe2bd84 : 0x97162a,
      )
    }
  }
  for (const s of [-1, 1]) for (const x of [-3.05, -1.98]) placeSetting(x, s)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = i * PI * 0.66
      const u = -2.5 + sign * (0.43 + i * 0.048)
      const twig = [u, 1.19, 1.71]
      rod(twig, [u + sign * 0.058, 1.191, 1.71], 0.004, walnut, wood)
      for (const s of [-1, 1])
        sprig(twig, [u + sign * 0.095, 1.201, 1.71 + s * (0.061 + 0.027 * sin(a))], 0.026, 0x225a37)
      orb(u, 1.196, 1.71 - 0.061 * sin(a), 0.014, scarlet, porcelain)
    }
  }
}

const candlestick = turned([
  [0, 0],
  [0.064, 0],
  [0.065, 0.011],
  [0.053, 0.018],
  [0.033, 0.022],
  [0.024, 0.037],
  [0.019, 0.04],
  [0.037, 0.048],
  [0.048, 0.049],
  [0.049, 0.055],
  [0.039, 0.058],
  [0, 0.058],
])
export function candle(x, y, z, h) {
  put(candlestick, gold, brass, [x, y, z], [1, 1, 1])
  contact(x, y, z, 0.15)
  const top = y + h + 0.03
  rod([x, y + 0.056, z], [x, top, z], 0.024, cream)
  for (let i = 0; i < 6; i++)
    orb(x + 0.022 * sin(i), top - 0.01, z + 0.022 * cos(i), 0.004, cream, plain, 0.011 + 0.009 * sin(17 * i))
  rod([x, top, z], [x, top + 0.021, z], 0.0021, 0x28201b)
  orb(x, top + 0.028, z, 0.011, 0xffdb87, glow, 0.019, 0.011)
  bulb(x, top + 0.024, z, 0.009)
  warm(x, top + 0.024, z, 0.396, 0.69)
}
