import { pavement } from './road.js'
import { floor, loft, half, ground, roadDistance, cellar, backSteps, loftSteps } from './world.js'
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
  return ground(x, z)
}
