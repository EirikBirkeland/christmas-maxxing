import { camera, PI, sin, cos } from './world.js'
import { surface } from './surface.js'
import { cueTraffic } from './road.js'
import { showTrain } from './interior.js'
import { stagView } from './wildlife.js'
import { nativityView } from './nativity.js'
import { trampolineView } from './trampoline.js'
import { tourFrame } from './idle.js'

function julenekView(aspect) {
  // Back away far enough to fit the birds on both sides of the bow.
  const distance = Math.min(2.5, Math.max(0.534, 0.85 / aspect))
  return [7.6 + sin(0.22) * distance, 5.8 + cos(0.22) * distance, 0.22, 0.045 / distance, 1.34]
}

function gardenView(aspect) {
  const distance = Math.min(21, Math.max(11.2, 8.2 / aspect))
  return [sin(0.437) * distance + 1.13, 3.3 + cos(0.437) * distance, 0.437, -0.11, 1.73]
}

// Each shot gives the centre of a short camera move. Close-ups have a much
// shorter rail than the landscapes. Only the camera visits these locations.
const shots = [
  { pose: [16.3, 1.51, 1.41, 0.284], travel: 1.3 }, // hill
  { pose: [-0.94, 1.2, -1.61, 0.094, 1.48], travel: 0.34 }, // hearth
  { pose: julenekView },
  { pose: stagView, travel: 0.22 },
  { pose: [-0.39, 1.13, -1.91, 0.067, 0.32], cue: showTrain },
  { pose: [0.18, 32.2, 0.006, -0.04], travel: 1.5 }, // gate
  { pose: [-1.12, 5.2, 1.21, 0.46], travel: 0.35 }, // terrace
  { pose: [-2.15, -1.37, -0.52, 0.31] }, // kitchen
  { pose: [1.57, 1.14, 1.26, 0.18], upper: true },
  { pose: [-3.09, -0.25, PI / 2, 0.056, 1.76] }, // cuckoo clock
  { pose: nativityView, travel: 0.045 },
  { pose: [6.62, 4.34, -0.62, 0.15], travel: 0.52 }, // playhouse
  { pose: [8.53, 2.44, -0.055, 0.304, 1.16] }, // teddy
  { pose: [1.38, -1.025, -0.109, -0.056] }, // embroidered deer
  { pose: [-11.4, 3.7, 0.875, 0.16, 1.425], cue: cueTraffic, travel: 0.42 },
  { pose: [3, 31, 3.28, 0.09, 5], travel: 1.4 }, // fjord
  { pose: [2.434, 1.28, -1.64, 0.453, 0.443], travel: 0.04 }, // cat
  { pose: [1.55, -2.4, -2.89, 0.22], below: true },
  { pose: [-0.47, 2.8, 1.12, 0.18], cue: cueTraffic }, // dining room
  { pose: [7.12, -3.58, 1.24, -0.02], travel: 0.28 }, // entrance
  { pose: trampolineView, travel: 0.59 },
  { pose: gardenView, travel: 1.1 },
]
const midnight = shots.filter((shot) => shot.pose !== nativityView)

export function cameraTour(onPause) {
  const curtain = document.querySelector('#blackout')
  let active = false
  let previous
  function stop() {
    if (!active) return
    active = false
    previous = null
    curtain.hidden = true
    document.body.classList.remove('tour')
    onPause(false)
  }
  function show(seconds, night, time, feet) {
    if (!active) {
      active = true
      document.body.classList.add('tour')
      document.querySelector('#time').open = false
      onPause(true)
    }
    const locations = night ? midnight : shots
    const { index, shade, pan } = tourFrame(seconds, locations.length)
    curtain.hidden = shade === 0
    if (shade) curtain.style.opacity = shade
    if (index < 0) return feet

    const shot = locations[index]
    if (previous !== shot) {
      previous = shot
      if (shot.cue) shot.cue(time)
    }
    const { pose, travel = 0.1, upper = false, below = false } = shot
    const [x, z, yaw, pitch, height = 1.56] = typeof pose === 'function' ? pose(camera.aspect) : pose
    const ground = surface(x, z, upper, below)
    const slide = pan * travel
    camera.position.set(x + cos(yaw) * slide, ground + height, z - sin(yaw) * slide)
    camera.rotation.set(-pitch + pan * 0.025, yaw + pan * 0.105, 0, 'YXZ')
    return ground
  }
  return { show, stop }
}
