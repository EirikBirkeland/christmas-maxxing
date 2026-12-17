import { chimney } from './garden.js'
import {
  scene,
  camera,
  renderer,
  ground,
  PI,
  sin,
  cos,
  doors,
  solids,
  floor,
  loft,
  half,
  finish,
  lamp,
} from './world.js'
import { contactMap, weather, snowfall, updateShadows } from './winter.js'
import './house.js'
import './christmas.js'
import { flicker } from './interior.js'
contactMap()
finish()
function size() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(11500000 / (innerWidth * innerHeight))))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
size()
window.addEventListener('resize', size)
const views = [
  [6.38, 12.86, 0.47, -0.138],
  [18.2, -0.47, 1.53, 0.352],
  [6.38, -4.49, 1.57, 0.08],
  [-0.93, 1.04, -1.72, 0.115],
  [1.57, 1.14, 1.26, 0.18],
]
const keys = new Set()
let yaw, pitch, feet, upstairs
const pos = camera.position
const onStair = (x, z) => x >= -2 && x <= 0.52 && Math.abs(z) < 0.575
function surface(x, z, upper) {
  if (onStair(x, z)) return floor + ((loft - floor) * (x + 2)) / 2.52
  if (upper) return loft
  if (Math.abs(x) < 4.54 && Math.abs(z) < half + 0.03) return floor
  if (x > 1.8 && x < 4.54 && z < -3.27 && z > -5.68) return floor
  if (x >= 4.5 && x < 5.42 && Math.abs(z + 4.49) < 0.88) return x < 4.92 ? 0.29 : 0.21
  if (z > 3.33 && z < 5.87 && x > -5.08 && x < -1.37) return 0.36
  if (z > 3.47 && z < 5.85 && x > -1.37 && x < -0.89) return 0.2
  return ground(x, z)
}
function view(i) {
  const [x, z, a, b] = views[i]
  upstairs = i === 4
  yaw = a
  pitch = b
  feet = surface(x, z, upstairs)
  pos.set(x, feet + 1.56, z)
  keys.clear()
}
function move(x, z) {
  const stair = onStair(x, z)
  if (upstairs && !stair && (Math.abs(z) > 1.58 || Math.abs(x) > 4.19)) return
  if (upstairs && !stair && x > -2.07 && x < 0.52 && Math.abs(z) < 0.56) return
  const h = surface(x, z, upstairs)
  if (Math.abs(h - feet) > 0.35 || Math.hypot(x, z) > 26) return
  for (const obj of solids) {
    if (h + 0.04 >= obj.max || h + 1.55 <= obj.min) continue
    if (Math.abs(x - obj.x) < obj.w + 0.175 && Math.abs(z - obj.z) < obj.d + 0.175) return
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
  const speed = onStair(pos.x, pos.z) ? 1.35 : down('ShiftLeft', 'ShiftRight') ? 5.3 : 2.65
  const step = (dt * speed) / Math.max(1, Math.hypot(f, r))
  const dx = (r * cos(yaw) - f * sin(yaw)) * step,
    dz = (-f * cos(yaw) - r * sin(yaw)) * step
  const n = Math.ceil(step / 0.055)
  for (let i = 0; i < n; i++) {
    move(pos.x + dx / n, pos.z)
    move(pos.x, pos.z + dz / n)
  }
  pos.y += (feet + 1.56 - pos.y) * (1 - Math.exp(-dt * 17))
  camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  for (const door of doors) {
    const [x, , z] = door.center
    const target = feet < 2 && Math.hypot(x - pos.x, z - pos.z) < 1.85 ? 1 : 0
    if (target === door.open) continue
    door.open += Math.sign(target - door.open) * Math.min(Math.abs(target - door.open), dt * 2.7)
    door.pivot.rotation.y = door.angle + (door.open * PI) / 2
    updateShadows()
  }
}
const canvas = renderer.domElement
const touch = { forward: 0, right: 0 }
function look(dx, dy) {
  yaw -= dx * 0.0025
  pitch = Math.max(-1.48, Math.min(1.48, pitch + dy * 0.0025))
}
function toggle() {
  snowfall.visible = !snowfall.visible
  document.querySelector('#snow').textContent = snowfall.visible ? 'Snow on' : 'Snow off'
}
document
  .querySelectorAll('button')
  .forEach((button, i) => (button.onclick = () => (i === 5 ? toggle() : view(i))))
document.addEventListener('keydown', (e) => {
  if (e.repeat) return
  keys.add(e.code)
  if (/^Digit[1-5]$/.test(e.code)) view(Number(e.code.slice(-1)) - 1)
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
view(0)
let last = performance.now()
renderer.setAnimationLoop((now) => {
  walk(Math.min(0.08, (now - last) / 1000))
  last = now
  weather(now / 1000)
  flicker(now / 1000)
  chimney(now / 1000)
  renderer.render(scene, camera)
})
