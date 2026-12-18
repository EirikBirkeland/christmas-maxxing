import { evening } from './evening.js'
import { winterSounds } from './ambience.js'
const names = ['lys-i-snoen', 'baklengs-jul', 'slatten', 'vinterdag', 'stille-sno']
const tracks = names.map((name) => {
  const audio = new Audio('music/' + name + '.mp3')
  audio.loop = true
  audio.volume = 0
  return audio
})
let selected = 0,
  enabled = true,
  started = false,
  radioOn = false,
  fade = 0,
  revision = 0
let context, engine, pan, gain, filter, ambience
function unlock() {
  if (!context) {
    context = new AudioContext()
    ambience = winterSounds(context)
    // A ragged two-stroke pulse, idle to full revs. Keep it separate
    // from the score so it can be located by ear around the cottage.
    const cycle = context.createBuffer(1, 1024, context.sampleRate)
    const data = cycle.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length
      data[i] = Math.tanh(
        (Math.sin(t * 6.28) + Math.sin(t * 31.4) + Math.random() - 0.5) * 4 * Math.exp(-t * 4),
      )
    }
    engine = context.createBufferSource()
    engine.loop = true
    engine.buffer = cycle
    gain = context.createGain()
    gain.gain.value = 0
    pan = context.createStereoPanner()
    filter = context.createBiquadFilter()
    engine.connect(filter).connect(pan).connect(gain).connect(context.destination)
    engine.start()
  }
  if (context.state === 'suspended' || context.state === 'interrupted') context.resume()
}
export function motor(t, distance, balance, attack = 0) {
  if (!context) return
  const now = context.currentTime
  const rev = Math.min(
    1,
    attack + Math.pow(Math.max(0, Math.sin(t * 2.87)), 4) * 0.55 + 0.19 * Math.sin(t * 1.33) ** 2,
  )
  const firing = t < 1.1 ? Math.max(0, Math.sin(t * 17)) : 0.94
  const audible = enabled && !document.hidden && distance < 30
  gain.gain.setTargetAtTime(
    audible ? (firing * (0.14 + 0.08 * attack)) / (1 + distance * 0.29) : 0,
    now,
    0.04,
  )
  if (!audible) return
  engine.playbackRate.setTargetAtTime(
    ((76 + rev * 107 + Math.random() * 8) * 1024) / context.sampleRate,
    now,
    0.034,
  )
  filter.frequency.setTargetAtTime(900 + rev * 3300, now, 0.05)
  pan.pan.setTargetAtTime(Math.max(-0.95, Math.min(0.95, balance)), now, 0.06)
}
function pauseMusic() {
  revision++
  cancelAnimationFrame(fade)
  for (const track of tracks) {
    track.pause()
    track.volume = 0
  }
}
function silence() {
  pauseMusic()
  if (ambience) ambience.mute()
  if (gain) {
    gain.gain.cancelScheduledValues(context.currentTime)
    gain.gain.value = 0
  }
}
function fadeTo(target, duration) {
  const volumes = tracks.map((a) => a.volume)
  const begin = performance.now()
  function crossfade(now) {
    const t = Math.min(1, Math.max(0, (now - begin) / duration))
    tracks.forEach((a, i) => {
      if (i === target) {
        const peak = [0.27, 0.27, 0.155, 0.237, 0.181][i]
        a.volume = volumes[i] + (peak - volumes[i]) * Math.sin(t * Math.PI * 0.5)
      } else {
        a.volume = volumes[i] * Math.cos(t * Math.PI * 0.5)
        if (t === 1) a.pause()
      }
    })
    if (t < 1) fade = requestAnimationFrame(crossfade)
  }
  fade = requestAnimationFrame(crossfade)
}
export function radioPlaying(playing) {
  if (playing === radioOn) return
  radioOn = playing
  if (!playing) return start(true)
  revision++
  cancelAnimationFrame(fade)
  fadeTo(-1, 350)
}
async function start(force = false) {
  if (!enabled || document.hidden || selected < 0) return
  armSound()
  // The synthesized soundscape can play while the MP3 is still loading.
  started = true
  if (radioOn) return
  const track = tracks[selected]
  if (!force && !track.paused) return
  const request = ++revision
  cancelAnimationFrame(fade)
  try {
    await track.play()
    if (request !== revision || track.paused) return
    fadeTo(selected, selected === 2 ? 160 : 1120)
  } catch (error) {
    if (request === revision && error.name !== 'AbortError') pauseMusic()
  }
}
const ordinary = (index) => index === 0 || index === 3 || index === 4
function arrangement() {
  if (evening.minute < 1010) return 3
  if (evening.minute >= 1290) return 4
  return 0
}
export function score(index) {
  if (index === 0) index = arrangement()
  // Arrangements use identical bar lengths. Join the phrase in progress.
  if (index !== selected && ordinary(selected) && ordinary(index))
    tracks[index].currentTime = tracks[selected].currentTime
  selected = index
  if (index < 0) {
    silence()
    return
  }
  if (index === 2) tracks[index].currentTime = 0
  start(true)
}
function toggle() {
  enabled = !(started && enabled)
  if (enabled) start()
  else silence()
}
// Walking and looking with two thumbs can finish without a click.
document.addEventListener('touchend', () => start(), { passive: true, capture: true })
document.addEventListener('click', () => start())
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.code === 'KeyM') toggle()
  else if (event.code !== 'Enter') start()
})
export function armSound() {
  if (window.AudioContext) unlock()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) silence()
  else if (started) start()
})

export function soundscape(camera, feet, cues) {
  if (ordinary(selected) && arrangement() !== selected) score(0)
  if (!ambience || !started || !enabled || document.hidden || selected < 0 || context.state !== 'running')
    return
  ambience.update(camera, feet, ordinary(selected) ? 0 : selected, cues)
}
