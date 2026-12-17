import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wire, bead } from './christmasSpruce.js'
import { powder } from './snowman.js'
import {
  V,
  put,
  box,
  block,
  lamp,
  rod,
  orb,
  wood,
  gold,
  plain,
  snow,
  frost,
  ground,
  PI,
  cos,
  sin,
  range,
} from './world.js'
import { gift, lantern, bow } from './christmas.js'

// Steam-bent ash and the narrow brass shoe follow one continuous profile.
function runner(inner, outer, depth) {
  const path = new T.Shape()
  path.moveTo(-0.831, -outer)
  path.lineTo(0, -outer)
  path.absarc(0, 0, outer, -PI / 2, 1.052, false)
  path.absarc(0, 0, inner, 1.052, -PI / 2, true)
  path.lineTo(-0.831, -inner)
  path.closePath()
  const shape = new T.ExtrudeGeometry(path, {
    depth,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
    curveSegments: 30,
  })
  shape.translate(0, 0, -depth / 2)
  return shape
}
const runnerWood = runner(0.249, 0.318, 0.052)
const shoe = runner(0.318, 0.328, 0.055)
const slat = new RoundedBoxGeometry(1.48, 0.064, 0.12, 2, 0.008)
const kernel = new T.SphereGeometry(1, 6, 4)
const unit = [1, 1, 1]
function tow(at, side) {
  const path = new T.CatmullRomCurve3([
    V(...at(0.808, 0.598, side * 0.211)),
    V(...at(0.864, 0.537, side * 0.181)),
    V(...at(1.012, 0.189, side * 0.139)),
    V(...at(1.186, 0.036, side * 0.122)),
    V(...at(1.451, 0.008, side * 0.102)),
    V(...at(1.563, 0.015, 0)),
  ])
  const frames = path.computeFrenetFrames(138, false)
  for (let j = 0; j < 3; j++) {
    const rope = path.getSpacedPoints(138)
    rope.forEach((p, i) => {
      const a = (j * 2 * PI) / 3 + i * 0.86
      p.addScaledVector(frames.normals[i], 0.006 * cos(a)).addScaledVector(
        frames.binormals[i],
        0.006 * sin(a),
      )
    })
    const braid = new T.TubeGeometry(new T.CatmullRomCurve3(rope), 176, 0.006, 5)
    put(braid, plain, j === 1 ? 0xecd3a3 : 0x8c1823, [0, 0, 0], unit)
  }
  for (let i = 0; i < 4; i++) {
    const w = side * (0.164 + 0.018 * i)
    put(ropeLoop, plain, i === 1 ? 0xffd6a0 : 0x9d1c29, at(0.808, 0.578, w), unit)
  }
}
const ropeLoop = new T.TorusGeometry(0.039, 0.009, 7, 24)

// A child's sled left by the path, with steamed ash runners and brass shoes.
function sled(x, z) {
  const y = ground(x, z)
  const ash = 0x934321,
    brass = 0xe8ae59
  const at = (u, v, w) => [x + u, y + v, z + w]
  for (const side of [-1, 1]) {
    const w = side * 0.27
    for (const u of [-0.51, 0.41]) {
      box(...at(u, 0.185, w), 0.078, 0.3, 0.058, ash, wood, [0, 0, 0.16])
      rod(at(u - 0.14, 0.066, w), at(u, 0.308, w), 0.013, brass, gold)
      orb(...at(u, 0.211, w + side * 0.028), 0.015, brass, gold)
    }
    put(runnerWood, wood, ash, at(0.667, 0.333, w), unit)
    put(shoe, gold, brass, at(0.667, 0.333, w), unit)
    for (let j = 0; j < 14; j++) {
      const a = j * 0.186
      bead(...at(0.667 + 0.3 * sin(a), 0.333 - 0.3 * cos(a), w + side * 0.029), 0.007, brass, gold)
    }
    for (let j = 0; j < 7; j++) {
      const u = -0.8 + j * 0.25
      bead(...at(u, 0.052, w + side * 0.029), 0.009, brass, gold)
      powder(...at(u, 0.008, w + side * 0.024), 0.136, 0.028 + 0.012 * cos(j), 0.045)
    }
    tow(at, side)
  }
  rod(at(0.818, 0.576, -0.31), at(0.818, 0.576, 0.31), 0.033, ash, wood)
  for (const u of [-0.51, 0.41]) box(...at(u, 0.31, 0), 0.073, 0.049, 0.664, ash, wood)
  for (let i = -2; i <= 2; i++) {
    put(slat, wood, i % 2 ? 0xa21b29 : 0xb52725, at(-0.06, 0.364, i * 0.131), unit)
    for (const side of [-1, 1]) {
      box(...at(-0.06, 0.3963, i * 0.131 + side * 0.042), 1.45, 0.001, 0.003, brass, gold)
    }
    for (const u of [-0.51, 0.41]) orb(...at(u, 0.397, i * 0.131), 0.012, brass, gold)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const a = i * 0.14
      powder(...at(-0.77 + a, 0.39, 0.306 * side), 0.09, 0.013 + 0.01 * sin(i * 0.78), 0.026)
    }
  }
  gift(...at(-0.432, 0.396, 0), 0.55, 0.355, 0x206243)
  gift(...at(-0.418, 0.754, 0), 0.346, 0.225, 0xb31d31)
  lantern(...at(0.352, 0.396, 0), 0.56)
  block(x, z, 1.76, 0.62)
}
sled(0.85, 8.65)
lamp(1.22, 0.91, 8.89, 0xffae45, 1.8, 2.4)

// Julenek with two bullfinches.
function sheaf(x, z) {
  const y = ground(x, z)
  const at = (u, v, w) => [x + u, y + v, z + w]
  rod(at(0, 0, 0), at(0, 1.73, 0), 0.051, 0x663f28, wood)
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4
    powder(...at(0.08 * cos(a), 0.016, 0.08 * sin(a)), 0.079, 0.048, 0.063)
  }
  for (let i = 0; i < 168; i++) {
    const a = i * 2.4,
      r = range(0.02, 0.28),
      h = range(1.704, 2.08) - r * 0.39
    const stalk = (t, v) => at(r * cos(a) * t, v, r * sin(a) * t)
    const straw = [0xe2c68b, 0xad7949, 0xcd9958][i % 3]
    wire(stalk(0.49, range(0.97, 1.11)), stalk(0.28, 1.42), 0.004, straw)
    wire(stalk(0.28, 1.42), stalk(0.477, (h + 1.42) / 2), 0.003, straw)
    wire(stalk(0.477, (h + 1.42) / 2), stalk(0.87, h), 0.003, straw)
    wire(stalk(0.87, h), stalk(1, h + 0.135), 0.003, straw)
    for (let j = 0; j < 12; j++) {
      const t = j / 12,
        angle = j * 2.4 + i,
        v = h + t * 0.103
      const p = stalk(0.87 + t * 0.13, v)
      const tilt = 0.42 - 0.2 * t
      const kernelCenter = [p[0] + 0.006 * cos(angle), p[1] + 0.011, p[2] + 0.006 * sin(angle)]
      put(
        kernel,
        plain,
        i % 2 ? straw : 0xe9bd76,
        kernelCenter,
        [0.0047, 0.014, 0.0047],
        [tilt, PI / 2 - angle, 0, 'YXZ'],
      )
      const tip = [p[0] + 0.011 * cos(angle), p[1] + 0.022, p[2] + 0.011 * sin(angle)]
      wire(
        tip,
        [tip[0] + 0.008 * cos(angle), tip[1] + 0.027 + 0.01 * sin(i * j), tip[2] + 0.008 * sin(angle)],
        0.00066,
        straw,
      )
    }
    if (i % 4 === 0) powder(...stalk(0.97, h + 0.117), 0.023, 0.013, 0.021)
  }
  rod(at(0, 1.31, 0), at(0, 1.42, 0), 0.108, 0xaf1023)
  for (const v of [1.319, 1.407]) {
    rod(at(0, v, 0), at(0, v + 0.004, 0), 0.109, 0xf3c674, gold)
  }
  bow(x, y + 1.37, z + 0.149, 0.235)
  rod(at(-0.39, 1.24, 0), at(0.41, 1.24, 0), 0.014, 0x665048, wood)
  rod(at(-0.363, 1.24, 0), at(-0.42, 1.28, -0.042), 0.006, 0x604030, wood)
  for (let i = 0; i < 225; i++) {
    const u = range(-0.38, 0.399),
      a = i * 2.4
    const p = at(u, 1.24 + 0.014 * cos(a), 0.014 * sin(a))
    wire(p, [p[0] + range(0.002, 0.017), p[1] + 0.0003, p[2] + 0.0003], 0.0008, i % 3 ? 0x3e2d29 : 0x957e66)
  }
  for (let i = 0; i < 55; i++) {
    const u = range(-0.38, 0.4)
    if (Math.abs(u) < 0.117 || Math.abs(u + 0.29) < 0.035 || Math.abs(u - 0.335) < 0.035) continue
    orb(...at(u, 1.254, range(-0.005, 0.005)), range(0.002, 0.005), 0xb3905a, plain, 0.002, 0.002)
  }
  block(x, z, 0.24, 0.24)
}
sheaf(7.6, 5.8)
lantern(7.12, 0.052, 6.21, 0.59)
lamp(7.22, 0.92, 6.39, 0xffca90, 0.79, 2.75)
lamp(7.71, 1.82, 6.41, 0xffead5, 1.18, 1.48)

// Scalloped snowdrifts soften the transition from the ploughed garden to the forest.
for (const side of [-1, 1]) {
  for (let i = 0; i < 88; i++) {
    const x = side * range(9.85, 11.1),
      z = range(-13, 14)
    if (side > 0 && z < 4) continue
    const h = range(0.12, 0.46)
    orb(x, ground(x, z) - 0.09, z, h * 2.45, frost, snow, h, h * 3.6)
  }
}
