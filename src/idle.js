// Use wall time for inactivity. Long frames can slow the simulation clock.
const delay = 30000
const duration = 9
const fade = 0.65
const smooth = (t) => t * t * (3 - 2 * t)

export function idleClock(start) {
  let lastInput = start
  return {
    activity(now) {
      lastInput = now
    },
    seconds(now, busy) {
      if (busy) lastInput = now
      return (now - lastInput - delay) / 1000
    },
  }
}

// Fade through black between rooms so the lens never passes through a wall.
export function tourFrame(seconds, count) {
  if (seconds < fade) return { index: -1, shade: smooth(seconds / fade) }
  const elapsed = seconds - fade
  const index = Math.floor(elapsed / duration) % count
  const time = elapsed % duration
  const edge = Math.min(time, duration - time)
  const shade = 1 - smooth(Math.min(1, edge / fade))
  const pan = (smooth(time / duration) - 0.5) * (index % 2 ? -1 : 1)
  return { index, shade, pan }
}
