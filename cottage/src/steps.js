import { ground, roadDistance } from './world.js'
import { insideCellar, onBackSteps, onStair } from './surface.js'
import { dampPrint } from './melt.js'
import { print } from './tracks.js'

// Simulation owns the gait. Muting the sound must not silence footsteps for
// the deer, and changing a view should never take a step on the way there.
export const footstep = {
  x: 0,
  z: 0,
  time: -Infinity,
  strength: 0,
  side: 1,
  running: false,
  surface: 'snow',
  stair: false,
}
let stride = 0,
  moisture = 0
export function resetSteps() {
  stride = 0
  moisture = 0
  footstep.strength = 0
}
export function walkSteps(dx, dz, pos, height, yaw, dt, time) {
  const distance = Math.hypot(dx, dz)
  if (!distance || !dt) return
  const { x, z } = pos
  const running = distance > 3.6 * dt
  const stair = onBackSteps(x, z) || (height >= 0 && onStair(x, z))
  const inside = insideCellar(x, z)
  const lobby = x > 1.8 && x < 4.54 && z < -3.27 && z > -5.68
  const snow =
    !inside && !lobby && !stair && (Math.abs(height - ground(x, z)) < 0.016 || roadDistance(x, z) < 4.2)
  if (snow) moisture = 1
  stride += distance / (stair ? 0.39 : running ? 1.16 : 0.71)
  if (stride < 1) return
  stride--
  const side = -footstep.side
  const stone = lobby || (inside && height < -1)
  const surface = snow ? 'snow' : stone ? 'stone' : 'wood'
  const strength = (running ? 1.5 : 1) * (inside || lobby ? 0.19 : 1)
  Object.assign(footstep, { x, z, time, side, surface, running, stair, strength })
  // Feet remain forward when backing up and turn a little when sidestepping.
  const lateral = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance
  const angle = -yaw + 0.34 * lateral - 0.093 * side
  const forwardX = Math.sin(angle),
    forwardZ = -Math.cos(angle)
  if (snow) print(x, z, forwardX, forwardZ, side, true)
  else if (lobby && moisture > 0.045) {
    dampPrint(x + side * 0.108 * forwardZ, z - side * 0.108 * forwardX, angle, side, moisture, time)
    moisture *= 0.75
  } else if (!onBackSteps(x, z)) moisture *= 0.85
}
