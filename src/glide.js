// Exact critically damped response to the accumulated pointer displacement.
// The same input reaches the same angle at 30, 60 or 120 frames per second.
const sensitivity = 0.0015
const response = 29
const tilt = (angle) => Math.max(-1.48, Math.min(1.48, angle))

function axis(vertical = false) {
  let remaining = 0,
    velocity = 0
  return {
    cancel() {
      remaining = velocity = 0
    },
    move(delta, current) {
      remaining += delta
      if (vertical) remaining = tilt(current + remaining) - current
    },
    step(dt, decay) {
      const old = remaining
      const slope = velocity + response * remaining
      remaining = (remaining + slope * dt) * decay
      velocity = (velocity - response * slope * dt) * decay
      if (Math.abs(remaining) < 1e-6 && Math.abs(velocity) < 1e-4) this.cancel()
      return old - remaining
    },
  }
}

export function cameraGlide() {
  const horizontal = axis()
  const vertical = axis(true)
  return {
    cancel() {
      horizontal.cancel()
      vertical.cancel()
    },
    mouse(dx, dy, pitch) {
      horizontal.move(-dx * sensitivity)
      vertical.move(dy * sensitivity, pitch)
    },
    advance(dt, yaw, pitch) {
      const decay = Math.exp(-dt * response)
      const next = pitch + vertical.step(dt, decay)
      if (next !== tilt(next)) vertical.cancel()
      return [yaw + horizontal.step(dt, decay), tilt(next)]
    },
  }
}
