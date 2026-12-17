// Metres east of the gable origin. The south bend follows the foot of the lawn.
export function roadX(z) {
  const north = Math.max(0, Math.min(1, (-z - 8) / 38))
  const south = Math.max(0, z - 12)
  return -15 + 0.54 * Math.sin(0.095 * z) - 6.2 * north * north * (3 - 2 * north) + 0.024 * south * south
}

export function roadSlope(z) {
  return (roadX(z + 0.05) - roadX(z - 0.05)) * 10
}
