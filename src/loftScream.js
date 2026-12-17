import { loftPartitions } from './world.js'

const { PI, sin, cos, exp, random, hypot } = Math
const ramp = (t) => Math.min(1, Math.max(0, t))

// A damped resonance. Moving its centre frequency changes the vowel
// independently of the pitch of the vocal cords.
function resonance(width, rate) {
  const decay = exp((-PI * width) / rate)
  let last = 0,
    older = 0
  return (input, hz) => {
    const angle = (2 * PI * hz) / rate
    const output =
      2 * decay * cos(angle) * last - decay * decay * older + (1 - decay) * 2 * sin(angle) * input
    older = last
    last = output
    return output
  }
}

export function wallScream() {
  const rate = 32000
  const buffer = new AudioBuffer({ length: 3.6 * rate, sampleRate: rate })
  const wave = buffer.getChannelData(0)
  const throat = resonance(170, rate)
  const mouth = resonance(230, rate)
  const rasp = resonance(540, rate)
  const timber = resonance(48, rate)
  let phase = 0,
    jitter = 0
  for (let $_ = 0; $_ < wave.length; $_++) {
    const t = $_ / rate
    const noise = 2 * random() - 1
    jitter += 0.027 * (noise - jitter)
    // The boards split, then a breath catches twice before it gives out.
    const splinter = exp(-44 * t) + 0.63 * exp(-88 * Math.abs(t - 0.136))
    const jaw = ramp((t - 0.17) * 10) * ramp((2.06 - t) * 4.1)
    const breath = ramp(t * 7) * ramp((2.33 - t) * 1.52)
    const strain = 0.79 + 0.12 * sin(36 * t + 1.8 * sin(6 * t)) + 0.09 * sin(73 * t)
    const breakInVoice = 1 - 0.72 * exp(-230 * (t - 0.96) ** 2) - 0.55 * exp(-150 * (t - 1.78) ** 2)
    const high = 553 + 105 * sin(2.61 * t) + 87 * ramp((t - 0.98) * 12) + 37 * sin(38 * t + sin(23 * t))
    const hz = 143 + jaw * high * breakInVoice ** 0.19
    phase += (2 * PI * hz * (1 + jitter * 0.86)) / rate
    const folds = Math.tanh(4 * sin(phase + 0.42 * sin(phase * 0.527))) * (0.67 + 0.33 * sin(0.49 * phase))
    const air = (folds * jaw + 1.41 * noise) * strain * breath * breakInVoice
    const voice = throat(air, 520 + 536 * jaw) + mouth(air, 1100 + 565 * jaw) + 0.68 * rasp(air, 3020)
    const wood = timber(8 * noise * splinter + 0.56 * voice, 187)
    wave[$_] = 0.76 * Math.tanh(2.04 * voice + 2.28 * wood + noise * splinter * 0.37) * ramp(t * 1100)
  }
  // Short, unequal reflections keep the sound inside the pitched roof.
  for (const delay of [977, 1559, 2237, 3181]) {
    let echo = 0
    for (let $_ = delay; $_ < wave.length; $_++) {
      echo += 0.31 * (wave[$_ - delay] - echo)
      wave[$_] += 0.29 * echo
    }
  }
  return buffer
}

// Start in one timber wall, with a lower answer across the same room.
// The sources stay fixed as the listener turns or backs away.
export function hauntedWalls(context, bus, buffer) {
  const voices = new Set()
  function voice(x, z, rate, delay, amount) {
    const source = context.createBufferSource()
    const level = context.createGain()
    const stereo = context.createStereoPanner()
    source.buffer = buffer
    source.playbackRate.value = rate
    level.gain.value = 0
    source.connect(level).connect(stereo).connect(bus)
    const sound = { source, level, stereo, x, z, amount }
    voices.add(sound)
    source.onended = () => voices.delete(sound)
    source.start(context.currentTime + delay)
  }
  function hush() {
    if (!voices.size) return
    const now = context.currentTime
    for (const { source, level } of voices) {
      level.gain.setTargetAtTime(0, now, 0.009)
      source.stop(now + 0.05)
    }
    voices.clear()
  }
  function update(trigger, x, z, pan, soften) {
    if (trigger) {
      let [left, right] = loftPartitions
      if (x < left) [left, right] = [-4.42, left]
      else if (x > right) [left, right] = [right, 4.42]
      const side = random() < 0.5 ? 1 : -1
      const leadOnLeft = random() < 0.5
      voice(leadOnLeft ? left : right, side * 1.06, 0.94 + random() * 0.1, 0, 0.26)
      voice(leadOnLeft ? right : left, -side * 1.06, 0.72 + random() * 0.07, 0.26, 0.155)
    }
    for (const sound of voices) {
      const dx = sound.x - x,
        dz = sound.z - z
      soften(sound.stereo.pan, pan(dx, dz), 0.024)
      soften(sound.level.gain, sound.amount / (1 + 0.16 * hypot(dx, dz)), 0.012)
    }
  }
  return { update, hush }
}
