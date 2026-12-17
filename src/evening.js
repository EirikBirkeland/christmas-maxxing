import * as T from 'three'

// Nine winter hours in thirty minutes. Hold the familiar view until the viewer
// chooses a time or starts the evening. The last bell leaves the sky at midnight.
export const afternoon = 15 * 60
export const midnight = 24 * 60
const initial = 20 * 60
const rate = (midnight - afternoon) / (30 * 60)
export const evening = { minute: initial, running: false, revision: 0 }
export const light = new T.Vector4(0, 0, 1, 1)
export const sun = new T.Vector3()
// Depth is relative to the original evening scene. Store footprints on a 0–1 scale.
export const initialDepth = (initial - afternoon) / (midnight - afternoon)
export const accumulation = { value: 0 }
let started = false
let refresh = () => {}
const { smoothstep } = T.MathUtils

export function seek(minute, running = false) {
  evening.minute = T.MathUtils.clamp(minute, afternoon, midnight)
  evening.running = running && minute < midnight
  evening.revision++
  started = true
  accumulation.value = (evening.minute - initial) / (midnight - afternoon)
  refresh()
}

export function advanceEvening(dt, enchanted, snowing) {
  if (evening.running && !enchanted && dt > 0) {
    const elapsed = Math.min(midnight - evening.minute, dt * rate)
    evening.minute += elapsed
    if (snowing) accumulation.value += elapsed / (midnight - afternoon)
    if (evening.minute >= midnight) evening.running = false
    refresh()
  }
}

export function updateDaylight(enchanted) {
  const minute = evening.minute
  const day = 1 - smoothstep(minute, 906, 1082)
  const sunset = smoothstep(minute, 900, 980) * (1 - smoothstep(minute, 980, 1072))
  const lamps = smoothstep(minute, 928, 1035)
  const northernLights = smoothstep(minute, 1048, 1180)
  light.set(day * (1 - enchanted), sunset * (1 - enchanted), lamps + (1 - lamps) * enchanted, northernLights)
  sun.set(-0.38 - (minute - 900) * 0.0017, 0.37 - (minute - 900) * 0.0025, 1).normalize()
  return { day, sunset }
}
updateDaylight(0)

export function timeControls() {
  const panel = document.querySelector('#time')
  const slider = panel.querySelector('input')
  const toggle = panel.querySelector('#play')
  const readout = panel.querySelector('output')
  let previousMinute = -1,
    previousPlayback
  refresh = () => {
    const minute = Math.floor(evening.minute)
    if (previousMinute === minute && previousPlayback === evening.running) return
    previousMinute = minute
    previousPlayback = evening.running
    const hour = Math.floor(minute / 60) % 24
    readout.value = String(hour).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
    slider.value = minute
    slider.setAttribute('aria-valuetext', readout.value)
    toggle.textContent = evening.running
      ? 'Ⅱ  Pause'
      : started && minute < midnight && minute > afternoon
        ? '▶  Resume'
        : '▶  Play evening'
    panel.classList.toggle('running', evening.running)
  }
  const changePlayback = () => {
    if (document.body.classList.contains('midnight')) return
    if (!started || evening.minute === midnight) seek(afternoon, true)
    else {
      evening.running = !evening.running
      refresh()
    }
  }
  toggle.onclick = changePlayback
  slider.oninput = () => seek(Number(slider.value))
  for (const button of panel.querySelectorAll('[data-minute]')) {
    button.onclick = () => seek(Number(button.dataset.minute))
  }
  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyT' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey)
      changePlayback()
    if (event.key === 'Escape') panel.open = false
  })
  document.addEventListener('pointerdown', (event) => {
    if (!panel.contains(event.target)) panel.open = false
  })
  refresh()
}
