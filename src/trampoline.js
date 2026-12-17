import * as T from 'three'
import { trampoline } from './jump.js'
import { PI, sin, cos, V, put, canvasMap, gold, plain, ground, rod, orb, bulb } from './world.js'
import { bow, sprig } from './trimmings.js'

const { x, y, z, rim, mat } = trampoline
export function trampolineView(aspect) {
  const distance = Math.min(9, Math.max(4.8, 3.7 / aspect))
  return [x - 0.65, z + distance, -Math.atan2(0.65, distance), 0.11]
}
const tau = 2 * PI
const brass = 0xe6ac4b
const steel = 0xb4b9b8
const at = (angle, radius, height = y) => [x + radius * sin(angle), height, z + radius * cos(angle)]

// Eight lozenges form a Selburose. The dashed rings are stitching in the webbing.
function webbing(ctx, size) {
  ctx.fillStyle = '#123932'
  ctx.fillRect(0, 0, size, size)
  ctx.translate(size / 2, size / 2)
  const flax = '#ffedbd',
    red = '#ed3241',
    honey = '#ebb253'
  function diamond(distance, length, width, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, distance - length)
    ctx.lineTo(width, distance)
    ctx.lineTo(0, distance + length)
    ctx.lineTo(-width, distance)
    ctx.fill()
  }
  function ring(radius, width, color, dash = []) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.setLineDash(dash)
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, tau)
    ctx.stroke()
  }
  ring(443, 60, '#a3182a')
  for (const radius of [406, 480]) ring(radius, 7, honey)
  for (const radius of [389, 498]) ring(radius, 3, flax, [6, 5])
  for (let $_ = 0; $_ < 48; $_++) {
    diamond(443, 27, 19, flax)
    diamond(443, 12, 8, red)
    ctx.rotate(tau / 48)
  }
  for (let $_ = 0; $_ < 8; $_++) {
    diamond(205, 158, 76, flax)
    diamond(205, 117, 54, '#19483e')
    diamond(205, 89, 39, red)
    diamond(205, 37, 16, honey)
    ctx.rotate(PI / 8)
    diamond(313, 49, 18, honey)
    diamond(313, 18, 48, honey)
    diamond(227, 15, 10, flax)
    ctx.rotate(PI / 8)
  }
  ring(16, 27, honey)
  // Interlaced strips in the close-up view.
  ctx.fillStyle = '#00182435'
  for (let $_ = -512; $_ < 512; $_ += 4) {
    ctx.fillRect($_, -512, 1, size)
    ctx.fillRect(-512, $_, size, 1)
  }
}

function pad() {
  const tube = 0.13
  const radius = rim - tube
  // Skew both ends of the stripes around the tube, like a peppermint stick.
  const stripe = new T.TorusGeometry(radius, tube, 18, 8, tau / 48)
  const points = stripe.attributes.position
  for (let $_ = 0; $_ < points.count; $_++) {
    const angle = points.getZ($_) * 0.53
    const u = points.getX($_),
      v = points.getY($_)
    points.setXY($_, u * cos(angle) - v * sin(angle), v * cos(angle) + u * sin(angle))
  }
  stripe.rotateX(-PI / 2)
  for (let $_ = 0; $_ < 48; $_++) {
    const angle = ($_ * tau) / 48
    put(stripe, plain, $_ % 2 ? 0xfff0cb : 0xc81026, [x, y, z], [1, 0.69, 1], [0, angle, 0])
    const strand = angle + PI / 48
    orb(...at(strand, rim, y - 0.008), 0.037, brass, gold)
    bulb(...at(strand, rim + 0.03, y - 0.008), 0.04)
  }
}

function springs() {
  const turns = Array.from({ length: 61 }, (_, index) => {
    const angle = (index * tau) / 10
    return V(0.016 * cos(angle), 0.016 * sin(angle), (0.19 * index) / 60)
  })
  const coil = new T.TubeGeometry(new T.CatmullRomCurve3(turns), 60, 0.004, 5)
  for (let $_ = 0; $_ < 64; $_++) {
    const angle = ($_ * tau) / 64
    put(coil, gold, steel, at(angle, mat), [1, 1, 1], [0, angle, 0])
  }
}

function frame() {
  const rail = rim - 0.13
  for (let $_ = 0; $_ < 8; $_++) {
    const angle = ($_ * tau) / 8
    const feet = [-1, 1].map((side) => {
      const leg = angle + side * 0.21
      const [u, , v] = at(leg, rail)
      const foot = [u, ground(u, v) + 0.024, v]
      rod(foot, at(leg, rail, y - 0.08), 0.035, steel, gold)
      rod(at(leg, rail, y - 0.18), at(leg, rail, y - 0.07), 0.047, brass, gold)
      orb(...foot, 0.062, 0x1b2429, plain, 0.05, 0.062)
      return foot
    })
    rod(feet[0], feet[1], 0.031, steel, gold)
    for (const side of [-1, 1]) {
      const start = at(angle, rim - 0.02, y - 0.11)
      for (const h of [0.17, 0.24, 0.31]) {
        sprig(start, at(angle + side * 0.15, rim - 0.04, h), 0.15, 0x175932)
      }
      orb(...at(angle + side * 0.077, rim, y - 0.14), 0.043, brass, gold)
    }
    bow(...at(angle, rim + 0.027, y - 0.093), 0.32, angle)
  }
}

export function buildTrampoline() {
  const map = canvasMap(1024, webbing)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const fabric = new T.MeshStandardMaterial({ map, roughness: 0.85, side: T.DoubleSide })
  put(new T.CircleGeometry(mat, 128), fabric, 0xffffff, [x, y, z], [1, 1, 1], [-PI / 2, 0, 0])
  for (const [radius, height, width, tint] of [
    [mat, y, 0.019, brass],
    [rim - 0.13, y - 0.092, 0.04, 0x1b4936],
    [rim - 0.007, y - 0.046, 0.012, brass],
  ]) {
    put(new T.TorusGeometry(radius, width, 10, 128), gold, tint, [x, height, z], [1, 1, 1], [-PI / 2, 0, 0])
  }
  pad()
  springs()
  frame()
}
