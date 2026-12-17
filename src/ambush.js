// Test the short path from the cushion to the player against furniture.
export function clearPounce(from, to, blockers) {
  const dx = to.x - from.x
  const dz = to.z - from.z
  if (dx * dx + dz * dz > 2.15 ** 2) return false
  for (const item of blockers) {
    for (let $_ = 1; $_ <= 16; $_++) {
      const x = from.x + dx * ($_ / 16)
      const z = from.z + dz * ($_ / 16)
      if (Math.abs(x - item.x) < item.w + 0.04 && Math.abs(z - item.z) < item.d + 0.04) return false
    }
  }
  return true
}

// Backing away during the stare breaks the cat's concentration.
export function ambush() {
  let age = 0
  let stare = 0
  let attack = 0
  return {
    reset() {
      age = stare = attack = 0
    },
    get change() {
      return Math.min(1, age / 8)
    },
    get stare() {
      return stare
    },
    get attack() {
      return attack
    },
    advance(dt, inReach) {
      if (attack > 0) {
        attack += dt
        return
      }
      age += dt
      if (age <= 8 || !inReach) {
        stare = 0
        return
      }
      stare += Math.min(age - 8, dt)
      if (stare >= 1.8) attack = 0.001
    },
  }
}
