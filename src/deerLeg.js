import * as T from 'three'
import { group, oval, mesh, shadow, color, smooth } from './animalCoat.js'
import { pelt } from './deerCoat.js'
import { V, sin, cos, PI, ground, noise } from './world.js'
import { hoofPrint } from './tracks.js'
import { accumulation } from './evening.js'

const umber = color(0x56392a)
const stockings = color(0x664838)
const buff = color(0xcca67b)
const horn = new T.MeshStandardMaterial({ color: 0x43332e, roughness: 0.56, emissive: 0x0b0909 })
const lateral = V(0, 0, 1)
const down = (dir) => dir.set(-0.09, -1, 0)

// The deer paths lie beyond the built-up banks at the house. Follow the
// undulations of the snow here as well as changes in its depth at dusk.
export function snowLevel(x, z) {
  return (
    ground(x, z) +
    0.091 * noise.noise(x * 0.74, z * 0.96, 1) +
    0.016 * noise.noise(x * 2.1, z * 3.7, 7) +
    0.064 * accumulation.value
  )
}

// A curved, forward-pointing wall of keratin with a flat bearing surface.
const cleave = new T.LatheGeometry(
  [
    [0.0001, 0.005],
    [0.014, 0.005],
    [0.018, 0.011],
    [0.0195, 0.032],
    [0.018, 0.047],
    [0.015, 0.061],
    [0.003, 0.069],
  ].map((p) => new T.Vector2(...p)),
  18,
)
const coords = cleave.attributes.position
for (let i = 0; i < coords.count; i++) {
  const x = coords.getX(i),
    y = coords.getY(i)
  coords.setX(i, 2.22 * x - y * 0.49 + 0.014)
  coords.setZ(i, coords.getZ(i) * (1 - 10 * x))
}
cleave.computeVertexNormals()

function pastern(foot) {
  pelt(
    foot,
    [
      [-0.009, 0.173, 0, 0.001, 0.001],
      [-0.006, 0.136, 0, 0.031, 0.029],
      [0.004, 0.097, 0, 0.026, 0.025],
      [0.017, 0.073, 0, 0.031, 0.032],
      [0.024, 0.048, 0, 0.033, 0.032],
      [0.026, 0.034, 0, 0.008, 0.008],
    ],
    (p, u) => stockings.clone().lerp(umber, smooth(u, 0.52, 0.88)),
    {
      up: lateral,
      rows: 18,
      columns: 16,
      count: 140,
      tile: [0.4, 1],
      length: () => 0.006,
      comb: down,
    },
  )
  for (const side of [-1, 1]) {
    mesh(foot, cleave, horn, 0.034, 0, 0.019 * side).rotation.y = side * 0.104
    oval(foot, horn, -0.03, 0.098, side * 0.017, 0.009, 0.016, 0.008).rotation.z = -0.42
  }
}

// Independent chains at the two front carpi and the two rear hocks. While
// walking each hoof tracks back by exactly the distance the torso advances.
export function leg(rig, front, side, torsoPigment) {
  const x = front ? 0.48 : -0.51
  const z = side * 0.133
  const upper = group(rig)
  const lower = group(rig)
  const foot = group(rig)
  const contact = shadow(rig, 0.251, 0.156, 0.65)
  const length = front ? 0.49 : 0.526
  const shin = front ? 0.32 : 0.33
  const outward = V(0, 0, side)
  const muscle = front
    ? [
        [-0.084, 0.214, -0.062, 0.019, 0.024],
        [-0.057, 0.15, -0.047, 0.094, 0.096],
        [-0.03, 0.057, -0.031, 0.14, 0.12],
        [-0.02, -0.019, -0.021, 0.139, 0.116],
        [-0.029, -0.116, -0.005, 0.112, 0.1],
        [-0.045, -0.208, 0, 0.088, 0.076],
        [-0.035, -0.282, 0, 0.062, 0.049],
        [-0.016, -0.368, 0, 0.044, 0.035],
        [-0.006, -0.43, 0, 0.034, 0.027],
        [0, -0.477, 0, 0.039, 0.033],
        [0.002, -0.506, 0, 0.034, 0.03],
        [0, -0.521, 0, 0.01, 0.009],
      ]
    : [
        [-0.037, 0.21, -0.048, 0.026, 0.036],
        [-0.02, 0.145, -0.064, 0.129, 0.105],
        [0, 0.048, -0.037, 0.174, 0.128],
        [0.004, -0.053, -0.028, 0.171, 0.128],
        [0.031, -0.149, -0.019, 0.142, 0.112],
        [0.066, -0.241, 0, 0.116, 0.093],
        [0.07, -0.308, 0, 0.091, 0.078],
        [0.035, -0.396, 0, 0.069, 0.044],
        [-0.006, -0.468, 0, 0.053, 0.036],
        [-0.018, -0.502, 0, 0.051, 0.036],
        [-0.004, -0.534, 0, 0.045, 0.033],
        [0, -0.56, 0, 0.012, 0.012],
      ]
  pelt(
    upper,
    muscle.map(([a, b, c, r, h]) => [a, b, side * c, r, h]),
    (p) => {
      const light = smooth(-p.z * side, 0.012, 0.08) * smooth(-p.y, 0.1, 0.25)
      const muscleLine = 0.086 * Math.sin(26 * p.x - 6 * p.y)
      const haunch = torsoPigment(V(x + p.x, 0.954 + p.y, z + p.z), true)
      return stockings
        .clone()
        .lerp(umber, smooth(p.x, -0.017, 0.026) * 0.48)
        .lerp(buff, 0.33 * light)
        .multiplyScalar(0.94 + muscleLine)
        .lerp(haunch, smooth(p.y, -0.42, -0.086))
    },
    {
      up: lateral,
      rows: 40,
      columns: 28,
      count: front ? 3100 : 4700,
      tile: [1.6, 2],
      length: (p) => 0.012 + 0.021 * smooth(p.y, -0.44, -0.14),
      comb: (dir, p) => dir.set(-0.24 - 0.67 * smooth(p.y, -0.22, -0.04), -1, 0),
      // Continue the shoulder and haunch normals into the barrel instead of
      // lighting the thigh as a second rounded shape pasted onto the flank.
      blendNormal(n, p) {
        const blend = smooth(p.z * side, 0.034, 0.08) * smooth(p.y, -0.21, 0.01)
        n.lerp(outward.set(p.x * 1.63, p.y * 2.63, side).normalize(), blend).normalize()
      },
    },
  )
  pelt(
    lower,
    [
      [0, 0.027, 0, 0.009, 0.01],
      [0, 0.006, 0, 0.038, 0.032],
      [0.001, -0.029, 0, 0.033, 0.029],
      [-0.004, -0.072, 0, 0.027, 0.023],
      [-0.005, -0.187, 0, 0.023, 0.02],
      [-0.006, -shin + 0.051, 0, 0.024, 0.021],
      [-0.006, -shin + 0.014, 0, 0.032, 0.027],
      [-0.003, -shin - 0.009, 0, 0.031, 0.027],
      [0.004, -shin - 0.032, 0, 0.013, 0.016],
    ],
    (p) =>
      stockings
        .clone()
        .lerp(umber, 0.7 * smooth(p.x, -0.011, 0.009))
        .lerp(buff, 0.3 * smooth(-p.z * side, 0.006, 0.022)),
    {
      up: lateral,
      rows: 24,
      columns: 18,
      count: 410,
      tile: [0.68, 1],
      length: () => 0.009,
      comb: down,
    },
  )
  pastern(foot)
  const phase = (front ? 0 : 0.218) + (side < 0 ? 0.5 : 0)
  let lifted = false
  return (distance, speed, stance, floor, turn, slope) => {
    const step = (distance / 1.04 + phase) % 1
    const swing = Math.max(0, (step - 0.6) / 0.4)
    const lift =
      0.1 * sin(PI * swing) * speed +
      0.076 * Math.max(0, sin(PI * 2 * (turn * 3 + phase))) ** 2 * Math.abs(sin(turn * PI))
    const stride = step < 0.6 ? 0.312 - 1.04 * step : -0.312 * cos(swing * PI)
    const toe = x + (front ? 0.002 : -0.067) + speed * stride + (1 - speed) * side * 0.068
    const powder = floor(toe + 0.031, z)
    const y = powder + lift - 0.02
    foot.position.set(toe, y, z)
    foot.rotation.z = -0.44 * sin(PI * swing) * speed
    contact.position.set(toe + 0.029, powder + 0.019, z)
    contact.rotation.y = -slope
    contact.material.uniforms.opacity.value = 0.7 - 5.4 * lift
    if (lifted && lift < 0.014) {
      const yaw = rig.rotation.y
      const size = rig.scale.x
      const dx = (cos(yaw) * (toe + 0.03) + sin(yaw) * z) * size
      const dz = (-sin(yaw) * (toe + 0.03) + cos(yaw) * z) * size
      hoofPrint(rig.position.x + dx, rig.position.z + dz, yaw, size)
      lifted = false
    }
    if (lift > 0.042) lifted = true
    const top = 0.966 + stance - (front ? 0.024 : 0) + x * slope
    const dy = top - y - 0.129
    const reach = Math.hypot(dy, toe - x)
    const elbow = Math.acos(
      T.MathUtils.clamp((reach ** 2 + length ** 2 - shin ** 2) / (2 * reach * length), -1, 1),
    )
    const bend = front ? Math.min(elbow, 0.064 + lift * 5) : -Math.max(0.12, Math.min(elbow, 0.24 + lift * 4))
    const angle = Math.atan2(toe - x, dy) + bend
    upper.position.set(x, top, z)
    upper.rotation.z = angle
    const knee = x + sin(angle) * length
    const height = top - cos(angle) * length
    lower.position.set(knee, height, z)
    lower.rotation.z = Math.atan2(toe - knee, height - y - 0.129)
    lower.scale.y = Math.hypot(toe - knee, height - y - 0.129) / shin
  }
}
