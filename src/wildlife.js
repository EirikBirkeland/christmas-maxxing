import { woodland, stagPosition } from './redDeer.js'
import { mischief } from './spell.js'
import { hearthCat } from './hearthCat.js'
export const cat = hearthCat()
const deer = woodland()

// Keep the camera on open snow as the stag moves between the trees and the lawn.
export function stagView(aspect) {
  const offset = 3.85 - 0.55 * stagPosition.x
  const distance = Math.min(5.6, Math.max(3.38, 2.38 / aspect))
  const angle = Math.atan2(-offset, distance) - Math.PI
  return [stagPosition.x + offset, stagPosition.z - distance, angle, 0.092, 1.2]
}

export function wildlife(t, footstep) {
  deer(t, mischief.value, footstep)
}
