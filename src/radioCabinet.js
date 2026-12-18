import * as T from 'three'
import { block, box, canvasMap, floor, gold, orb, PI, plain, put, rod } from './world.js'
import { contact, turnedLeg } from './interiorCraft.js'
import { plank, tableTop } from './interiorTimber.js'

const x = -0.105,
  z = 3.015,
  top = 1.034
// Right, up and out from the centre of the cabinet's footprint, facing into the room.
const at = (u, v, depth) => [x - u, top + v, z - depth]
export const radioBounds = new T.Box3(
  new T.Vector3(...at(0.32, 0, 0.159)),
  new T.Vector3(...at(-0.32, 0.35, -0.115)),
)

function receiverFace() {
  const map = canvasMap(1024, (ctx) => {
    ctx.canvas.height = 512
    // Two dark cones just visible through the gold and flax loudspeaker cloth.
    ctx.fillStyle = '#936843'
    ctx.fillRect(0, 0, 1024, 512)
    for (const u of [278, 746]) {
      const shade = ctx.createRadialGradient(u, 158, 24, u, 158, 150)
      shade.addColorStop(0, '#26120988')
      shade.addColorStop(0.83, '#1f1008aa')
      shade.addColorStop(1, '#1f100800')
      ctx.fillStyle = shade
      ctx.fillRect(u - 150, 8, 300, 300)
    }
    for (let u = 0; u < 1024; u += 8) {
      ctx.fillStyle = u % 32 ? '#eace97a8' : '#ffe3a9ed'
      ctx.fillRect(u, 0, 3, 324)
      ctx.fillStyle = '#301b1199'
      ctx.fillRect(u + 4, 0, 2, 324)
    }
    for (let v = 0; v < 324; v += 6) {
      ctx.fillStyle = v % 12 ? '#ffdfaa77' : '#341b11a0'
      ctx.fillRect(0, v, 1024, 2)
    }
    ctx.font = 'bold italic 54px Georgia, serif'
    ctx.shadowColor = '#230e04'
    ctx.shadowBlur = 5
    ctx.shadowOffsetY = 2
    ctx.fillStyle = '#ffe6a1'
    ctx.fillText('Duesund', 780, 292)
    ctx.shadowBlur = ctx.shadowOffsetY = 0

    const glass = ctx.createLinearGradient(0, 324, 0, 512)
    glass.addColorStop(0, '#171110')
    glass.addColorStop(0.24, '#334438')
    glass.addColorStop(1, '#0d1817')
    ctx.fillStyle = glass
    ctx.fillRect(0, 324, 1024, 188)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffdd93'
    ctx.font = '18px Georgia, serif'
    for (let tick = 0; tick <= 100; tick++) {
      const u = 172 + tick * 6.8
      ctx.fillRect(u, 366, 2, tick % 5 ? 8 : 18)
      if (tick % 10 === 0) ctx.fillText(88 + tick / 5, u, 361)
    }
    ctx.fillRect(159, 388, 706, 2)
    ctx.fillRect(159, 426, 706, 2)
    ctx.font = 'bold 19px Georgia, serif'
    const stations = ['OSLO', 'STOCKHOLM', 'VENEZIA', 'LONDON', 'PARIS']
    stations.forEach((name, index) => ctx.fillText(name, 230 + 141 * index, 415))
    ctx.fillStyle = '#fb6537'
    ctx.fillRect(510, 334, 5, 110)
  })
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ map, roughness: 0.56, emissiveMap: map, emissive: 0xffc07a })
}

export function buildRadio() {
  tableTop(x, top, z, 0.96, 0.416, 3)
  for (const u of [-0.334, 0.334]) {
    for (const depth of [-0.115, 0.115]) {
      turnedLeg(x + u, floor, z + depth, 0.037, top - floor - 0.056, 0x80472a)
    }
  }
  plank(...at(0, -0.116, 0.15), 0.57, 0.103, 0.026, 0xb06a3e)
  rod(at(0, -0.116, 0.163), at(0, -0.116, 0.19), 0.009, 0xac743a, gold)
  orb(...at(0, -0.116, 0.19), 0.018, 0xe0b36a, gold, 0.018, 0.011)
  block(x, z, 0.96, 0.416, floor, top + 0.35)

  contact(x, top, z, 0.89, 0.4)
  plank(...at(0, 0.014, 0), 0.56, 0.028, 0.194, 0x381913)
  plank(...at(0, 0.184, 0), 0.64, 0.332, 0.23, 0x894226, 0.029, 'rail')
  const brass = 0xe4b66a
  const face = receiverFace()
  const dial = new T.CylinderGeometry(1, 1, 1, 36).rotateX(PI / 2)
  const knob = (u, v, depth, radius, length, color, material = plain) =>
    put(dial, material, color, at(u, v, depth), [radius, radius, length])
  put(new T.PlaneGeometry(0.574, 0.272), face, 0xffffff, at(0, 0.184, 0.116), [1, 1, 1], [0, PI, 0])
  for (const v of [0.048, 0.148, 0.32]) {
    box(...at(0, v, 0.117), 0.58, 0.005, 0.006, brass, gold)
  }
  for (const side of [-1, 1]) {
    box(...at(side * 0.288, 0.184, 0.117), 0.005, 0.272, 0.006, brass, gold)
    const u = side * 0.242
    knob(u, 0.097, 0.119, 0.042, 0.008, brass, gold)
    knob(u, 0.097, 0.137, 0.036, 0.03, 0x2b1814)
    knob(u, 0.097, 0.153, 0.03, 0.004, brass, gold)
    knob(u, 0.097, 0.156, 0.026, 0.002, 0xe7c994)
    box(...at(u, 0.116, 0.158), 0.002, 0.013, 0.002, 0x513220)
  }
  for (let key = -3; key <= 3; key++) {
    plank(...at(key * 0.04, 0.06, 0.134), 0.037, 0.017, 0.038, key ? 0xffe8bf : 0x9f4732, 0.004)
  }
  const jewel = new T.MeshStandardMaterial({ emissive: 0x38ef98, roughness: 0.17 })
  knob(-0.248, 0.28, 0.119, 0.023, 0.008, brass, gold)
  orb(...at(-0.248, 0.28, 0.123), 0.018, 0x194230, jewel, 0.018, 0.007)
  return (playing) => {
    face.emissiveIntensity = playing ? 0.43 : 0.04
    jewel.emissiveIntensity = playing ? 1.35 : 0
  }
}
