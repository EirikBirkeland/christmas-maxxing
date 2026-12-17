import { animateTrees } from './treeSpirit.js'
import { bakeFirelight, firelight } from './firelight.js'
import { soundscape } from './music.js'
import { footstep, walkSteps, resetSteps } from './steps.js'
import { dryPrints } from './melt.js'
import { surface, onStair, onBackSteps, insideCellar } from './surface.js'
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
import { contactMap, weather, snowfall, updateShadows } from './winter.js'
import './house.js'
import './basement.js'
import './christmas.js'
import { crib, flicker, showTrain } from './interior.js'
import { nativityView } from './nativity.js'
import './eve.js'
import './terrace.js'
import { birds } from './bullfinches.js'
import { wildlife } from './wildlife.js'
import { traffic, cueTraffic } from './road.js'
import { grounds } from './grounds.js'
import { clockwork } from './clockwork.js'
import { advanceEvening, timeControls } from './evening.js'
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
const chase = pursuit()
trees(0, 0)
traffic(0)
function size() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(11500000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight)
  resizeOptics()
  camera.aspect = innerWidth / innerHeight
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
  [6.46, 14.75, 2.89, 0.184],
  [6.62, 4.34, -0.62, 0.15],
  [-11.4, 3.7, 0.875, 0.16, 1.425],
  [2.434, 1.28, -1.64, 0.453, 0.443],
  [-3.09, -0.25, PI / 2, 0.056, 1.76],
  [-1.12, 5.2, 1.21, 0.46],
  [-0.47, 2.8, 1.12, 0.18],
  [8.53, 2.44, -0.055, 0.304, 1.16],
  nativityView,
]
const keys = new Set()
let yaw, pitch, feet, upstairs, eyeLevel
let framedView = -1
const pos = camera.position
function view(i) {
  if (chase.hunting) return
  const target = views[i]
  const [x, z, a, b, height = 1.56] = typeof target === 'function' ? target(camera.aspect) : target
  framedView = typeof target === 'function' ? i : -1
  resetSteps()
  eyeLevel = height
  if (i === 5) showTrain()
  if (i === 14 || i === 18) cueTraffic(simulation)
  upstairs = i === 4
  yaw = a
  pitch = b
  feet = surface(x, z, upstairs, i === 9)
  pos.set(x, feet + eyeLevel, z)
  keys.clear()
}
function move(x, z) {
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
  const down = (...codes) => Number(codes.some((code) => keys.has(code)))
  const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + touch.forward
  const r = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + touch.right
  const speed =
    (feet >= 0 && onStair(pos.x, pos.z)) || onBackSteps(pos.x, pos.z)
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
  walkSteps(pos.x - beforeX, pos.z - beforeZ, pos, feet, yaw, dt, simulation)
  if (f || r) {
    eyeLevel = 1.56
    framedView = -1
  }
  pos.y += (feet + eyeLevel - pos.y) * (1 - Math.exp(-dt * 17))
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
function look(dx, dy) {
  if (chase.caught) return
  framedView = -1
  yaw -= dx * 0.0025
  pitch = Math.max(-1.48, Math.min(1.48, pitch + dy * 0.0025))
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
window.addEventListener('blur', () => keys.clear())
document.addEventListener('pointerlockchange', () =>
  document.body.classList.toggle('walk', document.pointerLockElement === canvas),
)
canvas.addEventListener('click', (e) => {
  if (e.pointerType !== 'touch' && canvas.requestPointerLock) canvas.requestPointerLock()
})
const fingers = new Map()
canvas.onpointerdown = (e) => {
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
    look((e.clientX - f.x) * 2, (e.clientY - f.y) * 2)
    f.x = e.clientX
    f.y = e.clientY
  }
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  const f = fingers.get(e.pointerId)
  if (f && f.walk) touch.forward = touch.right = 0
  fingers.delete(e.pointerId)
}
if (navigator.maxTouchPoints)
  document.querySelector('#help').textContent = 'Drag left side to walk · Right side to look'
let simulation = 0
view(0)
let last = performance.now()
document.addEventListener('visibilitychange', () => {
  last = performance.now()
  keys.clear()
})
renderer.setAnimationLoop((now) => {
  const dt = Math.max(0, Math.min(0.08, (now - last) / 1000))
  if (!chase.caught) walk(dt)
  chase.tick(dt, feet)
  const playing = !chase.caught && !document.hidden
  if (playing) simulation += dt
  advanceEvening(playing ? dt : 0, mischief.value, snowfall.visible)
  transform(simulation, dt)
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
  cues.inLoft = playing && upstairs && feet === loft
  soundscape(camera, feet, cues)
  last = now
  weather(simulation)
  flicker(now / 1000)
  firelight()
  birds(simulation)
  chimney(simulation)
  expose()
})
