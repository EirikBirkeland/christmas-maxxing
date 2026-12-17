import { nativity } from './nativity.js'
import { tableTop, plank } from './interiorTimber.js'
import { chimneyBreast, stockings } from './interiorHearth.js'
import { setting, candle, cocoa } from './interiorTable.js'
import { turnedLeg } from './interiorCraft.js'
import { kitchen } from './interiorKitchen.js'
import { decorateBedroom, book, dresser } from './interiorLoft.js'
import { sofa, eiderdown } from './interiorLinen.js'
import { warm } from './illumination.js'
import { railway } from './interiorRailway.js'
import { fabric, blue, rug } from './interiorTextiles.js'
import { dance } from './interiorFire.js'
import './interiorDetails.js'
import {
  assembly,
  lamp,
  orb,
  box,
  rod,
  block as obstacle,
  bulb,
  wood,
  plain,
  glow,
  gold,
  PI,
  sin,
  cos,
  floor,
  loft,
} from './world.js'
import { garland, wreath, festiveTree, lantern } from './christmas.js'
function block(x, z, w, d, min = 0, max = loft) {
  obstacle(x, z, w, d, min, max)
}
const dark = 0x593122,
  red = 0x961629,
  cream = 0xffe5ac,
  brass = 0xe8a435
lamp(2, 2.24, 1.55, 0xffae62, 9, 5)
lamp(-2.4, 2.24, 1.55, 0xffa451, 9, 5)
lamp(3.48, 2.1, -4.5, 0xffac56, 6, 3.8)
lamp(0, 4.7, 0, 0xffbb78, 8, 6)
lamp(-5.46, 2.83, 7.44, 0xffba71, 4.3, 5)
lamp(-1.5, 2.22, -2.26, 0xffac50, 7, 5)
lamp(6.07, 2.22, -3.58, 0xffa64d, 5, 4)
const flame = lamp(4, 1.02, 1.73, 0xff7124, 4, 3.35, true)
function legs(x, y, z, w, h, d) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) turnedLeg(x + a * w * 0.42, y, z + b * d * 0.4, d < 0.5 ? 0.033 : 0.049, h, dark)
}
function pendant(x, z, top, y) {
  rod([x, y, z], [x, top, z], 0.012, dark)
  rod([x, y - 0.19, z], [x, y + 0.24, z], 0.31, red, plain, true)
  rod([x, y + 0.135, z], [x, y + 0.26, z], 0.062, brass, gold)
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18
    orb(x + 0.262 * sin(a), y - 0.127, z + 0.262 * cos(a), 0.016, cream, glow)
  }
  rod([x, y - 0.22, z], [x, y - 0.18, z], 0.3, brass, gold)
  bulb(x, y - 0.23, z, 0.101)
  warm(x, y - 0.29, z, 0.57, 0.46)
}
pendant(-2.45, 1.63, 3, 2.45)
pendant(2.23, -1.32, 3, 2.56)
pendant(1.29, 0, 6.24, 5.4)
pendant(3.25, -4.47, 2.8, 2.62)
festiveTree(1.36, 0.36, 2.136, 2.49)
const train = railway(1.36, 2.136)
// Brick hearth, mantel and three knitted stockings
block(4.05, 1.5, 1, 1.96)
chimneyBreast()
wreath(3.977, 2.675, 1.5, 0.222, -PI / 2)
export const crib = assembly(nativity)
garland((t) => [3.406, 1.692, 0.43 + t * 2.17], 26)
stockings()
let trainStart = 0
export function showTrain() {
  trainStart = performance.now() / 1000 + 1.12
}
export function flicker(t) {
  flame.intensity = 2.45 * dance(t)
  train(t - trainStart)
}
// Reading nook
rug(2.32, 0.376, -0.92, 2.69, 2.46, fabric)
legs(2.48, 0.36, -1.74, 2, 0.24, 0.78)
sofa()
block(2.48, -1.77, 2.3, 0.88)
legs(2.48, floor, -0.63, 1.36, 0.44, 0.61)
tableTop(2.48, 0.872, -0.63, 1.44, 0.67, 4)
block(2.48, -0.63, 1.44, 0.66)
cocoa(2.03, 0.872, -0.61)
candle(2.28, 0.874, -0.63, 0.14)
book(2.74, 0.872, -0.63, 0.225, 0.28, 0.05, 0.17, 2)
festiveTable()
function festiveTable() {
  rug(-2.51, 0.38, 1.74, 2.9, 2.32, blue)
  legs(-2.5, floor, 1.71, 2, 0.77, 0.93)
  tableTop(-2.5, 1.158, 1.71, 2.02, 0.99, 6)
  setting()
  block(-2.5, 1.71, 2.08, 1.09)
  for (let i = 0; i < 3; i++) candle(-2.72 + i * 0.22, 1.173, 1.71, i === 1 ? 0.34 : 0.21)
  for (const s of [-1, 1])
    for (const x of [-3.05, -1.98]) {
      block(x, 1.71 + s * 0.76, 0.47, 0.49)
    }
}
kitchen()
block(-1.74, -2.89, 5.16, 0.8)
garland((t) => [-4 + 4.7 * t, 2.72 - 0.1 * sin(t * PI * 3), -3.05], 52)
for (const side of [-1, 1]) {
  const x = side * 3.52
  // Beds run under the low eaves, leaving a passage along the ridge.
  legs(x, loft, 1.48, 1.18, 0.28, 2.01)
  plank(x, 3.4, 1.48, 1.24, 0.21, 2.06, dark, 0.009)
  eiderdown(x, side)
  decorateBedroom(x, side)
  block(x, 1.48, 1.24, 2.06, loft, 4)
  dresser(x, loft, -1.52)
  block(x, -1.52, 1.23, 0.55, loft, 4)
  lantern(x, 3.78, -1.52, 0.46)
  lamp(x, 4.33, -1.43, 0xffa045, 3.4, 3.55)
  garland((t) => [side * 4.28, 5.16 - 0.27 * sin(PI * t), -1.15 + 2.3 * t], 23)
}
