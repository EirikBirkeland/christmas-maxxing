import { pavement } from './road.js'
import { trampolineSurface } from './jump.js'
import {
  floor,
  loft,
  loftPartitions,
  half,
  ground,
  roadDistance,
  cellar,
  cellarDoor,
  backSteps,
  loftSteps,
} from './world.js'
export function onStair(x, z) {
  return x >= loftSteps.start && x <= loftSteps.end && Math.abs(z - loftSteps.z) < loftSteps.width / 2
}
export function insideCellar(x, z) {
  return Math.abs(x) <= 4.5 && Math.abs(z) <= half
}
export function onBackSteps(x, z) {
  const { start, end, z: center, width } = backSteps
  return x >= start && x <= end && Math.abs(z - center) <= width / 2
}

// Keep the landing path outside the overhanging eaves of the garden buildings.
export function openSky(x, z) {
  if (Math.abs(x) < 5.1 && Math.abs(z) < 3.95) return false
  if (Math.abs(x - 3.15) < 1.8 && Math.abs(z + 4.53) < 1.62) return false
  if (Math.abs(x - 8.7) < 1.95 && Math.abs(z + 6.4) < 2.42) return false
  return Math.abs(x - 8.91) > 1.3 || Math.abs(z - 0.79) > 1.48
}

export function surface(x, z, upper, below = false) {
  if (below && insideCellar(x, z)) return cellar
  if (onBackSteps(x, z))
    return cellar + ((floor - cellar) * (x - backSteps.start)) / (backSteps.end - backSteps.start)
  if (onStair(x, z))
    return floor + ((loft - floor) * (x - loftSteps.start)) / (loftSteps.end - loftSteps.start)
  if (upper) return loft
  if (Math.abs(x) < 4.54 && Math.abs(z) <= half) return floor
  if (x > 1.8 && x < 4.54 && z < -3.27 && z > -5.68) return floor
  if (x >= 4.5 && x < 5.42 && Math.abs(z + 4.49) < 0.88) return x < 4.92 ? 0.29 : 0.21
  if (z > 3.33 && z < 5.87 && x > -5.08 && x < -1.37) return 0.36
  if (z > 3.47 && z < 5.85 && x > -1.37 && x < -0.89) return 0.2
  const shoulder = roadDistance(x, z)
  if (shoulder < 4.18) return Math.max(ground(x, z), pavement(x, z, shoulder))
  return trampolineSurface(x, z, ground(x, z))
}

// Leave room for the camera under the beams, door lintels and sloping rafters.
export function headroom(x, z, feet, eyeLevel) {
  let ceiling = Infinity
  if (feet < -1 && Math.abs(x - cellarDoor) < 0.74 && Math.abs(z + half) < 0.28) {
    ceiling = -0.29
  } else if (insideCellar(x, z)) {
    if (feet < -1) ceiling = x < -2.4 ? -0.43 : -0.15
    else if (feet >= loft || onStair(x, z)) {
      ceiling = 6.05 - 0.85 * Math.abs(z)
      if (loftPartitions.some((wall) => Math.abs(wall - x) < 0.2)) ceiling = loft + 1.96
    } else ceiling = loft - 0.34
  }
  if (Math.abs(x - 3.15) < 1.6 && Math.abs(z + 4.53) < 1.47) {
    ceiling = Math.min(ceiling, floor + 2.13)
  }
  return Math.max(0, ceiling - feet - eyeLevel - 0.09)
}
