import { idleClock } from './idle.js'
import { cameraGlide } from './glide.js'
import { verticalJump, trampoline } from './jump.js'
import { framePacing } from './framePacing.js'
import { geometryDetail } from './detail.js'
import { adaptiveGraphics } from './quality.js'
import { gpuTest } from './gpuTest.js'
import { animateTrees } from './treeSpirit.js'
import { bakeFirelight, firelight } from './firelight.js'
import { soundscape } from './music.js'
import { cottageRadio } from './radio.js'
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
  floor,
  loft,
  finish,
  inGarden,
} from './world.js'
import { contactMap, weather, snowDetail, updateShadows } from './winter.js'
import './house.js'
import './basement.js'
import './christmas.js'
import { crib, flicker } from './interior.js'
import './eve.js'
import './terrace.js'
import { birds } from './bullfinches.js'
import { cat, wildlife } from './wildlife.js'
import { traffic } from './road.js'
import { grounds } from './grounds.js'
import { clockwork } from './clockwork.js'
import { advanceEvening, timeControls } from './evening.js'
import { buildTrampoline } from './trampoline.js'
import { gliderWings } from './gliderWings.js'
import { cameraTour } from './tour.js'

const loading = document.querySelector('#loading')
const progress = document.querySelector('#progress')
// Count completed stages, leaving the bar indeterminate during the download.
// Give the browser a paint between expensive pieces of scene construction.
function checkpoint(completed) {
  progress.setAttribute('aria-valuenow', completed)
  progress.style.setProperty('--completed', completed / 5)
  return new Promise(requestAnimationFrame)
}

let transform, trees, chase, graphics, wings, radio
const pacing = framePacing()
const loadTest = gpuTest(renderer, pacing)
async function start() {
  await checkpoint(1)
  buildTrampoline()
  radio = cottageRadio()
  timeControls()
  contactMap()
  finish()

  await checkpoint(2)
  bakeFirelight(scene, renderer)
  // The same reflection maps are used during both versions of Christmas.
  crib.visible = false
  captureReflections()
  crib.visible = true
  updateShadows()
  transform = enchant(scene)

  await checkpoint(3)
  // Share the chase’s offscreen warm-up pass with the hidden tree meshes.
  traffic(22)
  trees = animateTrees()
  chase = pursuit(cat)
  trees(0, 0)
  traffic(0)
  const setGeometry = geometryDetail(scene)
  graphics = adaptiveGraphics(renderer, (detail, scale) => {
    resizeOptics(detail)
    setGeometry(detail)
    snowDetail(detail, scale)
    loadTest.configure(detail, scale)
  })
  size()
  window.addEventListener('resize', size)
  wings = gliderWings(scene, camera)
  enterGarden()

  const now = await checkpoint(4)
  last = now
  idle.activity(now)
  frame(now)
  await checkpoint(5)
  loading.dispatchEvent(new Event('ready'))
  renderer.setAnimationLoop(frame)
}
function size() {
  graphics.resize()
  camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight)
  camera.updateProjectionMatrix()
}
const glide = cameraGlide()
const jump = verticalJump()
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
// The idle camera has its own route. Never move the player to a tour stop.
const pos = camera.position.clone()
function enterGarden() {
  jump.cancel()
  jumpView()
  glide.cancel()
  resetSteps()
  eyeLevel = 1.73
  upstairs = false
  yaw = 0.437
  pitch = -0.109
  feet = surface(5.87, 13.44, upstairs)
  baseY = feet + eyeLevel
  pos.set(5.87, baseY, 13.44)
  camera.position.copy(pos)
  camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  keys.clear()
}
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
  if (f || r) eyeLevel = 1.56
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
  if (!touchscreen) return glide.mouse(dx, dy, pitch)
  glide.cancel()
  yaw -= dx * 0.005
  pitch = Math.max(-1.48, Math.min(1.48, pitch + dy * 0.005))
}
function restart() {
  if (!chase.caught) return
  chase.toggle()
  touch.forward = touch.right = 0
  fingers.clear()
  enterGarden()
}
function toggleSpooky() {
  radio.close()
  if (chase.caught) restart()
  else chase.toggle()
}
document.querySelector('#spooky').onclick = toggleSpooky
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
  if (e.code === secretKey && !e.ctrlKey && !e.metaKey && !e.altKey) return toggleSpooky()
  if (chase.caught) {
    if (e.code === 'KeyR') restart()
    return
  }
  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.code === 'KeyE') return radio.press()
    if (e.code === 'KeyM') radio.close()
  }
  keys.add(e.code)
  if (e.code === 'Escape') document.body.classList.remove('walk')
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
function releaseInput() {
  keys.clear()
  glide.cancel()
  fingers.clear()
  touch.forward = touch.right = 0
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
    radioTap: e.pointerType === 'touch' && radio.hit(e) ? [e.clientX, e.clientY] : null,
    walk: e.pointerType === 'touch' && e.clientX < innerWidth * 0.45,
  })
}
canvas.onpointermove = (e) => {
  if (document.pointerLockElement === canvas) return look(e.movementX, e.movementY)
  const f = fingers.get(e.pointerId)
  if (!f) return
  if (f.radioTap && Math.hypot(e.clientX - f.radioTap[0], e.clientY - f.radioTap[1]) > 9)
    f.radioTap = null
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
  if (!f) return
  if (f.walk) touch.forward = touch.right = 0
  if (f.radioTap && e.type === 'pointerup' && radio.hit(e)) radio.toggle()
  fingers.delete(e.pointerId)
}
if (navigator.maxTouchPoints) deploy.textContent = 'Åpne vingene'
let simulation = 0
let last = performance.now()
const idle = idleClock(last)
const tour = cameraTour((paused) => {
  chase.pause(paused)
  if (!paused) {
    camera.position.copy(pos)
    camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  }
})
function activity() {
  idle.activity(performance.now())
  tour.stop()
}
// Capture first, so a key that wakes the tour acts on the player's own view.
for (const event of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'wheel', 'click']) {
  document.addEventListener(event, activity, { capture: true, passive: true })
}
document.addEventListener(
  'pointermove',
  (event) => {
    if (event.movementX || event.movementY || event.pointerType === 'touch') activity()
  },
  true,
)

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
function frame(now) {
  if (document.hidden || !pacing.due(now, graphics.gpuMs)) return
  const frameMs = now - last
  const dt = Math.max(0, Math.min(0.08, frameMs / 1000))
  const wasBouncing = jump.bouncing
  const idleSeconds = idle.seconds(now, keys.size > 0 || fingers.size > 0 || chase.caught)
  const touring = idleSeconds >= 0
  let listenerFloor
  if (touring) {
    listenerFloor = tour.show(idleSeconds, mischief.value > 0, simulation, feet)
    if (mischief.value === 0) cat.pose(simulation, 0, 0, 0, 0, 0)
  } else {
    if (!chase.caught) {
      walk(dt)
      camera.position.copy(pos)
    }
    listenerFloor = feet
    chase.tick(dt, feet, jump.height)
  }
  const playing = !chase.caught
  if (playing) simulation += dt
  advanceEvening(playing && !touring ? dt : 0, mischief.value)
  const aerialHeight = jump.bouncing ? jump.height : 0
  transform(simulation, dt, aerialHeight)
  const ordinary = mischief.value === 0
  if (crib.visible !== ordinary) {
    crib.visible = ordinary
    updateShadows()
  }
  trees(simulation, dt)
  traffic(simulation)
  grounds(simulation)
  dryPrints(simulation)
  wildlife(simulation, footstep)
  const cues = clockwork(simulation, now / 1000)
  cues.cat = touring ? 'hush' : chase.catCue
  if (!wasBouncing && jump.bouncing) cues.spring = 'launch'
  if (
    wasBouncing &&
    !jump.bouncing &&
    Math.hypot(pos.x - trampoline.x, pos.z - trampoline.z) <= trampoline.mat
  )
    cues.spring = 'landing'
  cues.inLoft = playing && !touring && upstairs && feet === loft
  soundscape(camera, listenerFloor, cues)
  wings(simulation, dt, jump.gliding && playing, jump.height)
  last = now
  weather(simulation, aerialHeight)
  flicker(now / 1000)
  firelight()
  birds(simulation)
  chimney(simulation)
  loadTest.update(frameMs, graphics.gpuMs)
  graphics.frame(frameMs, draw)
  radio.update(playing && !touring && feet === floor && !jump.active)
}

start().catch((error) => window.reportError(error))
