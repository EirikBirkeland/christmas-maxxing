import { hauntedWalls, wallScream } from './loftScream.js'
import { clock } from './spell.js'
import { insideCellar } from './surface.js'
import { footstep } from './steps.js'
import { evening, midnight } from './evening.js'
import { headlamps } from './road.js'

const { sin, cos, exp, PI, random, hypot } = Math
const noise = () => random() * 2 - 1
const choose = (arr) => arr[Math.floor(random() * arr.length)]
const clamp = (x) => Math.min(1, Math.max(0, x))

// Synthesize before the first frame. The first gesture only has to connect
// these buffers to the live audio graph and start playback.
function sample(duration, signal) {
  const rate = 32000
  const buffer = new AudioBuffer({ length: Math.round(duration * rate), sampleRate: rate })
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = signal(i / rate, 1 / rate)
  return buffer
}

// The slap of the fabric dies away before the coils stop vibrating.
function trampolineSound() {
  return sample(0.64, (t) => {
    const thump = sin(2 * PI * (63 * t + 1.4 * (1 - exp(-39 * t))))
    const coils = sin(2 * PI * 231 * t) + 0.6 * sin(2 * PI * 297 * t)
    return (
      (1 - exp(-840 * t)) *
      (thump * exp(-18 * t) + 0.14 * coils * exp(-8 * t) + 0.27 * noise() * exp(-48 * t))
    )
  })
}

// A purr breaking into two uneven pitches, then a short, much higher squeal.
function catSounds() {
  let throat = 0,
    phase = 0
  const growl = sample(2.01, (t, dt) => {
    throat += 0.083 * (noise() - throat)
    phase += 2 * PI * dt * (64 + 18 * t + 4 * sin(33 * t) + 13 * throat)
    const pulse = 0.71 + 0.29 * sin(phase / 3 + sin(9 * t))
    const voice = sin(phase + 0.63 * sin(phase * 0.496)) + 0.34 * sin(phase * 2.13) + throat
    return clamp(t * 2) * clamp((2.01 - t) * 5) * pulse * Math.tanh(1.9 * voice)
  })
  const shriek = sample(0.46, (t, dt) => {
    phase += dt * 2 * PI * (370 + 540 * sin(7 * t) + 51 * sin(52 * t) + noise() * 46)
    const cry = sin(phase + 1.1 * sin(phase * 0.49)) + 0.36 * noise()
    return clamp(t * 57) * clamp((0.46 - t) * 5) * cry
  })
  const impact = sample(0.46, (t) => {
    const body = sin(2 * PI * (47 * t + 0.68 * (1 - exp(-43 * t))))
    return clamp(1200 * t) * (body * exp(-11 * t) + 0.76 * noise() * exp(-33 * t))
  })
  const bite = sample(0.22, (t) => {
    const cracks =
      exp(-130 * t) + 0.79 * exp(-190 * Math.abs(t - 0.027)) + 0.52 * exp(-133 * Math.abs(t - 0.066))
    return clamp(t * 2100) * (cracks * (noise() + 0.63 * sin(3400 * t)) + 0.38 * sin(630 * t) * exp(-25 * t))
  })
  return { purr: growl, growl, shriek, impact, floor: impact, bite }
}

function footfall(surface) {
  const snow = surface === 'snow',
    stone = surface === 'stone'
  const pitch = (snow ? 70 : stone ? 121 : 91) * (1 + noise() * 0.08)
  let bass = 0,
    grit = 0,
    crunch = 0
  return sample(0.325, (t, dt) => {
    const seed = noise()
    bass += (seed - bass) * dt * 1500
    grit += (seed - grit) * dt * 8300
    // Heel and toe have separate attacks. A floorboard resonates longer
    // than packed snow. The concrete room has a short reflected knock.
    const body = sin(2 * PI * pitch * t + 1.5 * sin(24 * t))
    const toe = Math.max(0, t - 0.085)
    const envelope = clamp(t * 460) * exp(-t * 25) + 0.47 * clamp(toe * 180) * exp(-toe * 26)
    if (snow) {
      crunch *= 1 - dt * 396
      if (random() < dt * 610) crunch = random()
      return envelope * (0.39 * body + 1.6 * bass + 0.56 * grit + crunch * (seed - grit) * 0.62)
    }
    const resonance = sin(2 * PI * pitch * 2.46 * t)
    let floor = envelope * (body * 0.68 + resonance * 0.19 + bass * 0.81 + grit * (stone ? 0.61 : 0.26))
    if (stone) floor += 0.126 * grit * exp(-toe * 15) * clamp(toe * 90)
    return floor
  })
}

function birdNote(pitch) {
  let phase = 0
  return sample(0.288, (t, dt) => {
    const f = t / 0.288
    phase += 2 * PI * dt * (pitch + 96 * sin(PI * f) - 157 * f + 12 * sin(87 * t))
    return (sin(phase) + 0.09 * sin(2 * phase) + noise() * 0.027) * sin(PI * f) ** 1.42
  })
}

function ember() {
  let fleck = 0
  return sample(0.128, (t, dt) => {
    fleck += (noise() - fleck) * dt * 17400
    return (fleck + 0.18 * sin(4213 * t)) * clamp(t * 1200) * exp(-72 * t)
  })
}

function board(pitch) {
  let phase = 0,
    grain = 0
  return sample(0.466, (t, dt) => {
    // A plank bends, catches against its neighbour and lets go.
    grain += (noise() - grain) * dt * 1260
    const flex = sin((PI * t) / 0.466)
    phase += 2 * PI * dt * (pitch + 61 * flex - 34 * t + 3 * sin(65 * t) + grain * 14)
    const chatter = 0.52 + 0.25 * sin(77 * t) + 0.18 * sin(108 * t)
    const timber = 0.64 * sin(phase) + 0.26 * sin(phase * 2.017) + 0.11 * sin(phase * 3.68)
    return flex ** 1.4 * chatter * (timber + grain * 0.83)
  })
}

function escapement(pitch) {
  let click = 0
  return sample(0.097, (t, dt) => {
    click += (noise() - click) * dt * 10400
    const snap = sin(pitch * 2 * PI * t) * 0.49 + click * 0.74
    const rebound = Math.max(0, t - 0.009)
    return (
      snap * clamp(t * 2600) * exp(-135 * t) +
      0.38 * sin(2 * PI * pitch * 0.54 * rebound) * exp(-65 * rebound)
    )
  })
}

function churchBell() {
  // The low hum rings on after the nominal and minor third have decayed.
  return sample(6.4, (t) => {
    const phase = 2 * PI * 293.66 * t
    const hum = 0.28 * sin(phase * 0.501) * exp(-0.54 * t)
    const prime = (0.39 * sin(phase) + 0.17 * sin(phase * 1.0034)) * exp(-0.67 * t)
    const tierce = 0.213 * sin(phase * 1.19) * exp(-0.85 * t)
    const upper = 0.143 * sin(phase * 2.004) * exp(-1.27 * t) + 0.079 * sin(phase * 2.736) * exp(-2.8 * t)
    return (hum + prime + tierce + upper) * clamp(t * 22) * clamp(6.4 - t)
  })
}

// Two wooden organ pipes, each squeezed by its own little set of bellows.
// The second, lower note hangs in the air a little longer.
function cuckooPipes(haunted) {
  let phase = 0,
    breath = 0
  return sample(1.12, (time, dt) => {
    const second = time >= 0.44
    const t = second ? time - 0.44 : time
    const length = second ? 0.52 : 0.34
    const pressure = clamp(t / 0.036) * clamp((length - t) / 0.099)
    const frequency = haunted ? (second ? 367 : 542) : second ? 659 : 784
    const bend = haunted ? 1 - 0.27 * t + 0.038 * sin(45 * t) : 1 - 0.014 * t
    phase += 2 * PI * dt * frequency * bend * (1 - 0.043 * exp(-61 * t))
    breath += 0.36 * (noise() - breath)
    const air = sin(phase) + 0.096 * sin(2 * phase) + 0.056 * sin(3 * phase) + breath * 0.067
    const echo = haunted ? 0.39 * sin(0.496 * phase) + 0.25 * sin(1.019 * phase) : 0
    const lever = 0.28 * exp(-93 * t) * (breath + sin(1270 * t))
    return lever + 0.55 * (air + echo) * pressure * (0.87 + 0.13 * exp(-14 * t))
  })
}

function motor() {
  // Four cylinders turning steadily with a trace of vibration in the exhaust.
  return sample(2, (t) => {
    const phase = 2 * PI * 56 * t + 0.42 * sin(2 * PI * t) + 0.13 * sin(5 * PI * t)
    const rumble = 0.27 * sin(phase * 0.5) + 0.37 * sin(phase) + 0.19 * sin(phase * 2)
    return rumble + 0.114 * sin(phase * 3) + 0.055 * sin(phase * 5) + 0.022 * sin(phase * 8)
  })
}

function synthesize() {
  const feet = {}
  for (const surface of ['wood', 'stone', 'snow'])
    feet[surface] = Array.from({ length: 3 }, () => footfall(surface))
  const whistles = [1785, 1950, 2180].map(birdNote)
  const sparks = Array.from({ length: 4 }, ember)
  const rush = sample(2.61, noise)
  const creaks = [147, 183, 216].map(board)
  const ticks = [1293, 971].map(escapement)
  const pipes = [cuckooPipes(false), cuckooPipes(true)]
  return {
    feet,
    whistles,
    sparks,
    rush,
    creaks,
    ticks,
    pipes,
    bell: churchBell(),
    trampoline: trampolineSound(),
    cat: catSounds(),
    engine: motor(),
    scream: wallScream(),
  }
}
const samples = window.AudioContext && synthesize()

export function winterSounds(context) {
  const { feet, whistles, sparks, rush, creaks, ticks, bell, engine } = samples
  const bus = context.createGain()
  bus.gain.value = 0
  bus.connect(context.destination)
  const walls = hauntedWalls(context, bus, samples.scream)
  const wind = context.createGain(),
    fire = context.createGain(),
    birds = context.createGain()
  const firePan = context.createStereoPanner(),
    birdPan = context.createStereoPanner()
  wind.gain.value = fire.gain.value = birds.gain.value = 0
  wind.connect(bus)
  fire.connect(firePan).connect(bus)
  birds.connect(birdPan).connect(bus)
  function gust(destination, frequency, q, rate, amount, balance) {
    const source = context.createBufferSource()
    source.buffer = rush
    source.loop = true
    source.playbackRate.value = rate
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = frequency
    band.Q.value = q
    const level = context.createGain()
    level.gain.value = amount
    const pan = context.createStereoPanner()
    pan.pan.value = balance
    source.connect(band).connect(level).connect(pan).connect(destination)
    source.start(0, random() * 2)
    return band
  }
  const left = gust(wind, 178, 0.79, 0.67, 0.054, -0.63)
  const right = gust(wind, 282, 0.98, 0.91, 0.043, 0.72)
  gust(wind, 1190, 0.91, 0.81, 0.009, 0)
  gust(fire, 130, 0.85, 0.58, 0.08, 0)
  gust(fire, 2460, 0.72, 1.06, 0.009, 0)

  const traffic = context.createGain()
  const motorPan = context.createStereoPanner()
  const cabin = context.createBiquadFilter()
  cabin.type = 'lowpass'
  cabin.Q.value = 0.45
  traffic.gain.value = 0
  traffic.connect(cabin).connect(motorPan).connect(bus)
  const road = context.createBufferSource()
  road.buffer = engine
  road.loop = true
  road.connect(traffic)
  road.start()
  gust(traffic, 412, 0.68, 0.84, 1.18, -0.17)
  gust(traffic, 1370, 0.52, 0.91, 0.74, 0.14)

  const bells = context.createGain()
  const churchPan = context.createStereoPanner()
  bells.gain.value = 0
  bells.connect(churchPan).connect(bus)

  function play(buffer, destination, volume, rate, pan = 0) {
    const source = context.createBufferSource()
    const level = context.createGain()
    const stereo = context.createStereoPanner()
    source.buffer = buffer
    source.playbackRate.value = rate
    level.gain.value = volume
    stereo.pan.value = pan
    source.connect(level).connect(stereo).connect(destination)
    source.start()
    return source
  }
  let lastStep = footstep.time,
    nextBird = 0,
    nextPop = 0,
    nextCreak = 0,
    lastTick = -1,
    muted = true,
    driving = false,
    lastMinute = evening.minute,
    revision = evening.revision,
    latestBell = -30,
    echo = Infinity
  const tolls = new Set()
  const catVoices = new Set()
  function hushCat() {
    for (const voice of catVoices) voice.stop()
    catVoices.clear()
  }
  function hushBells() {
    for (const source of tolls) source.stop()
    tolls.clear()
    echo = Infinity
    lastMinute = evening.minute
    revision = evening.revision
  }
  function strike(rate) {
    const source = play(bell, bells, 1, rate)
    tolls.add(source)
    source.onended = () => tolls.delete(source)
  }
  function mute() {
    bus.gain.cancelScheduledValues(context.currentTime)
    bus.gain.value = 0
    lastStep = footstep.time
    muted = true
    walls.hush()
    hushCat()
    hushBells()
  }

  function update(camera, feetY, score, { call, scream, inLoft, spring, cat }) {
    const now = context.currentTime
    const { x, y, z } = camera.position
    const inside = insideCellar(x, z)
    const vestibule = x > 1.8 && x < 4.54 && z < -3.27 && z > -5.68
    const cellar = inside && feetY < -1
    const outside = !inside && !vestibule
    const yaw = camera.rotation.y
    const pan = (dx, dz) => (0.83 * (dx * cos(yaw) - dz * sin(yaw))) / Math.max(0.46, hypot(dx, dz))
    const soften = (param, value, period = 0.076) => param.setTargetAtTime(value, now, period)
    const fireDistance = hypot(3.85 - x, 1.07 - y, 1.52 - z)
    const fireplace = inside && feetY < 1 && !cellar ? clamp(1 - fireDistance / 6.1) ** 1.37 : 0
    const perch = hypot(7.6 - x, 1.36 - y, 5.8 - z)
    const nearby = outside && score === 0 ? clamp(1 - perch / 6.5) : 0
    const aboveTrees = clamp((y - feetY - 6) / 28)
    if (spring) play(samples.trampoline, bus, 0.078, spring === 'launch' ? 1.1 : 0.85)
    if (catVoices.size && (score === 0 || cat === 'hush')) hushCat()
    if (cat && cat !== 'hush') {
      const rate = cat === 'floor' ? 0.74 : cat === 'purr' ? 0.52 : 1 + noise() * 0.07
      const volume = { purr: 0.044, growl: 0.093, shriek: 0.102, impact: 0.2, floor: 0.17, bite: 0.18 }
      const voice = play(
        samples.cat[cat],
        bus,
        volume[cat],
        rate,
        cat === 'growl' || cat === 'purr' ? pan(3.012 - x, 1.32 - z) : 0,
      )
      catVoices.add(voice)
      voice.onended = () => catVoices.delete(voice)
    }
    soften(bus.gain, score === 2 ? 0.32 : 1)
    soften(
      wind.gain,
      (outside ? 1 + aboveTrees * 1.4 : cellar ? 0.02 : 0.085) *
        (0.71 + 0.13 * sin(now * 0.68) + 0.14 * sin(now * 0.39)),
      0.39,
    )
    soften(left.frequency, 190 + 59 * sin(now * 0.56), 0.4)
    soften(right.frequency, 294 + 83 * cos(now * 0.46), 0.4)
    soften(fire.gain, fireplace * (0.9 + 0.1 * sin(3.7 * now)), 0.17)
    soften(firePan.pan, pan(3.85 - x, 1.52 - z))
    soften(birds.gain, nearby)
    soften(birdPan.pan, pan(7.6 - x, 5.8 - z))

    if (headlamps.w > 0) {
      driving = true
      const dx = headlamps.x - x,
        dz = headlamps.y - z
      const range = hypot(dx, dz, Math.max(1.18, y - feetY - 0.6))
      const approach = -(dx * sin(headlamps.z) + dz * cos(headlamps.z)) / range
      const passing = headlamps.w / (1 + (range / 6.9) ** 1.6)
      soften(traffic.gain, passing * (outside ? 0.059 : cellar ? 0.003 : 0.012))
      soften(cabin.frequency, outside ? 4800 : cellar ? 270 : 520)
      soften(motorPan.pan, pan(dx, dz))
      soften(road.playbackRate, 1 + 0.023 * approach)
    } else if (driving) {
      driving = false
      soften(traffic.gain, 0)
    }

    if (inLoft && score > 0) walls.update(scream, x, z, pan, soften)
    else walls.hush()

    if (call) {
      const distance = hypot(-4.19 - x, 2.45 - y, -0.25 - z)
      const volume = (outside ? 0.05 : cellar ? 0.043 : 0.21) / (1 + (distance / 5.7) ** 2)
      play(samples.pipes[score === 0 ? 0 : 1], bus, volume, 1, pan(-4.19 - x, -0.25 - z))
    }
    const tick = Math.floor(clock.value)
    if (tick !== lastTick) {
      lastTick = tick
      const distance = hypot(-4.33 - x, 2.14 - y, -0.25 - z)
      if (inside && !cellar && distance < 4.3)
        play(ticks[tick % 2], bus, 0.023 * clamp(1 - distance / 4.3) ** 1.5, 1, pan(-4.33 - x, -0.25 - z))
    }
    // Only a crossed hour can start the bells. Seeking, changing score or
    // coming back from a hidden tab must not replay missed hours.
    const minute = evening.minute
    const crossed = Math.floor(minute / 60) > Math.floor(lastMinute / 60)
    if (muted || revision !== evening.revision || score !== 0) {
      hushBells()
      muted = false
    } else if (crossed && (evening.running || minute === midnight) && now - latestBell > 18) {
      strike(1)
      latestBell = now
      echo = now + 2.51
    } else if (now >= echo) {
      if (now - echo < 0.35) strike(0.749)
      echo = Infinity
    }
    lastMinute = minute
    if (tolls.size) {
      soften(bells.gain, outside ? 0.026 : cellar ? 0.003 : 0.009)
      soften(churchPan.pan, pan(-12 - x, 91 - z))
    }
    if (fireplace > 0 && now >= nextPop) {
      nextPop = now + 0.058 + random() ** 2 * 0.52
      play(choose(sparks), fire, 0.014 + random() * 0.046, 0.58 + random() * 0.82)
    }
    if (nearby < 0.14) nextBird = now + 1.19
    else if (now >= nextBird) {
      nextBird = now + 5.7 + random() * 8.4
      play(choose(whistles), birds, 0.014, 0.978 + random() * 0.05)
    }

    if (lastStep === footstep.time) return
    lastStep = footstep.time
    if (clock.value - lastStep > 0.1) return
    const { surface, stair, running, side: foot } = footstep
    if (surface === 'wood' && now >= nextCreak && random() < (stair ? 0.39 : 0.16)) {
      nextCreak = now + 1.75
      play(choose(creaks), bus, 0.019, 0.94 + noise() * 0.083, 0.13 * foot)
    }
    play(
      choose(feet[surface]),
      bus,
      running ? 0.046 : 0.032,
      (running ? 1.09 : 0.955) + noise() * 0.068,
      0.088 * foot,
    )
  }
  return { mute, update }
}
