import { treeCrown } from './treeSpirit.js'
import { clock as spellClock, mischief } from './spell.js'
import { warm } from './illumination.js'
import * as T from 'three'
import {
  PI,
  sin,
  cos,
  put,
  box,
  rod,
  orb,
  gold,
  glow,
  snow,
  bulb,
  range,
  random,
  block,
  ground,
  frost,
} from './world.js'
import './winter.js'
import { spruce, sprig as shoot, wire, bead } from './christmasSpruce.js'
import { basket, bauble, pinecone, citrus } from './heirlooms.js'
import { sprig, bow, star, wrapping, lid, label, stock } from './trimmings.js'
const red = 0xbc1020,
  ruby = 0x970817,
  brass = 0xfdb93d,
  pine = 0x216f35,
  cream = 0xfff0c4
function wreath(x, y, z, r, a = 0) {
  for (let i = 0; i < 100; i++) {
    const t = (i * PI) / 50
    const at = (k, d, turn = 0) => {
      const u = cos(t + turn) * k * r,
        v = sin(t + turn) * k * r
      return [x + u * cos(a) + sin(a) * d, y + v, z - u * sin(a) + d * cos(a)]
    }
    // Bundle the cut shoots in the same direction, alternating the tips
    // between the inner and outer edges of the hoop.
    const radius = range(1.07, 1.38),
      depth = range(0.02, 0.13)
    const start = at(1, 0.024)
    shoot(start, at(radius, depth, 0.24), r * 0.207, pine, t)
    shoot(start, at(0.77 + 0.06 * sin(i * 8), depth, 0.18), r * 0.158, 0x327143, i * 2.4)
    shoot(start, at(0.91 + 0.12 * sin(i * 7), 0.14, 0.38), r * 0.186, i % 2 ? 0x3a783d : 0x12522d, t + 0.44)
    sprig(start, at(1.13, 0.102, 0.31), r * 0.147, 0x0f5829)
    if (i % 5 === 3) bulb(...at(1.037, 0.154), r * 0.044)
    if (i % 5 === 1) {
      const offset = range(0.86, 1.1)
      if (i % 25 === 1) citrus(...at(0.994, 0.156), 0.129 * r, a)
      else bauble(...at(offset, 0.158), r * 0.105, i % 3 ? red : brass)
    }
    if (i % 13 === 3) pinecone(...at(1.214, 0.149), 0.12 * r, a)
    if (i % 8 === 2)
      for (const side of [-1, 0, 1]) {
        bead(...at(0.847 + 0.061 * cos(side * 2.4), 0.133, side * 0.055), 0.047 * r, red, gold)
      }
  }
  bow(x + sin(a) * 0.235, y - r * 0.917, z + cos(a) * 0.235, r * 1.08, a)
}
function garland(fn, n) {
  const vertical = Math.abs(fn(1)[1] - fn(0)[1]) > 1
  for (let i = 0; i <= n; i++) {
    const p = fn(i / n)
    if (i < n) rod(p, fn((i + 1) / n), 0.035, 0x073720)
    for (let j = 0; j < (vertical ? 12 : 7); j++) {
      const t = random() * PI * 2
      sprig(
        p,
        [p[0] + 0.16 * cos(t), p[1] + range(-0.17, 0.09), p[2] + 0.15 * sin(t)],
        0.073,
        j % 2 ? 0x216239 : pine,
      )
    }
    if (i % 6 === 2) pinecone(p[0] + 0.07, p[1] - 0.052, p[2] + 0.103, 0.044, i * 2.4)
    if (i % 7 === 0)
      for (const side of [-1, 0, 1]) {
        bead(
          p[0] + 0.114 + side * 0.027,
          p[1] + 0.047 + 0.019 * cos(side * 3),
          p[2] + 0.085 - side * 0.02,
          0.024,
          red,
          gold,
        )
      }
    if (i % 3 === 0) {
      const shift = vertical ? 0.094 : 0
      bauble(
        p[0] + shift,
        p[1] - 0.112,
        p[2] + shift * (i % 2 ? -0.68 : 0.14),
        0.073,
        i % 2 ? brass : red,
        i % 12 === 0,
      )
    }
    if (i % 2 === 0) bulb(p[0] + 0.08, p[1] - 0.025, p[2] + 0.104, 0.029)
  }
}
function lights(a, b, n) {
  for (let i = 0; i <= n; i++) {
    const p = a.map((v, k) => v + ((b[k] - v) * i) / n)
    bulb(...p, 0.029)
  }
}
for (const s of [-1, 1]) {
  lights([-4.92, 3.09, 3.82 * s], [4.92, 3.09, 3.82 * s], 83)
  for (const end of [-1, 1]) lights([4.96 * end, 6.4, 0], [4.96 * end, 3.15, 3.8 * s], 40)
  for (let j = 0; j < 4; j++) {
    const start = -4.65 + j * 2.325
    garland((t) => [start + 2.325 * t, 3.04 - 0.31 * sin(PI * t), 3.63 * s], 32)
    bow(start, 3, 3.78 * s, 0.53)
  }
  bow(4.65, 3, 3.78 * s, 0.53)
  wreath(4.71 * s, 2.98, 0, 0.55, (s * PI) / 2)
  star(4.67 * s, 4.35, 0, 0.34, (s * PI) / 2)
}
// A hanging paper star framed by two swags along each bargeboard.
for (const side of [-1, 1]) {
  const x = side * 4.86
  rod([x, 6.34, 0], [x, 5.67, 0], 0.008, brass, gold)
  star(x, 5.45, 0, 0.36, (side * PI) / 2)
  for (const end of [-1, 1]) {
    const at = (t) => [x, 5.98 - 2.24 * t - 0.49 * sin(PI * t), end * (0.38 + t * 2.7)]
    for (let i = 0; i < 42; i++) {
      wire(at(i / 42), at((i + 1) / 42), 0.009, brass, gold)
      if (i % 2 === 0) bulb(...at(i / 42), 0.024)
      if (i % 7 === 0) bauble(...at(i / 42), 0.057, i % 2 ? red : brass, true)
    }
  }
}
wreath(0, 2.13, 3.58, 0.57)
for (const [x, w] of [
  [-2.32, 2.03],
  [2.43, 1.28],
]) {
  garland((t) => [x + w * (t - 0.5), 1.19, 3.62], 22)
  star(x, 1.97, 3.51, 0.285)
  wire([x, 2.25, 3.51], [x, 2.51, 3.51], 0.004, brass, gold)
  box(x, 1.328, 3.45, 0.958, 0.041, 0.109, 0x922112)
  box(x, 1.349, 3.45, 0.937, 0.009, 0.095, brass, gold)
  for (let i = -3; i <= 3; i++) {
    const h = 0.32 - 0.051 * Math.abs(i)
    const cx = x + i * 0.135
    rod([cx, 1.35, 3.45], [cx, 1.398, 3.45], 0.034, brass, gold)
    rod([cx, 1.385, 3.45], [cx, 1.396, 3.45], 0.05, brass, gold)
    rod([x + i * 0.135, 1.32, 3.45], [x + i * 0.135, 1.32 + h, 3.45], 0.022, cream)
    bulb(x + i * 0.135, 1.34 + h, 3.45, 0.025)
  }
  warm(x, 1.87, 3.54, 1.12, 0.95)
}
star(4.64, 1.87, -1.04, 0.31, PI / 2)
garland((t) => [4.91, 2.73, -5.84 + t * 2.56], 36)
for (const z of [-5.26, -3.72]) garland((t) => [4.68, 0.36 + 2.27 * t, z], 27)
bow(5.075, 2.68, -4.45, 0.72, PI / 2)
garland((t) => [-5.03 + 3.65 * t, 1.34 - 0.21 * Math.abs(sin(PI * t * 2)), 5.96], 46)
garland((t) => [-5.19, 1.27, 3.43 + t * 2.4], 30)
for (const x of [-5, -3.21, -1.38]) bow(x, 1.3, 6.04, 0.54)
// Parcel ribbons lie against the paper below the lip, then step over the lid.
export function gift(x, y, z, w, h, color, a = 0) {
  const ribbon = color === cream ? 0xb7162d : brass
  const at = (u, v, d) => [x + w * (u * cos(a) + d * sin(a)), y + h * v, z + w * (d * cos(a) - u * sin(a))]
  function panel(u, v, d, width, height, depth, tint, mat) {
    box(...at(u, v, d), width * w, height * h, depth * w, tint, mat, [0, a, 0])
  }
  panel(0, 0.46, 0, 1, 0.92, 0.84, color, wrapping)
  panel(0, 0.861, 0, 1.019, 0.02, 0.862, 0x421920, lid)
  panel(0, 0.935, 0, 1.05, 0.13, 0.89, color, lid)
  panel(0, 0.892, 0, 1.052, 0.011, 0.892, ribbon, gold)
  for (const side of [-1, 1]) {
    panel(0, 0.43, side * 0.421, 0.15, 0.86, 0.005, ribbon, gold)
    panel(side * 0.501, 0.43, 0, 0.005, 0.86, 0.14, ribbon, gold)
  }
  panel(0, 0.936, 0, 0.15, 0.139, 0.894, ribbon, gold)
  panel(0, 0.936, 0, 1.054, 0.144, 0.14, ribbon, gold)
  // A double loop pinned near the edge keeps the stacked sled parcels clear.
  const [bx, by, bz] = at(0, 0.985, 0.451)
  bow(bx, by, bz, 0.38 * w, a)
  const tagAngle = a - 0.23
  put(
    label,
    stock,
    0xffffff,
    at(0.246, 1.009, 0.222),
    [w * 0.33, w * 0.191, 1],
    [-PI / 2, tagAngle, 0, 'YXZ'],
  )
  for (const s of [-1, 1]) {
    const point = at(-0.19 + s * 0.082, 1.028, 0.26 + s * 0.102)
    sprig(at(0, 1.035, 0.39), point, 0.054 * w, pine)
    orb(...at(-0.094 + s * 0.026, 1.059, 0.329), 0.031 * w, ruby, gold)
  }
}
function decorate(x, y, z, h) {
  const at = spruce(x, y, z, h)
  let cable
  for (let i = 0; i < 470; i++) {
    const t = 0.105 + i * 0.00186,
      a = t * PI * 19
    const wave = 0.009 * sin(4 * a) + 0.004 * sin(18 * a)
    const p = at(t + wave, a, 1.145)
    const socket = at(t + wave, a, 1.102)
    if (cable) wire(cable, socket, h * 0.00079, 0x214127)
    cable = socket
    if (i % 2 === 0) wire(socket, p, 0.0023 * h, 0x29412a)
    if (i % 2 === 0) bulb(...p, h * 0.0067, i % 14 ? 0xffe3a1 : 0xff5331)
    if (i % 3 === 0) {
      const u = t + 0.021 * sin(i * 0.56)
      const angle = a + 1.4
      const r = h * range(0.011, 0.023) * (1 - t * 0.42)
      const center = at(u, angle, 1.17)
      const [cx, cy, cz] = center
      const heart = i % 21 === 0 && t < 0.87
      const elongated = i % 5 === 0
      const neck = r * (heart ? 2.36 : elongated ? 2.04 : 1.35)
      const twig = at(Math.min(0.995, u + neck / h + 0.014), angle, 0.89)
      const holder = [cx, cy + neck + h * 0.009, cz]
      wire(twig, holder, h * 0.00128, 0x42331e)
      sprig(twig, holder, h * 0.009, pine)
      wire(holder, [cx, cy + neck, cz], h * 0.00054, brass, gold)
      if (heart) basket(...center, r * 1.72, PI / 2 - angle)
      else bauble(...center, r, [red, brass, 0xf9e1ab, ruby][i % 4], elongated)
    }
    if (i % 31 === 0 && t < 0.85) bow(...at(t, a + 2.3, 1.15), h * 0.094, -a - 0.73)
  }
  // Gilded strings sag between the outermost branch tips.
  let lastBead
  for (let i = 0; i < 420; i++) {
    const u = i / 420
    const t = 0.122 + 0.746 * u - 0.026 * Math.abs(sin(PI * 27 * u))
    const angle = u * PI * 12
    const p = at(t, angle, 1.154)
    if (lastBead) wire(lastBead, p, h * 0.00087, brass, gold)
    lastBead = p
    bead(...p, h * 0.0045, i % 4 ? brass : cream, gold)
    if (i % 12 === 0) bulb(...p, h * 0.004, 0xffd79c)
  }
  star(x, y + h * 0.987, z, h * 0.088, 0.48)
}
export function festiveTree(x, y, z, h) {
  treeCrown(x, y, z, h, () => decorate(x, y, z, h))
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      w = range(0.32, 0.57) * h * 0.21
    gift(
      x + h * 0.29 * cos(a),
      y,
      z + h * 0.29 * sin(a),
      w,
      w * range(0.61, 1.22),
      [red, 0x106047, 0x983038, cream][i % 4],
      PI / 2 - a + 0.12 * sin(6.4 * i),
    )
  }
  block(x, z, h * 0.47, h * 0.47, y - 0.15, y + h)
}
festiveTree(-6, 0.1, 5.5, 5.6)
const hoop = new T.TorusGeometry(1, 0.087, 6, 22)
const glass = new T.MeshBasicMaterial({
  color: 0xffb143,
  transparent: true,
  opacity: 0.145,
  depthWrite: false,
})
// Light passes through the wax near its molten edge, leaving a cooler base.
const waxProfile = [
  [0, 0.091],
  [0.07, 0.091],
  [0.073, 0.098],
  [0.073, 0.261],
  [0.07, 0.275],
  [0.066, 0.278],
  [0.061, 0.271],
  [0.045, 0.265],
  [0, 0.265],
]
const candle = new T.LatheGeometry(
  waxProfile.map(([r, h]) => new T.Vector2(r, h)),
  28,
)
const tones = []
for (let i = 0; i < candle.attributes.position.count; i++) {
  const t = (candle.attributes.position.getY(i) - 0.09) / 0.19
  tones.push(0.44 + t * t * 1.8, 0.16 + t * t * 0.87, 0.038 + t * t * 0.26)
}
candle.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
const wax = new T.MeshBasicMaterial({ vertexColors: true })
const flame = new T.LatheGeometry(
  [
    [0, 0],
    [0.011, 0.006],
    [0.018, 0.018],
    [0.019, 0.026],
    [0.014, 0.044],
    [0.01, 0.054],
    [0, 0.091],
  ].map(([r, h]) => new T.Vector2(r, h)),
  15,
)
const flameLight = new T.ShaderMaterial({
  uniforms: { spellClock, mischief },
  vertexShader: `
    uniform float spellClock;
    varying float heat;
    void main(){
      vec3 p=position;
      float phase=7.*spellClock+dot(instanceMatrix[3].xyz,vec3(9.,1.,.7));
      float flicker=sin(phase)*.53+sin(phase*2.29)*.24+cos(phase*3.08)*.23;
      heat=p.y*11.;
      p.x+=heat*heat*.021*flicker;
      p.y*=1.+.14*flicker;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
  fragmentShader: `
    varying float heat;
    uniform float mischief;
    void main(){
      vec3 core=mix(vec3(4.,2.7,1.4),vec3(3.,.47,.017),heat);
      core=mix(vec3(.42,.09,.38),core,smoothstep(.04,.27,heat));
      gl_FragColor=vec4(mix(core,core*vec3(.71,.46,.34),mischief),1.);
    }`,
})

function lantern(x, y, z, h) {
  const k = h / 0.65
  const iron = 0x332630
  const pos = (a, b, c) => [x + k * a, y + k * b, z + k * c]
  box(...pos(0, 0.29, 0), 0.24 * k, 0.41 * k, 0.24 * k, 0xffc45c, glass)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      box(...pos(a * 0.125, 0.29, b * 0.125), 0.024 * k, 0.42 * k, 0.024 * k, iron)
      rod(pos(a * 0.125, 0.49, b * 0.125), pos(0, 0.36, b * 0.125), 0.007 * k, brass, gold)
      rod(pos(a * 0.125, 0.49, b * 0.125), pos(a * 0.125, 0.36, 0), 0.007 * k, brass, gold)
      rod(pos(a * 0.125, 0.09, b * 0.125), pos(a * 0.125, 0.18, 0), 0.008 * k, iron)
      rod(pos(a * 0.125, 0.09, b * 0.125), pos(0, 0.18, b * 0.125), 0.008 * k, iron)
    }
  for (const level of [0.065, 0.51]) {
    box(...pos(0, level, 0), 0.315 * k, 0.056 * k, 0.315 * k, iron)
    box(...pos(0, level + 0.011, 0), 0.326 * k, 0.01 * k, 0.326 * k, brass, gold)
  }
  rod(pos(0, 0.52, 0), pos(0, 0.64, 0), 0.093 * k, iron)
  for (let i = 0; i < 9; i++) {
    const a = (2 * PI * i) / 9
    orb(...pos(0.092 * cos(a), 0.584, 0.092 * sin(a)), 0.013 * k, 0xffbb52, glow, 0.024 * k)
  }
  if (y < 1) orb(...pos(0, 0.54, 0), 0.213 * k, frost, snow, 0.046 * k)
  put(hoop, gold, brass, pos(0, 0.715, 0), [0.09 * k, 0.09 * k, 0.09 * k], [0, 0.64, 0])
  put(candle, wax, 0xffffff, [x, y, z], [k, k, k])
  rod(pos(0, 0.265, 0), pos(0.006, 0.297, 0), 0.003 * k, iron)
  put(flame, flameLight, 0xffffff, pos(0.005, 0.283, 0), [k, k, k])
  for (const level of [0.531, 0.631]) rod(pos(0, level, 0), pos(0, level + 0.014, 0), 0.103 * k, brass, gold)
  for (const side of [-1, 1]) {
    bead(...pos(0.128 * side, 0.391, 0.129), 0.014 * k, brass, gold)
    bead(...pos(0.128 * side, 0.178, 0.129), 0.014 * k, brass, gold)
  }
  warm(...pos(0, 0.325, 0), 0.74 * k, 0.92)
}
for (const [x, z] of [
  [6.58, 1.7],
  [3.8, 5.5],
  [5, -5.4],
  [-1.39, 6.3],
  [7, -4.1],
  [4.8, 3.6],
  [2, 7.6],
  [-4.8, 7],
]) {
  lantern(x, ground(x, z), z, 0.64)
  block(x, z, 0.29, 0.29)
}
export { garland, bow, star, wreath, lantern }
