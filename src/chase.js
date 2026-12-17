import { footsteps } from './tracks.js'
import * as T from 'three'
import { camera, scene, renderer, V } from './world.js'
import { switchSpell } from './spell.js'
import { woodsman } from './woodsman.js'
import { possession } from './possession.js'
import { paths } from './routes.js'
import { armSound, score, motor } from './music.js'

export const delaySeconds = 90
export const dread = { value: 0 },
  peril = { value: 0 }
const warning = 3.4

// The woodsman spawns behind the player. Frustum culling would otherwise
// defer the shader and geometry uploads until the first turn towards him.
function prepareWoodsman(root) {
  // Include the lane so arriving traffic has no first-frame shader stall.
  const preview = new T.PerspectiveCamera(87, 1, 0.035, 35)
  preview.position.set(-7.5, 1, 14)
  const buffer = new T.WebGLRenderTarget(32, 32, { type: T.HalfFloatType })
  const previous = renderer.getRenderTarget()
  root.visible = true
  renderer.setRenderTarget(buffer)
  renderer.render(scene, preview)
  renderer.setRenderTarget(previous)
  root.visible = false
  buffer.dispose()
}

export function pursuit(cat) {
  const haunting = possession(cat)
  const { root, animate } = woodsman()
  prepareWoodsman(root)
  const markSnow = footsteps(1.26)
  const enemy = root.position
  const target = V()
  const end = document.querySelector('#ending')
  let pausedWoodsman = false
  let map,
    night = false,
    elapsed = 0,
    age = 0,
    fall = 0
  let route = [],
    step = 0,
    nextSearch = 0
  const heading = V(),
    direction = V()
  const sight = new T.Object3D()
  const caughtRotation = new T.Quaternion()
  function toggle() {
    haunting.reset()
    night = switchSpell()
    if (night) {
      armSound()
      if (!map) map = paths()
    }
    elapsed = age = nextSearch = fall = step = 0
    route = []
    root.visible = false
    dread.value = peril.value = 0
    end.hidden = true
    document.body.classList.remove('hunted')
    motor(0, Infinity, 0)
    score(night ? 1 : 0)
  }
  function approach(dt) {
    if (age >= nextSearch) {
      route = map.route(enemy, target)
      step = 0
      nextSearch = age + 0.29
    }
    let distance = dt * (1.09 + 0.13 * Math.sin(age * 5.6))
    while (step < route.length && distance > 0) {
      const next = route[step]
      const len = enemy.distanceTo(next)
      if (len <= distance) {
        enemy.copy(next)
        step++
        distance -= len
      } else {
        enemy.lerp(next, distance / len)
        break
      }
    }
    markSnow(enemy.x, enemy.y, enemy.z)
    const facing = route[Math.min(step + 2, route.length - 1)] || target
    direction.subVectors(facing, enemy)
    const angle = Math.atan2(direction.x, direction.z)
    const diff = angle - root.rotation.y
    root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 10))
  }
  function strike(dt) {
    fall += dt
    const lift = T.MathUtils.smoothstep(fall, 0, 0.61)
    animate(age, dt, 0, lift)
    sight.position.copy(camera.position)
    sight.lookAt(enemy.x, enemy.y + 1.46, enemy.z)
    sight.rotateY(Math.PI)
    camera.quaternion.slerpQuaternions(
      caughtRotation,
      sight.quaternion,
      T.MathUtils.smoothstep(fall, 0, 0.38),
    )
    camera.rotateZ(-0.12 * lift)
    if (fall > 0.92) gameOver()
  }
  function gameOver() {
    score(-1)
    if (document.pointerLockElement) document.exitPointerLock()
    end.hidden = false
    end.querySelector('button').focus()
  }
  function tick(dt, feet, altitude = 0) {
    if (document.hidden || !end.hidden) return
    const held = haunting.caught
    if (!fall) haunting.tick(dt, night, feet, altitude)
    if (!night) return
    if (haunting.caught) {
      if (!held) {
        document.body.classList.add('hunted')
        if (root.visible) score(1)
        root.visible = false
        motor(0, Infinity, 0)
        dread.value = peril.value = 0
      }
      if (haunting.finished) gameOver()
      return
    }
    elapsed += dt
    if (!map.prepare() || elapsed < delaySeconds) return
    target.copy(camera.position)
    target.y = feet
    if (!root.visible) {
      enemy.copy(map.spawn(target, camera.getWorldDirection(heading)))
      root.rotation.y = Math.atan2(target.x - enemy.x, target.z - enemy.z)
      root.visible = true
      document.body.classList.add('hunted')
      score(-1)
    }
    const last = age
    age += dt
    dread.value = T.MathUtils.smoothstep(age, 0, 1.8)
    if (last < warning && age >= warning) score(2)
    if (age > warning && !fall) approach(dt)
    direction.subVectors(enemy, target)
    // Route on the ground, but keep a jumper out of reach until landing.
    direction.y -= altitude
    const distance = direction.length()
    const pan = direction.normalize().dot(heading.set(1, 0, 0).applyQuaternion(camera.quaternion))
    motor(age, age < 0.66 ? Infinity : distance, pan, fall ? 1 : 0)
    peril.value = 1 - T.MathUtils.smoothstep(distance, 1, 8)
    // Route length prevents grabs across a thin wall or the loft railing.
    if (!fall && age > warning && distance < 1.04 && route.length - step <= 9) {
      route = map.route(enemy, target)
      step = 0
      if (route.length <= 9) {
        caughtRotation.copy(camera.quaternion)
        fall = 0.001
      }
    }
    if (fall) strike(dt)
    else animate(age, dt, age > warning ? 1 : 0, peril.value * 0.38)
  }
  return {
    tick,
    toggle,
    pause(paused) {
      if (paused) {
        pausedWoodsman = root.visible
        root.visible = false
        motor(0, Infinity, 0)
      } else {
        root.visible = pausedWoodsman
      }
    },
    get caught() {
      return fall > 0 || haunting.caught
    },
    get catCue() {
      return fall ? '' : haunting.cue
    },
    atDoor(x, y, z) {
      return root.visible && Math.abs(enemy.y - y) < 1.65 && Math.hypot(enemy.x - x, enemy.z - z) < 1.55
    },
  }
}
