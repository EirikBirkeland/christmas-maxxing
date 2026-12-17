import * as T from 'three'
import { camera, floor, solids, V, sin } from './world.js'
import { clock } from './spell.js'
import { familiar } from './familiar.js'
import { ambush, clearPounce } from './ambush.js'

const { smoothstep, lerp } = T.MathUtils
const leap = 0.44,
  impact = 0.82,
  floorHit = 1.41
const bites = [1.75, 2.33, 2.71]
const blackout = document.querySelector('#blackout')

export function possession(kitten) {
  const { cat, head, bed, pose } = kitten
  const changeShape = familiar(kitten)
  const state = ambush()
  const start = V(),
    center = V(),
    offset = V(),
    direction = V()
  const rotation = new T.Quaternion()
  const aim = new T.Object3D()
  const blockers = solids.filter(
    (item) =>
      item.min < floor + 1 &&
      item.max > floor + 0.3 &&
      Math.abs(item.x - bed.position.x) < item.w + 2.3 &&
      Math.abs(item.z - bed.position.z) < item.d + 2.3,
  )
  let heading = 0,
    tilt = 0,
    cue = ''

  function reset() {
    state.reset()
    cue = ''
    heading = tilt = 0
    blackout.hidden = true
    changeShape(0, 0, 0, 0)
    pose(clock.value, 0, 0, 0, 0, 0)
  }
  reset()

  function strike(t, previous) {
    const crossed = (instant) => previous < instant && t >= instant
    const launch = smoothstep(t, leap, impact)
    const fall = smoothstep(t, impact, floorHit)
    const hit = Math.max(0, t - impact)
    const jolt = sin(32 * hit) * Math.exp(-6 * hit)
    const reach = smoothstep(t, leap - 0.08, impact)
    const pin = reach * (1 - 0.53 * smoothstep(t, impact, floorHit))
    const crouch = smoothstep(t, 0, leap) * (1 - launch)
    let bite = 0,
      gape = 0.12 + 0.8 * reach * (1 - fall)
    if (crossed(leap)) cue = 'shriek'
    if (crossed(impact)) cue = 'impact'
    if (crossed(floorHit)) cue = 'floor'
    for (const instant of bites) {
      const delay = t - instant
      const close = smoothstep(delay, -0.095, 0)
      bite += close * (1 - smoothstep(delay, 0.02, 0.21))
      gape += 0.84 * smoothstep(delay, -0.29, -0.07) * (1 - close)
      if (crossed(instant)) cue = 'bite'
    }
    pose(clock.value + t, 1, heading, lerp(tilt, -0.09, launch), crouch, pin)
    changeShape(clock.value + t, 1, pin + 0.13 * bite, gape)
    // Turn the eye toward the spring, then fall backwards. The floor stays in
    // world space, so even the low cat close-up ends looking up at the rafters.
    center.copy(head.position).applyQuaternion(cat.quaternion).add(cat.position)
    const angle = Math.atan2(center.y - start.y, Math.hypot(center.x - start.x, center.z - start.z))
    const pitch = lerp(angle, 1.07, fall)
    aim.rotation.set(pitch - 0.13 * jolt + 0.089 * bite, bed.rotation.y + heading, 0, 'YXZ')
    aim.rotation.z = 0.46 * fall + 0.077 * jolt + 0.078 * bite * sin(t * 14)
    camera.quaternion.slerpQuaternions(rotation, aim.quaternion, smoothstep(t, 0, leap))
    camera.position.copy(start).addScaledVector(direction, 0.114 * fall)
    camera.position.y = lerp(start.y, floor + 0.146, fall) + 0.027 * jolt

    // Plant the head relative to the lens at contact. Let the shoulders
    // extend behind it, with the forefeet reaching past both sides.
    const gap = 0.37 - 0.064 * jolt + 0.042 * fall - 0.159 * bite
    offset.set(0.018 * sin(t * 14) * fall, 0.004 + 0.027 * fall, -gap)
    offset.applyQuaternion(camera.quaternion).add(camera.position)
    center.lerp(offset, launch)
    center.y += 0.081 * sin(Math.PI * launch)
    cat.quaternion.slerp(camera.quaternion, launch)
    cat.position.copy(center).sub(offset.copy(head.position).applyQuaternion(cat.quaternion))
    blackout.hidden = false
    const dark = smoothstep(t, 2.59, 2.79)
    blackout.style.opacity = Math.min(1, dark + 0.31 * Math.abs(jolt) + 0.7 * bite)
  }

  function tick(dt, night, feet, altitude) {
    cue = ''
    if (!night) {
      pose(clock.value, 0, 0, 0, 0, 0)
      return
    }
    const previous = state.attack
    const lastStare = state.stare
    if (!previous) {
      direction.subVectors(camera.position, bed.position)
      const distance = Math.hypot(direction.x, direction.z)
      const target = Math.atan2(direction.x, direction.z) - bed.rotation.y
      const diff = target - heading
      heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 6))
      const elevation = -Math.atan2(direction.y - 0.29, Math.max(0.05, distance - 0.13))
      tilt += (Math.max(-1.22, Math.min(0.32, elevation)) - tilt) * (1 - Math.exp(-dt * 6))
      const close = feet === floor && altitude < 0.01 && clearPounce(bed.position, camera.position, blockers)
      const before = state.change
      state.advance(dt, close)
      if (close && before < 0.19 && state.change >= 0.19) cue = 'purr'
      if (!close && lastStare) cue = 'hush'
      if (state.attack) {
        start.copy(camera.position)
        rotation.copy(camera.quaternion)
        direction.y = 0
        direction.normalize()
      }
    } else state.advance(dt, true)
    if (state.attack) {
      strike(state.attack, previous)
      return
    }
    if (state.stare > 0 && !lastStare) cue = 'growl'
    const tense = smoothstep(state.stare, 0.6, 1.8)
    pose(clock.value, state.change, heading, tilt, 0.23 * tense, 0)
    changeShape(clock.value, state.change, 0, 0.16 + 0.1 * sin(clock.value * 6.8) + 0.36 * tense)
  }

  return {
    tick,
    reset,
    get caught() {
      return state.attack > 0
    },
    get finished() {
      return state.attack > 3.18
    },
    get cue() {
      return cue
    },
  }
}
