import * as T from 'three'
import { scene, camera, V, PI, cos, sin, ground } from './world.js'
import { group, oval, mesh, fur, color, smooth, lofted, combine, shadow, snowLight } from './animalCoat.js'

const winter = color(0x957762),
  umber = color(0x543a2e),
  fawn = color(0xb39171),
  milk = color(0xe4cfac)
const brown = new T.MeshStandardMaterial({ color: 0x442e27, roughness: 0.88 })
const ebony = new T.MeshStandardMaterial({ color: 0x181819, roughness: 0.46 })
const hoof = new T.MeshStandardMaterial({ color: 0x302726, roughness: 0.72 })
const iris = new T.MeshStandardMaterial({ color: 0x38201a, roughness: 0.23 })
const gleam = new T.MeshBasicMaterial({ color: 0xb8d2e4 })
const lips = new T.MeshStandardMaterial({ color: 0x937968, roughness: 0.94, emissive: 0x251915 })
const ivory = new T.MeshStandardMaterial({ color: 0xccab80, roughness: 0.76 })
const lateral = V(0, 0, 1)
function taper(parent, path, tint, detail = 12) {
  const shape = lofted(
    path.map(([x, y, z, r]) => [x, y, z, r, r]),
    lateral,
  )
  fur(
    parent,
    shape,
    (p, u, v) =>
      umber
        .clone()
        .lerp(tint, 0.2 + 0.8 * u)
        .multiplyScalar(0.74 + 0.22 * cos(42 * v)),
    0,
    0,
    detail,
    12,
  )
}

function antlers(head, s) {
  const antler = group(head, -0.017, 0.103, s * 0.069)
  antler.rotation.z = s * 0.04
  taper(
    antler,
    [
      [0, 0, 0, 0.024],
      [-0.027, 0.137, s * 0.056, 0.031],
      [-0.105, 0.228, s * 0.156, 0.025],
      [-0.227, 0.335, s * 0.223, 0.021],
      [-0.303, 0.471, s * 0.257, 0.018],
      [-0.32, 0.593, s * 0.26, 0.014],
      [-0.382, 0.714, s * 0.238, 0.001],
    ],
    milk,
    32,
  )
  for (const [x, y, z, r, points] of [
    [
      -0.019,
      0.102,
      0.044,
      0.019,
      [
        [0.112, 0.141, 0.063, 0.013],
        [0.209, 0.232, 0.068, 0.002],
      ],
    ],
    [
      -0.089,
      0.212,
      0.134,
      0.021,
      [
        [0.004, 0.276, 0.181, 0.015],
        [0.077, 0.392, 0.192, 0.001],
      ],
    ],
    [
      -0.222,
      0.329,
      0.217,
      0.019,
      [
        [-0.127, 0.41, 0.264, 0.014],
        [-0.092, 0.554, 0.259, 0.001],
      ],
    ],
    [
      -0.308,
      0.477,
      0.255,
      0.014,
      [
        [-0.388, 0.524, 0.318, 0.01],
        [-0.477, 0.619, 0.339, 0.001],
      ],
    ],
    [
      -0.315,
      0.534,
      0.259,
      0.014,
      [
        [-0.257, 0.607, 0.247, 0.01],
        [-0.213, 0.728, 0.208, 0.001],
      ],
    ],
  ]) {
    taper(antler, [[x, y, s * z, r], ...points.map(([a, b, c, d]) => [a, b, s * c, d])], milk)
  }
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    oval(antler, ivory, 0.026 * cos(a), 0.033, 0.026 * sin(a) + s * 0.012, 0.009, 0.014, 0.01)
  }
}
function skull(neck, stag) {
  const head = group(neck, 0.411, 0.61, 0)
  fur(
    head,
    lofted([
      [-0.141, -0.018, 0, 0.002, 0.002],
      [-0.094, -0.003, 0, 0.098, 0.129],
      [0.004, -0.005, 0, 0.119, 0.145],
      [0.102, -0.031, 0, 0.112, 0.125],
      [0.17, -0.072, 0, 0.081, 0.093],
      [0.28, -0.119, 0, 0.065, 0.078],
      [0.345, -0.138, 0, 0.067, 0.065],
      [0.385, -0.148, 0, 0.036, 0.041],
      [0.391, -0.15, 0, 0.002, 0.002],
    ]),
    (p) => {
      const eye = Math.hypot(p.x - 0.109, p.y + 0.014)
      const blaze = smooth(p.x, 0.106, 0.23) * (1 - smooth(Math.abs(p.z), 0.037, 0.078))
      const chin = smooth(-p.y - 0.4 * p.x, 0.018, 0.077)
      const brow = smooth(p.y, 0.023, 0.094)
      const neck = smooth(-p.x, 0.016, 0.094)
      return winter
        .clone()
        .lerp(umber, 0.67 * blaze + 0.19 * brow + 0.29 * neck)
        .lerp(milk, Math.max(chin * 0.72, 0.53 * (1 - smooth(eye, 0.021, 0.056))))
    },
    2500,
    0.008,
  )
  oval(head, ebony, 0.362, -0.136, 0, 0.049, 0.039, 0.065).rotation.z = -0.395
  oval(head, brown, 0.345, -0.178, 0, 0.048, 0.014, 0.057)
  const jaw = group(head, 0.241, -0.162, 0)
  oval(jaw, lips, 0.045, -0.021, 0, 0.096, 0.029, 0.057).rotation.z = -0.212
  const ears = [],
    eyes = []
  for (const s of [-1, 1]) {
    oval(head, hoof, 0.385, -0.13, 0.04 * s, 0.014, 0.012, 0.017)
    oval(head, ebony, 0.385, -0.129, 0.049 * s, 0.009, 0.006, 0.014)
    oval(head, gleam, 0.389, -0.114, 0.042 * s, 0.003, 0.0014, 0.003)
    const eye = group(head, 0.11, -0.011, s * 0.111)
    eye.rotation.y = s * 0.34
    oval(eye, brown, 0, 0, 0, 0.034, 0.023, 0.009)
    oval(eye, iris, 0.001, 0.002, s * 0.006, 0.025, 0.018, 0.013)
    oval(eye, ebony, 0.003, 0.004, s * 0.013, 0.018, 0.01, 0.009)
    oval(eye, gleam, 0.013, 0.011, s * 0.019, 0.003, 0.003, 0.002)
    eyes.push(eye)
    const ear = group(head, -0.064, 0.064, s * 0.076)
    ear.rotation.x = s * 0.98
    fur(
      ear,
      (u, v) => {
        const width = sin(PI * u) ** 0.65
        const a = PI * 2 * v
        const z = cos(a) * width * 0.061
        const x = (sin(a) * 0.018 - 0.021 + 0.034 * cos(a) ** 2) * width
        return V(x, u * 0.223, z)
      },
      (p, u, v) => {
        const inset = smooth(sin(PI * 2 * v), 0.45, 0.82)
        const light = 1 - smooth(u, 0.65, 0.98)
        return winter
          .clone()
          .lerp(milk, 0.9 * light)
          .lerp(umber, 0.81 * inset)
      },
      550,
      0.009,
      24,
      20,
    )
    ears.push(ear)
    if (stag) antlers(head, s)
  }
  return { head, ears, eyes, jaw }
}

// One independent striding leg. Knee and hock positions solve the two
// segment chain above a hoof that stays planted through the support phase.
function leg(rig, front, s, baseTint) {
  const x = front ? 0.486 : -0.495
  const lateralOffset = s * 0.127
  const upper = group(rig)
  const lower = group(rig)
  const foot = group(rig)
  const footprint = shadow(rig, 0.257, 0.139, 0.57)
  const length = front ? 0.489 : 0.52
  const ref = V(0, 0, 1)
  const shape = lofted(
    [
      [0, 0.222, 0, 0.008, 0.008],
      [0, 0.139, 0, 0.091, 0.11],
      [0, 0.016, 0, 0.116, front ? 0.14 : 0.165],
      [front ? -0.056 : 0.084, -0.161, 0, 0.089, front ? 0.095 : 0.123],
      [front ? -0.043 : 0.09, -0.26, 0, 0.064, 0.071],
      [0, -length + 0.062, 0, 0.037, 0.034],
      [0, -length, 0, 0.035, 0.038],
      [0, -length - 0.027, 0, 0.009, 0.009],
    ],
    ref,
  )
  fur(upper, shape, (p, u) => baseTint.clone().lerp(umber, smooth(u, 0.24, 0.9) * 0.7), 630, 0.013, 24, 24)
  const shank = lofted(
    [
      [0, 0.034, 0, 0.006, 0.006],
      [0, 0.011, 0, 0.04, 0.035],
      [0, -0.073, 0, 0.026, 0.029],
      [0, -0.299, 0, 0.021, 0.021],
      [0, -0.349, 0, 0.027, 0.03],
      [0, -0.366, 0, 0.004, 0.004],
    ],
    ref,
  )
  fur(lower, shank, (p, u) => umber.clone().lerp(winter, 0.33 + 0.17 * sin(PI * u)), 90, 0.006, 18, 16)
  oval(foot, brown, 0.009, 0.102, 0, 0.03, 0.059, 0.026).rotation.z = 0.41
  for (const k of [-1, 1]) oval(foot, hoof, 0.036, 0.041, k * 0.016, 0.052, 0.039, 0.016).rotation.z = -0.39
  const phase = (front ? 0 : 0.218) + (s < 0 ? 0.5 : 0)
  return (distance, speed, stance, floor, turn) => {
    const step = (distance / 1.04 + phase) % 1
    const swing = Math.max(0, (step - 0.6) / 0.4)
    const lift =
      0.092 * sin(PI * swing) * speed +
      0.076 * Math.max(0, sin(PI * 2 * (turn * 3 + phase))) ** 2 * Math.abs(sin(turn * PI))
    const stride = step < 0.6 ? 0.312 - 1.04 * step : -0.312 * cos(swing * PI)
    const toe = x + (front ? 0.071 : -0.09) + speed * stride + (1 - speed) * s * 0.091
    const y = floor(toe, lateralOffset) + lift
    foot.position.set(toe, y, lateralOffset)
    footprint.position.set(toe + 0.029, y - lift + 0.016, lateralOffset)
    footprint.material.uniforms.opacity.value = 0.59 - 4 * lift
    const top = 0.964 + stance - (front ? 0.022 : 0)
    const reach = Math.min(1, Math.hypot(top - y - 0.131, toe - x))
    const shin = 0.307
    const elbow = Math.acos(
      T.MathUtils.clamp((reach ** 2 + length ** 2 - shin ** 2) / (2 * reach * length), -1, 1),
    )
    const a = Math.atan2(toe - x, top - y - 0.131) + (front ? 1 : -1) * elbow
    upper.position.set(x, top, lateralOffset)
    upper.rotation.z = a
    const knee = x + sin(a) * length
    const height = top - cos(a) * length
    lower.position.set(knee, height, lateralOffset)
    lower.rotation.z = Math.atan2(toe - knee, height - y - 0.131)
    lower.scale.y = Math.hypot(toe - knee, height - y - 0.131) / shin
    foot.rotation.z = -0.24 * sin(PI * swing) * speed
  }
}

// Hold a sound in world coordinates. The animals keep listening to the
// last crunch in the snow even as they walk or turn away from it.
const silence = { strength: 0, time: -Infinity }
function hearing(stag) {
  let sampled = -Infinity,
    heard = -Infinity,
    sourceX = 0,
    sourceZ = 0,
    volume = 0
  const response = { ears: 0, attention: 0, bearing: 0 }
  const { damp, clamp } = T.MathUtils
  return (step, now, dt, root, curse) => {
    const { x, z } = root.position
    if (step.strength > 0 && step.time > sampled && now - step.time >= (stag ? 0.11 : 0.07)) {
      sampled = step.time
      const distance = Math.hypot(step.x - x, step.z - z) / step.strength
      const audible = 1 - smooth(distance, 4, stag ? 10 : 11)
      if (audible > 0) {
        heard = step.time
        volume = audible
        sourceX = step.x
        sourceZ = step.z
      }
    }
    const age = now - heard
    const listening = volume * (1 - smooth(age, 1.2, 3.6))
    const attentive = smooth(listening, 0.16, 0.92) * smooth(age, 0.14, stag ? 0.42 : 0.34)
    response.ears = damp(response.ears, listening, 18, dt)
    response.attention = damp(response.attention, attentive, stag ? 4.7 : 5.6, dt)
    if (age > 4.8 && !curse) {
      response.bearing = 0
      return response
    }
    // Estimate the raised head position at the current neck angle.
    const yaw = root.rotation.y
    const turn = yaw + 0.43 * response.bearing
    const earX = x + root.scale.x * (0.49 * cos(yaw) + 0.411 * cos(turn))
    const earZ = z - root.scale.x * (0.49 * sin(yaw) + 0.411 * sin(turn))
    // In the other world they hear even a motionless observer.
    const targetX = curse ? camera.position.x : sourceX
    const targetZ = curse ? camera.position.z : sourceZ
    const offset = Math.atan2(earZ - targetZ, targetX - earX) - yaw
    let direction = Math.atan2(sin(offset), cos(offset))
    // Don't snap from shoulder to shoulder as a sound crosses behind.
    if (Math.abs(direction) > 2.68 && (response.ears > 0.2 || curse) && response.bearing * direction < 0) {
      direction = -direction
    }
    response.bearing = damp(response.bearing, clamp(direction, -1.76, 1.76), 8 - 5 * curse, dt)
    return response
  }
}

function deer(stag) {
  const root = group(scene)
  const scale = stag ? 1 : 0.807
  root.scale.setScalar(scale)
  const tint = stag ? winter : fawn
  const torso = group(root)
  const spine = lofted([
    [-0.776, 0.98, 0, 0.002, 0.002],
    [-0.724, 0.975, 0, 0.127, 0.176],
    [-0.551, 0.948, 0, 0.236, 0.286],
    [-0.318, 0.977, 0, 0.214, 0.233],
    [-0.079, 0.932, 0, 0.239, 0.281],
    [0.224, 0.929, 0, 0.248, 0.323],
    [0.423, 0.965, 0, 0.233, 0.344],
    [0.592, 0.938, 0, 0.183, 0.293],
    [0.711, 0.928, 0, 0.073, 0.111],
    [0.731, 0.929, 0, 0.001, 0.001],
  ])
  fur(
    torso,
    spine,
    (p) => {
      const belly = smooth(0.842 - p.y, 0.016, 0.211)
      const rump = smooth(-p.x, 0.584, 0.745)
      const dorsal = smooth(p.y, 1.009, 1.24)
      const shoulder = smooth(p.x, 0.14, 0.56)
      const chest = 0.3 * shoulder + (stag ? 0.18 : 0) * shoulder
      return tint
        .clone()
        .lerp(umber, dorsal * 0.38 + chest)
        .lerp(milk, Math.max(0.74 * belly, rump))
        .multiplyScalar(0.94 + 0.031 * sin(28 * p.x + 8 * p.y))
    },
    9800,
    0.025,
    60,
    48,
  )
  fur(
    torso,
    lofted(
      [
        [-0.663, 1.171, 0, 0.001, 0.001],
        [-0.727, 1.096, 0, 0.049, 0.049],
        [-0.757, 0.963, 0, 0.05, 0.043],
        [-0.747, 0.918, 0, 0.005, 0.003],
      ],
      lateral,
    ),
    (p) => umber.clone().lerp(milk, smooth(Math.abs(p.z), 0.014, 0.057)),
    460,
    0.017,
    18,
    16,
  )
  const neck = group(torso, 0.49, 0.993, 0)
  const neckShape = lofted(
    [
      [-0.195, -0.018, 0, 0.008, 0.008],
      [-0.068, 0.038, 0, 0.205, 0.241],
      [0.093, 0.151, 0, 0.212, 0.276],
      [0.231, 0.325, 0, 0.183, 0.15],
      [0.32, 0.483, 0, 0.147, 0.114],
      [0.411, 0.607, 0, 0.118, 0.099],
      [0.412, 0.649, 0, 0.001, 0.001],
    ],
    lateral,
  )
  fur(
    neck,
    neckShape,
    (p, u) => {
      const mane = (stag ? 0.37 : 0.184) + (stag ? 0.47 : 0.21) * smooth(u, 0.115, 0.67)
      const throat = smooth(p.x - p.y * 0.67, 0.062, 0.206)
      return tint
        .clone()
        .lerp(umber, mane)
        .lerp(milk, throat * smooth(u, 0.454, 0.83) * 0.46)
    },
    7500,
    stag ? 0.049 : 0.022,
  )
  const { head, ears, eyes, jaw } = skull(neck, stag)
  const legs = []
  for (const s of [-1, 1]) for (const front of [true, false]) legs.push(leg(root, front, s, tint))
  const shade = shadow(root, 2.39, 1.57, 0.49)
  combine(root)
  snowLight(root)
  const start = stag ? [9.61, 22.25] : [8.4, 24.64]
  const end = stag ? [4.2, 17.92] : [6.46, 19.39]
  const total = Math.hypot(end[0] - start[0], end[1] - start[1])
  let angle = Math.atan2(start[1] - end[1], end[0] - start[0])
  const floor = (a, b) => {
    const dx = (cos(angle) * a + sin(angle) * b) * scale
    const dz = (-sin(angle) * a + cos(angle) * b) * scale
    return (ground(root.position.x + dx, root.position.z + dz) - root.position.y) / scale
  }
  let awareness = 0,
    lastAngle,
    lastProgress
  const listen = hearing(stag)
  return (t, dt, curse, now, step) => {
    const phase = stag ? 0 : 2.76
    const cycle = (t + 88 - phase) % 88
    // The hind follows on the way in and leads on the way out, keeping
    // the staggered trails separated as both animals return to the trees.
    const leaving = stag ? 57 : 51
    const arrival = smooth(cycle, 0, 14),
      departure = smooth(cycle, leaving, leaving + 15)
    const progress = arrival - departure
    const speed = smooth(progress, 0, 0.023) * (1 - smooth(progress, 0.972, 1))
    const turn = smooth(cycle, leaving - 3, leaving) + smooth(cycle, 80, 86)
    angle = Math.atan2(start[1] - end[1], end[0] - start[0]) + PI * turn
    const x = T.MathUtils.lerp(start[0], end[0], progress)
    const z = T.MathUtils.lerp(start[1], end[1], progress)
    root.position.set(x, ground(x, z), z)
    root.rotation.y = angle
    const distance = ((arrival + departure) * total) / scale
    const standing = smooth(cycle, 14, 17) * (1 - smooth(cycle, leaving - 6, leaving - 3))
    const sound = listen(step, now, dt, root, curse)
    const alert = 1 - smooth(camera.position.distanceTo(root.position), 1.53, 3.18)
    awareness += (Math.max(alert, curse, sound.attention) - awareness) * (1 - Math.exp(-dt * 3.2))
    const pause = cos(t * 0.45 + phase)
    const graze = standing * (1 - smooth(pause, -0.15, 0.67)) * (1 - awareness)
    const breath = 0.006 * sin(t * 2.31 + phase)
    const stride = sin((distance * 4 * PI) / 1.04) * speed
    const lift = 0.014 * stride - 0.018 * graze
    torso.position.y = lift
    torso.scale.z = 1 + breath * 1.83
    neck.rotation.z = -2.095 * graze + 0.022 * stride + breath + 0.058 * awareness
    const noseLevel = floor(0.49 + 0.411 * cos(neck.rotation.z) - 0.61 * sin(neck.rotation.z) + 0.274, 0)
    const headHeight = 0.993 + lift + 0.411 * sin(neck.rotation.z) + 0.61 * cos(neck.rotation.z)
    const biteAngle =
      Math.asin(T.MathUtils.clamp((noseLevel + 0.031 - headHeight) / 0.397, -0.994, 0.98)) + 0.383
    const headPitch = T.MathUtils.lerp(
      -0.07 + 0.023 * sin(t * 1.42 + phase),
      biteAngle,
      smooth(graze, 0, 0.93),
    )
    head.rotation.z = headPitch - neck.rotation.z
    const focus = Math.max(sound.attention, curse)
    const look = 0.198 + 0.26 * sin(t * 0.84 + phase)
    const sway = 0.11 * cos(0.781 * t + phase) + 0.073 * sin(0.367 * t)
    head.rotation.y = T.MathUtils.lerp(look, 0.57 * sound.bearing, focus) * (1 - graze)
    neck.rotation.y = T.MathUtils.lerp(sway, 0.43 * sound.bearing, focus) * (1 - graze)
    jaw.rotation.z = 0.045 * sin(t * 7.1) * graze
    for (const [i, ear] of ears.entries()) {
      const twitch = Math.max(0, cos(0.93 * t + 2 * i + phase)) ** 24
      const side = i ? 1 : -1
      // The nearer ear swivels first. As the muzzle catches up both
      // ears prick forward, with an occasional independent flick.
      const bearing = sound.bearing - neck.rotation.y - head.rotation.y
      const prick = Math.max(sound.ears, curse) * (0.79 - 0.21 * side * sin(bearing))
      ear.rotation.x = side * (0.98 - prick * (stag ? 0.19 : 0.31))
      ear.rotation.y = prick * bearing * 0.49
      ear.rotation.z = 0.16 + 0.45 * twitch * (1 - prick) - 0.12 * awareness - 0.14 * prick
      eyes[i].scale.y = 1 - (1 - curse) * 0.968 * Math.max(0, cos(1.46 * t + phase)) ** 660
    }
    for (const move of legs) move(distance, speed, lift, floor, turn)
    // Keep the soft contact shadow on the sloping snow. No need to sample
    // the terrain again while only the animal's head and ears are moving.
    if (angle === lastAngle && progress === lastProgress) return
    lastAngle = angle
    lastProgress = progress
    const coords = shade.geometry.attributes.position
    for (let i = 0; i < coords.count; i++) {
      coords.setZ(i, 0.036 + floor(coords.getX(i), -coords.getY(i)))
    }
    coords.needsUpdate = true
  }
}

export function woodland() {
  const stag = deer(true),
    hind = deer(false)
  let clock = 0,
    last
  stag(0, 0, 0, 0, silence)
  hind(0, 0, 0, 0, silence)
  return (time, curse, step = silence) => {
    const dt = last === undefined ? 0 : Math.max(0, time - last)
    if (last === undefined) clock = time
    last = time
    clock += dt * (1 - curse)
    stag(clock, dt, curse, time, step)
    hind(clock, dt, curse, time, step)
  }
}
