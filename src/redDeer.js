import { pelt } from './deerCoat.js'
import { exhale } from './deerBreath.js'
import * as T from 'three'
import { scene, camera, V, PI, cos, sin } from './world.js'
import { group, color, smooth, combine, shadow, snowLight } from './animalCoat.js'
import { skull } from './deerHead.js'
import { leg, snowLevel } from './deerLeg.js'

const winter = color(0x957762),
  umber = color(0x543a2e),
  fawn = color(0xb39171)
const lateral = V(0, 0, 1)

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

export let stagPosition

function deer(stag) {
  const root = group(scene)
  if (stag) stagPosition = root.position
  const scale = stag ? 1 : 0.807
  root.scale.setScalar(scale)
  const tint = stag ? winter : fawn
  const torso = group(root)
  const deep = color(stag ? 0x35251f : 0x594033)
  const russet = color(stag ? 0x9c5e37 : 0xb47743)
  const cream = color(stag ? 0xdac39b : 0xe6d1ac)
  const barrel = [
    [-0.759, 0.957, 0, 0.003, 0.003],
    [-0.738, 0.954, 0, 0.114, 0.144],
    [-0.678, 0.94, 0, 0.178, 0.217],
    [-0.592, 0.944, 0, 0.218, 0.267],
    [-0.51, 0.946, 0, 0.232, 0.281],
    [-0.356, 0.965, 0, 0.217, 0.261],
    [-0.12, 0.936, 0, 0.226, 0.279],
    [0.065, 0.921, 0, 0.243, 0.306],
    [0.283, 0.926, 0, 0.244, 0.339],
    [0.422, 0.965, 0, 0.228, 0.332],
    [0.534, 0.968, 0, 0.204, 0.294],
    [0.612, 1.008, 0, 0.173, 0.244],
    [0.683, 1.076, 0, 0.117, 0.147],
    [0.745, 1.124, 0, 0.006, 0.006],
  ]
  const torsoPigment = (p, leg = false) => {
    const fleck = 0.036 * sin(31 * p.x + 18 * p.y) + 0.046 * cos(26 * p.y - 6 * p.x)
    const flank = smooth(Math.abs(p.z), 0.1, 0.22)
    const belly = leg
      ? 0
      : smooth(0.85 - p.y - 0.09 * flank + 0.15 * p.x * p.x, 0.02, 0.158) * (1 - smooth(p.x, 0.18, 0.56))
    const patch = leg ? 0.1 : -p.x - 0.8 * (p.y - 1.04) ** 2
    const dorsal = smooth(p.y, 1.04, 1.245)
    const shoulder = smooth(p.x + 0.42 * (p.y - 0.93), 0.07, 0.64)
    const chest = (stag ? 0.79 : 0.43) * shoulder
    return tint
      .clone()
      .lerp(russet, 0.43 + fleck)
      .lerp(deep, Math.max(0.4 * dorsal, chest, 0.65 * smooth(patch, 0.502, 0.58)))
      .lerp(cream, Math.max(0.57 * belly, smooth(patch, 0.565, 0.622)))
      .multiplyScalar((0.95 + fleck) * (0.71 + 0.38 * smooth(p.y, 0.6, 0.91)))
  }
  // Vertical section planes avoid pinching the coat where the back slopes
  // sharply towards the tail.
  const profile = new T.CatmullRomCurve3(
    barrel.map(([x, y]) => V(x, y, 0)),
    false,
    'catmullrom',
  )
  const rings = barrel.map(([x, , z, r, h]) => [x, 0, z, r, h])
  pelt(torso, rings, (p) => torsoPigment(p), {
    rows: 80,
    columns: 64,
    count: 29800,
    tile: [2.55, 3],
    length: (p) => 0.032 + 0.012 * smooth(p.x, 0.05, 0.48),
    comb: (dir, p) => dir.set(-1, -0.47 - 0.56 * smooth(p.x, 0.12, 0.6), -0.13 * p.z),
    sculpt(p, u) {
      p.y += profile.getPoint(u).y
      const hollow = Math.exp(-((p.x + 0.26 + 0.22 * (p.y - 0.92)) ** 2) * 67 - (p.y - 0.89) ** 2 * 21)
      p.z *= 1 - 0.094 * hollow + 0.01 * sin(36 * p.x + 9 * p.y)
      p.y += 0.013 * cos(12 * p.x) * smooth(p.y, 1.07, 1.24)
    },
  })

  const tail = group(torso, -0.674, 1.146, 0)
  pelt(
    tail,
    [
      [0, 0, 0, 0.007, 0.008],
      [-0.043, -0.035, 0, 0.049, 0.046],
      [-0.072, -0.107, 0, 0.057, 0.04],
      [-0.094, -0.19, 0, 0.042, 0.036],
      [-0.089, -0.224, 0, 0.022, 0.025],
      [-0.065, -0.266, 0, 0.003, 0.003],
    ],
    (p) => umber.clone().lerp(cream, Math.max(smooth(Math.abs(p.z), 0.01, 0.05), smooth(-p.y, 0.12, 0.24))),
    {
      up: lateral,
      rows: 24,
      columns: 20,
      count: 1050,
      tile: [0.47, 1],
      length: () => 0.026,
      comb: (dir) => dir.set(-0.09, -1, 0),
    },
  )

  const neck = group(torso, 0.49, 0.993, 0)
  const bulk = stag ? 1 : 0.85
  const mane = [
    [-0.219, -0.04, 0, 0.029, 0.021],
    [-0.139, 0.021, 0, 0.199, 0.215],
    [-0.046, 0.091, 0, 0.211, 0.236],
    [0.059, 0.157, 0, 0.22, 0.228],
    [0.168, 0.24, 0, 0.213, 0.215],
    [0.245, 0.33, 0, 0.194, 0.183],
    [0.303, 0.425, 0, 0.168, 0.152],
    [0.354, 0.524, 0, 0.143, 0.129],
    [0.398, 0.59, 0, 0.121, 0.112],
    [0.416, 0.635, 0, 0.089, 0.079],
    [0.433, 0.661, 0, 0.008, 0.004],
  ]
  const shoulderNormal = V()
  pelt(
    neck,
    mane,
    (p, u) => {
      const throat = smooth(p.x - 0.63 * p.y, 0.025, 0.123)
      const nape = smooth(0.59 * p.y - p.x, 0.035, 0.15)
      const bib = smooth(u, 0.63, 0.79) * throat
      const ruff = smooth(u, 0.04, 0.35) * (1 - 0.32 * smooth(u, 0.68, 0.84))
      return tint
        .clone()
        .lerp(deep, (stag ? 0.53 : 0.21) * ruff + 0.25 * nape + 0.18 * throat)
        .lerp(cream, 0.47 * bib)
        .multiplyScalar(0.92 + 0.059 * sin(59 * p.y + 33 * p.x) + 0.03 * cos(34 * p.y - 27 * p.x))
        .lerp(torsoPigment(V(0.49 + p.x, 0.993 + p.y, p.z), true), 1 - smooth(p.y + 0.32 * p.x, 0.142, 0.41))
        .multiplyScalar(1 - 0.16 * throat * (1 - smooth(p.y, 0.1, 0.32)))
    },
    {
      up: lateral,
      rows: 60,
      columns: 56,
      count: stag ? 21200 : 13900,
      tile: [1.72, 2],
      length: (p) => (stag ? 0.063 : 0.034) * (1 - 0.64 * smooth(p.y, 0.29, 0.61)),
      comb: (dir, p) => dir.set(-0.5 - 0.33 * cos(p.y * 7), -1, 0),
      sculpt(p, u) {
        const shape = bulk + (1 - bulk) * smooth(u, 0.61, 0.82)
        p.z *= shape
        p.x = p.x * shape + 0.63 * p.y * (1 - shape)
      },
      blendNormal(n, p) {
        const blend = 1 - smooth(p.y + 0.32 * p.x, 0.14, 0.4)
        const throat = smooth(p.x - 0.63 * p.y, 0.04, 0.17)
        n.lerp(
          shoulderNormal.set(0.71 * (p.x + 0.16), 0.38 * p.y - 0.145 * throat, p.z).normalize(),
          blend,
        ).normalize()
      },
    },
  )
  const { head, ears, eyes, jaw } = skull(neck, stag)
  const plume = exhale(head, scale)
  const legs = []
  for (const s of [-1, 1]) for (const front of [true, false]) legs.push(leg(root, front, s, torsoPigment))
  const shade = shadow(root, 2.39, 1.57, 0.49)
  combine(root)
  snowLight(root)
  const start = stag ? [8.2, 22.25] : [8.4, 24.64]
  const end = stag ? [4.2, 17.92] : [6.46, 19.39]
  const total = Math.hypot(end[0] - start[0], end[1] - start[1])
  let angle = Math.atan2(start[1] - end[1], end[0] - start[0])
  const floor = (a, b) => {
    const dx = (cos(angle) * a + sin(angle) * b) * scale
    const dz = (-sin(angle) * a + cos(angle) * b) * scale
    return (snowLevel(root.position.x + dx, root.position.z + dz) - root.position.y) / scale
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
    root.position.set(x, snowLevel(x, z), z)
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
    // Pitch about the spine, leaving the hooves free to solve for snow
    // height on each side of the slope. The head is level when listening.
    const slope = Math.atan2(floor(0.61, 0) - floor(-0.61, 0), 1.22) * 0.83
    torso.position.set(0.966 * sin(slope), lift + 0.966 * (1 - cos(slope)), 0)
    torso.rotation.z = slope
    torso.scale.z = 1 + breath * 1.83
    const flick = Math.max(0, cos(0.777 * t + phase)) ** 45
    tail.rotation.z = -0.06 - 0.37 * flick
    tail.rotation.y = flick * 0.44 * sin(t * 16)

    // Aim the muzzle at the local snow line, accounting for both neck
    // length and the slope so the animal can forage facing either way.
    const pivotX = 0.49 * cos(slope) - 0.027 * sin(slope)
    const pivotY = 0.966 + lift + 0.49 * sin(slope) + 0.027 * cos(slope)
    const reach = Math.hypot(0.411, 0.61)
    const rest = Math.atan2(0.61, 0.411)
    const bite = -0.797 + 0.055 * sin(t * 2.36 + phase)
    let tipX = 1.16
    let reachAngle = 0
    for (let pass = 0; pass < 2; pass++) {
      const target = floor(tipX, 0) + 0.008 - 0.35 * sin(bite) + 0.221 * cos(bite)
      reachAngle = Math.asin(T.MathUtils.clamp((target - pivotY) / reach, -0.988, -0.23))
      tipX = pivotX + reach * cos(reachAngle) + 0.35 * cos(bite) + 0.221 * sin(bite)
    }
    const upright = 0.023 * stride + breath + 0.085 * awareness + 0.6 * slope
    const neckPitch = T.MathUtils.lerp(upright, reachAngle - rest, graze)
    neck.rotation.z = neckPitch - slope
    const headPitch = T.MathUtils.lerp(-0.09 + 0.031 * sin(t * 1.42 + phase), bite, smooth(graze, 0, 0.94))
    head.rotation.z = headPitch - neckPitch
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
    plume(t, phase, curse, graze)
    for (const move of legs) move(distance, speed, lift, floor, turn, slope)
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
