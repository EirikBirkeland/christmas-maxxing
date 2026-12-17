// The rim, walkable surface and spring trigger share the same dimensions (metres).
export const trampoline = { x: -5.05, z: 11.55, y: 0.4, mat: 1.6, rim: 2.02 }

export function trampolineSurface(x, z, snow) {
  const dx = x - trampoline.x
  const dz = z - trampoline.z
  const distance2 = dx * dx + dz * dz
  if (distance2 >= trampoline.rim ** 2) return snow
  // Step up across the padded edge, even on the downhill side of the lawn.
  const step = (trampoline.rim - Math.sqrt(distance2)) / (trampoline.rim - trampoline.mat)
  return snow + (trampoline.y - snow) * Math.min(1, step)
}

const gravity = 9.81
const bounceHeight = 50
const sinkRate = 2.7

// Gravity starts the descent from rest at the apex, then the wings limit speed.
function glideTime(secondsPastApex) {
  if (secondsPastApex <= 0) return 0
  const ramp = sinkRate / gravity
  if (secondsPastApex < ramp) return secondsPastApex ** 2 / (2 * ramp)
  return secondsPastApex - ramp / 2
}

// Flare over the last 1.6 m. Integrating the decreasing speed keeps the
// approach consistent at different refresh rates, even on the very last frame.
function descend(height, dt) {
  const flare = 1.6
  const fast = Math.min(dt, Math.max(0, height - flare) / sinkRate)
  height -= fast * sinkRate
  if (fast === dt) return height
  const cushion = 0.32
  return Math.max(0, (height + cushion) * Math.exp((-sinkRate * (dt - fast)) / (flare + cushion)) - cushion)
}

export function verticalJump() {
  let time = 0
  let ascent = 0
  let peak = 0
  let height = 0
  let launchPitch = 0
  let follow = false
  let landedOnMat = false
  let wings = false

  function start(metres) {
    peak = metres
    ascent = Math.sqrt((2 * peak) / gravity)
    time = 0
  }

  return {
    get active() {
      return peak > 0
    },
    get bouncing() {
      return peak === bounceHeight
    },
    get gliding() {
      return wings
    },
    get height() {
      return height
    },
    get rising() {
      return time < ascent
    },
    hop(clearance = 1) {
      if (this.active || clearance <= 0) return
      landedOnMat = false
      start(Math.min(1, clearance))
    },
    deploy() {
      if (!this.active || wings) return
      wings = true
      // A controlled landing on the mat shouldn't trigger a fresh bounce.
      landedOnMat = true
    },
    stepOn(x, z, pitch) {
      if (this.active) return false
      if ((x - trampoline.x) ** 2 + (z - trampoline.z) ** 2 > trampoline.mat ** 2) {
        landedOnMat = false
        return false
      }
      // One bounce per contact. Let the player stand still or walk off on landing.
      if (landedOnMat) return false
      landedOnMat = true
      launchPitch = pitch
      follow = true
      start(bounceHeight)
      return true
    },
    look() {
      follow = false
    },
    cancel() {
      peak = height = 0
      wings = landedOnMat = false
    },
    advance(dt, pitch, clearance = Infinity, groundRise = 0) {
      if (!this.active) return pitch
      const wasRising = time < ascent
      time += dt
      if (wings && time > ascent) {
        // Opening on the way up preserves the original apex. Opening later
        // starts from the current height, even if the ground slopes away.
        const startHeight = wasRising ? peak : height
        const elapsed = glideTime(time - ascent) - glideTime(time - ascent - dt)
        height = descend(startHeight - groundRise, elapsed)
      } else {
        const progress = Math.min(2, time / ascent)
        height = peak * progress * (2 - progress)
      }
      height = Math.min(clearance, height)
      if (this.bouncing && follow) {
        const tilt = Math.atan(Math.min(height, bounceHeight) / 15) / Math.atan(bounceHeight / 15)
        pitch = launchPitch + (1.35 - launchPitch) * tilt
      }
      if (height === 0 && time >= ascent) {
        peak = 0
        wings = false
      }
      return pitch
    },
  }
}
