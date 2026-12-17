import { cameraGlide } from './glide.js'
import { verticalJump, trampoline } from './jump.js'
import { framePacing } from './framePacing.js'
import { geometryDetail } from './detail.js'
import { adaptiveGraphics } from './quality.js'
import { gpuTest } from './gpuTest.js'
import { animateTrees } from './treeSpirit.js'
import { bakeFirelight, firelight } from './firelight.js'
import { soundscape } from './music.js'
import { footstep, walkSteps, resetSteps } from './steps.js'
import { dryPrints } from './melt.js'
import { surface, headroom, openSky, onStair, onBackSteps, insideCellar } from './surface.js'
import { pursuit } from './chase.js'
import { enchant, secretKey, mischief } from './spell.js'
import { resizeOptics, expose, captureReflections } from './optics.js'
import { chimney } from './garden.js'
import {
  scene,
  camera,
  renderer,
  PI,
  sin,
  cos,
  doors,
  solids,
  playerRadius,
  loft,
  finish,
  inGarden,
} from './world.js'
import { contactMap, weather, snowfall, snowDetail, updateShadows } from './winter.js'
import './house.js'
import './basement.js'
import './christmas.js'
import { crib, flicker, showTrain } from './interior.js'
import { nativityView } from './nativity.js'
import './eve.js'
import './terrace.js'
import { birds } from './bullfinches.js'
import { cat, wildlife, stagView } from './wildlife.js'
import { traffic, cueTraffic } from './road.js'
import { grounds } from './grounds.js'
import { clockwork } from './clockwork.js'
import { advanceEvening, timeControls } from './evening.js'
import { trampolineView, buildTrampoline } from './trampoline.js'
import { gliderWings } from './gliderWings.js'
buildTrampoline()
timeControls()
contactMap()
finish()
bakeFirelight(scene, renderer)
// The same reflection maps are used during both versions of Christmas.
crib.visible = false
captureReflections()
crib.visible = true
updateShadows()
const transform = enchant(scene)
traffic(22)
// Share the chase’s offscreen warm-up pass with the hidden tree meshes.
const trees = animateTrees()
const chase = pursuit(cat)
trees(0, 0)
traffic(0)
const pacing = framePacing()
const loadTest = gpuTest(renderer, pacing)
const setGeometry = geometryDetail(scene)
const graphics = adaptiveGraphics(renderer, (detail, scale) => {
  resizeOptics(detail)
  setGeometry(detail)
  snowDetail(detail, scale)
  loadTest.configure(detail, scale)
})
function size() {
  graphics.resize()
  camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight)
  camera.updateProjectionMatrix()
}
size()
window.addEventListener('resize', () => {
  size()
  if (framedView >= 0) view(framedView)
})
const views = [
  [5.87, 13.44, 0.437, -0.109, 1.73],
  [16.3, 1.51, 1.41, 0.284],
  [7.12, -3.58, 1.24, -0.02],
  [-0.94, 1.2, -1.61, 0.094, 1.48],
  [1.57, 1.14, 1.26, 0.18],
  [-0.39, 1.13, -1.91, 0.067, 0.32],
  [-2.15, -1.37, -0.52, 0.31],
  [1.38, -1.025, -0.109, -0.056],
  [7.72, 6.32, 0.22, 0.085, 1.34],
  [1.55, -2.4, -2.89, 0.22],
  [3, 31, 3.28, 0.09, 5],
  [0.18, 32.2, 0.006, -0.04],
  stagView,
  [6.62, 4.34, -0.62, 0.15],
  [-11.4, 3.7, 0.875, 0.16, 1.425],
  [2.434, 1.28, -1.64, 0.453, 0.443],
  [-3.09, -0.25, PI / 2, 0.056, 1.76],
  [-1.12, 5.2, 1.21, 0.46],
  [-0.47, 2.8, 1.12, 0.18],
  [8.53, 2.44, -0.055, 0.304, 1.16],
  nativityView,
  trampolineView,
]
const glide = cameraGlide()
const jump = verticalJump()
const wings = gliderWings(scene, camera)
const altitude = document.querySelector('#altitude')
const metres = altitude.querySelector('output')
const deploy = document.querySelector('#wings')
deploy.onclick = () => jump.deploy()
const normalNear = camera.near
const normalFar = camera.far
function jumpView() {
  const rise = jump.height
  camera.near = normalNear + rise * 0.008
  camera.far = normalFar + rise * 2
  camera.updateProjectionMatrix()
  if (!jump.bouncing) {
    document.body.classList.remove('airborne')
    altitude.hidden = true
    return
  }
  const label = (jump.rising ? '↑ ' : '↓ ') + Math.round(rise) + ' m'
  deploy.hidden = jump.gliding
  if (metres.textContent !== label) metres.textContent = label
}
const keys = new Set()
let yaw, pitch, feet, upstairs, eyeLevel, baseY
let framedView = -1
const pos = camera.position
function view(i) {
  if (chase.hunting) return
  const airborne = jump.bouncing
  jump.cancel()
  if (airborne) jumpView()
  const target = views[i]
  const [x, z, a, b, height = 1.56] = typeof target === 'function' ? target(camera.aspect) : target
  framedView = typeof target === 'function' ? i : -1
  glide.cancel()
  resetSteps()
  eyeLevel = height
  if (i === 5) showTrain()
  if (i === 14 || i === 18) cueTraffic(simulation)
  upstairs = i === 4
  yaw = a
  pitch = b
  feet = surface(x, z, upstairs, i === 9)
  baseY = feet + eyeLevel
  pos.set(x, baseY, z)
  keys.clear()
}
document.querySelector('#trampoline').onclick = () => view(views.indexOf(trampolineView))
function move(x, z) {
  if (jump.bouncing && !openSky(x, z)) return
  const below = feet < -1 && insideCellar(x, z)
  const stair = !below && onStair(x, z)
  if (upstairs && !stair && (Math.abs(z) > 1.58 || Math.abs(x) > 4.19)) return
  const h = surface(x, z, upstairs, below)
  if (Math.abs(h - feet) > 0.35 || !inGarden(x, z)) return
  for (const obj of solids) {
    if (h + 0.04 >= obj.max || h + 1.55 <= obj.min) continue
    if (Math.abs(x - obj.x) < obj.w + playerRadius && Math.abs(z - obj.z) < obj.d + playerRadius) return
  }
  pos.x = x
  pos.z = z
  feet = h
  if (stair) upstairs = h > loft - 0.38
}
function walk(dt) {
  ;[yaw, pitch] = glide.advance(dt, yaw, pitch)
  // A trampoline launch stays vertical until the wings start catching air.
  if (jump.bouncing && (!jump.gliding || jump.rising)) {
    pitch = jump.advance(dt, pitch)
    pos.y = feet + eyeLevel + jump.height
    camera.rotation.set(-pitch, yaw, 0, 'YXZ')
    jumpView()
    return
  }
  const down = (...codes) => Number(codes.some((code) => keys.has(code)))
  const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + touch.forward
  const r = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + touch.right
  if (views[framedView] === stagView) {
    if (f || r || jump.active || chase.hunting) framedView = -1
    else {
      const [x, z, heading] = stagView(camera.aspect)
      move(x, z)
      yaw = heading
    }
  }
  const speed = jump.gliding
    ? 1.95
    : (feet >= 0 && onStair(pos.x, pos.z)) || onBackSteps(pos.x, pos.z)
      ? 1.35
      : down('ShiftLeft', 'ShiftRight')
        ? 5.3
        : 2.65
  const step = (dt * speed) / Math.max(1, Math.hypot(f, r))
  const dx = (r * cos(yaw) - f * sin(yaw)) * step,
    dz = (-f * cos(yaw) - r * sin(yaw)) * step
  const beforeX = pos.x,
    beforeZ = pos.z
  const n = Math.ceil(step / 0.055)
  for (let i = 0; i < n; i++) {
    move(pos.x + dx / n, pos.z)
    move(pos.x, pos.z + dz / n)
  }
  if (!jump.active) walkSteps(pos.x - beforeX, pos.z - beforeZ, pos, feet, yaw, dt, simulation)
  if (f || r) {
    eyeLevel = 1.56
    framedView = -1
  }
  const previousBase = baseY
  baseY += (feet + eyeLevel - baseY) * (1 - Math.exp(-dt * 17))
  if (jump.active) {
    const airborne = jump.bouncing
    const clearance = headroom(pos.x, pos.z, feet, baseY - feet)
    pitch = jump.advance(dt, pitch, clearance, baseY - previousBase)
    if (airborne) jumpView()
  }
  if (jump.stepOn(pos.x, pos.z, pitch)) {
    baseY = feet + eyeLevel
    glide.cancel()
    document.body.classList.add('airborne')
    altitude.hidden = false
    jumpView()
  }
  pos.y = baseY + jump.height
  camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  for (const door of doors) {
    const [x, y, z] = door.center
    // On the front steps, allow room for the outward sweep before
    // the walker reaches the leading edge, including at a sprint.
    const approach = door.angle === PI / 2 && pos.x > x && Math.abs(pos.z - z) < 1.34
    const rate = approach && speed > 3.6 ? 4.4 : 2.7
    const reach = approach ? 1.47 + speed / rate : 1.85
    const target =
      (Math.abs(feet - y) < 1.65 && Math.hypot(x - pos.x, z - pos.z) < reach) || chase.atDoor(x, y, z) ? 1 : 0
    if (target === door.open) continue
    door.open += Math.sign(target - door.open) * Math.min(Math.abs(target - door.open), dt * rate)
    if (door.slide) door.pivot.position.x = door.closedX - door.slide * door.open
    else door.pivot.rotation.y = door.angle + door.open * door.swing
    updateShadows()
  }
}
const canvas = renderer.domElement
const touch = { forward: 0, right: 0 }
function look(dx, dy, touchscreen = false) {
  if (chase.caught) return
  if (jump.active && dy) jump.look()
  framedView = -1
  if (!touchscreen) return glide.mouse(dx, dy, pitch)
  glide.cancel()
  yaw -= dx * 0.005
  pitch = Math.max(-1.48, Math.min(1.48, pitch + dy * 0.005))
}
function toggle() {
  snowfall.visible = !snowfall.visible
  document.querySelector('#snow').textContent = snowfall.visible ? 'Snow on' : 'Snow off'
}
const more = document.querySelector('#more')
const cameras = document.querySelectorAll('nav button:not(#snow,#more)')
cameras.forEach((button, i) => (button.onclick = () => view(i)))
more.onclick = () => {
  const extra = more.getAttribute('aria-pressed') !== 'true'
  more.setAttribute('aria-pressed', String(extra))
  more.textContent = extra ? '‹ Back' : 'More ›'
  cameras.forEach((button, i) => (button.hidden = extra !== i >= 10))
}
document.querySelector('#snow').onclick = toggle
function restart() {
  if (!chase.caught) return
  chase.toggle()
  touch.forward = touch.right = 0
  fingers.clear()
  view(0)
}
document.querySelector('#ending button').onclick = restart
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !chase.caught && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault()
    if (e.repeat) return
    if (jump.active) jump.deploy()
    else jump.hop(headroom(pos.x, pos.z, feet, eyeLevel))
    return
  }
  if (e.repeat) return
  if (e.target.type === 'range' && e.code.startsWith('Arrow')) return
  if (chase.caught) {
    if (e.code === 'KeyR' || e.code === secretKey) restart()
    return
  }
  if (e.code === secretKey && !e.ctrlKey && !e.metaKey && !e.altKey) chase.toggle()
  keys.add(e.code)
  if (/^Digit[0-9]$/.test(e.code)) view(e.code === 'Digit0' ? 9 : Number(e.code.slice(-1)) - 1)
  if (e.code === 'KeyN') toggle()
  if (e.code === 'Escape') document.body.classList.remove('walk')
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
function releaseInput() {
  keys.clear()
  glide.cancel()
}
window.addEventListener('blur', releaseInput)
document.addEventListener('pointerlockchange', () => {
  const walking = document.pointerLockElement === canvas
  if (!walking) releaseInput()
  document.body.classList.toggle('walk', walking)
})
canvas.addEventListener('click', (e) => {
  if (document.pointerLockElement === canvas) return
  if (e.pointerType !== 'touch' && canvas.requestPointerLock) canvas.requestPointerLock()
})
const fingers = new Map()
canvas.onpointerdown = (e) => {
  if (document.pointerLockElement === canvas) return
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    walk: e.pointerType === 'touch' && e.clientX < innerWidth * 0.45,
  })
}
canvas.onpointermove = (e) => {
  if (document.pointerLockElement === canvas) return look(e.movementX, e.movementY)
  const f = fingers.get(e.pointerId)
  if (!f) return
  if (f.walk) {
    touch.forward = Math.max(-1, Math.min(1, (f.y - e.clientY) / 55))
    touch.right = Math.max(-1, Math.min(1, (e.clientX - f.x) / 55))
  } else {
    look(e.clientX - f.x, e.clientY - f.y, e.pointerType === 'touch')
    f.x = e.clientX
    f.y = e.clientY
  }
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  const f = fingers.get(e.pointerId)
  if (f && f.walk) touch.forward = touch.right = 0
  fingers.delete(e.pointerId)
}
if (navigator.maxTouchPoints) {
  document.querySelector('#help').textContent = 'Drag left side to walk · Right side to look'
  deploy.textContent = 'Open wings'
}
let simulation = 0
view(0)
let last = performance.now()
document.addEventListener('visibilitychange', () => {
  last = performance.now()
  pacing.reset()
  releaseInput()
})
function draw() {
  loadTest.draw()
  expose()
}
// Three uses requestAnimationFrame, paced by the browser's display refresh.
renderer.setAnimationLoop((now) => {
  if (document.hidden || !pacing.due(now, graphics.gpuMs)) return
  const frameMs = now - last
  const dt = Math.max(0, Math.min(0.08, frameMs / 1000))
  const wasBouncing = jump.bouncing
  if (!chase.caught) walk(dt)
  chase.tick(dt, feet, jump.height)
  const playing = !chase.caught
  if (playing) simulation += dt
  advanceEvening(playing ? dt : 0, mischief.value, snowfall.visible)
  const aerialHeight = jump.bouncing ? jump.height : 0
  transform(simulation, dt, aerialHeight)
  const ordinary = mischief.value === 0
  if (crib.visible !== ordinary) {
    crib.visible = ordinary
    document.body.classList.toggle('hide-crib', !ordinary)
    if (!ordinary && views[framedView] === nativityView) view(3)
    updateShadows()
  }
  trees(simulation, dt)
  traffic(simulation)
  grounds(simulation)
  dryPrints(simulation)
  wildlife(simulation, footstep)
  const cues = clockwork(simulation, now / 1000)
  cues.cat = chase.catCue
  if (!wasBouncing && jump.bouncing) cues.spring = 'launch'
  if (
    wasBouncing &&
    !jump.bouncing &&
    Math.hypot(pos.x - trampoline.x, pos.z - trampoline.z) <= trampoline.mat
  )
    cues.spring = 'landing'
  cues.inLoft = playing && upstairs && feet === loft
  soundscape(camera, feet, cues)
  wings(simulation, dt, jump.gliding && playing, jump.height)
  last = now
  weather(simulation, aerialHeight)
  flicker(now / 1000)
  firelight()
  birds(simulation)
  chimney(simulation)
  loadTest.update(frameMs, graphics.gpuMs)
  graphics.frame(frameMs, draw)
})
