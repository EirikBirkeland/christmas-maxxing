import * as T from 'three'
import { evening, updateDaylight } from './evening.js'

// The desktop shortcut stays unlisted. No persistent state on reload.
export const secretKey = 'KeyH'
export const mischief = { value: 0 }
export const clock = { value: 0 }
let active = false
let phase = 0
export function switchSpell() {
  active = !active
  document.body.classList.toggle('midnight', active)
  document.querySelector('#spooky').setAttribute('aria-pressed', String(active))
  document.querySelector('#time').open = false
  return active
}

export function enchant(scene) {
  const palette = []
  const rooms = []
  function paint(color, afternoon, sunset, haunted) {
    palette.push({
      color,
      night: color.clone(),
      afternoon: new T.Color(afternoon),
      sunset: new T.Color(sunset),
      haunted: new T.Color(haunted),
    })
  }
  paint(scene.fog.color, 0xb4ccde, 0xc99a98, 0x374754)
  const density = scene.fog.density
  let groundFog = density
  let key, sky
  scene.traverse((source) => {
    if (source.isDirectionalLight) {
      key = source
      paint(source.color, 0xffe6c2, 0xff9363, 0x8aafc5)
    }
    if (source.isHemisphereLight) {
      sky = source
      paint(source.color, 0xc1d9f7, 0xa2b1e1, 0x6e889a)
      paint(source.groundColor, 0xc6cde3, 0x987990, 0x544650)
    }
    if (source.isPointLight) {
      const { x, z, y } = source.position
      // Cold light by the windows, embers in the hearth. Keep some
      // warmth in the decorations even after the room has gone dark.
      let color = 0xb56345
      if (source.castShadow) color = 0xe17140
      else if (y < 0) color = 0x829a9c
      else if (y > 3) color = 0x7f8eab
      else if (z < -2 || x < 0) color = 0x7395a3
      else if (z > 4) color = 0xc78350
      paint(source.color, source.color, source.color, color)
      // Leave the fire and cellar on. Let each room light up in turn.
      if (!source.castShadow && y > 0) {
        const indoors = Math.abs(x) < 4.5 && Math.abs(z) < 3.33
        const minute = indoors ? (y > 3 ? 1002 + x * 3 : z < 0 ? 932 : 956 + x * 3) : 978 + z * 1.8
        rooms.push({ source, minute, power: source.intensity, floor: indoors ? 0.23 : 0.025 })
      }
    }
  })
  const keyBase = key.intensity,
    skyBase = sky.intensity
  let previous = -1
  return (now, dt, altitude = 0) => {
    clock.value = now
    const next = T.MathUtils.clamp(phase + (active ? dt : -dt) * 0.83, 0, 1)
    const haze = Math.hypot(1, altitude / 13)
    scene.fog.density = groundFog / haze
    if (next === phase && previous === evening.minute) return
    previous = evening.minute
    phase = next
    const amount = T.MathUtils.smootherstep(phase, 0, 1)
    mischief.value = amount
    const { day, sunset } = updateDaylight(amount)
    groundFog = density * (1 + 0.48 * amount - 0.31 * day * (1 - amount))
    scene.fog.density = groundFog / haze
    for (const shade of palette)
      shade.color
        .copy(shade.night)
        .lerp(shade.afternoon, day)
        .lerp(shade.sunset, sunset * 0.86)
        .lerp(shade.haunted, amount)
    for (const room of rooms) {
      const lit = T.MathUtils.smoothstep(previous, room.minute, room.minute + 4)
      room.source.intensity = room.power * T.MathUtils.lerp(room.floor, 1, lit + (1 - lit) * amount)
    }
    key.intensity = keyBase + (1 - amount) * (day * 0.95 - sunset * 0.41)
    sky.intensity = skyBase + (1 - amount) * day * 0.98
  }
}
