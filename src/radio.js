import { Raycaster, Vector3 } from 'three'
import { camera } from './world.js'
import { buildRadio, radioBounds } from './radioCabinet.js'
import { radioPlaying } from './music.js'

// Load the external player only on the first switch-on. The recording stays on YouTube.
let api
function youtube() {
  if (api) return api
  api = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    window.onYouTubeIframeAPIReady = () => resolve(window.YT)
    script.onerror = () => {
      script.remove()
      api = null
      reject(new Error('YouTube unavailable'))
    }
    document.head.append(script)
  })
  return api
}

export function cottageRadio() {
  const illuminate = buildRadio()
  const panel = document.querySelector('#radio')
  const screen = panel.querySelector('div')
  const status = panel.querySelector('output')
  const videoId = new URL(panel.querySelector('a').href).searchParams.get('v')
  const hint = document.querySelector('#radio-hint')
  const centre = radioBounds.getCenter(new Vector3())
  const projected = new Vector3()
  const target = radioBounds.clone().expandByScalar(0.05)
  const ray = new Raycaster()
  let receiver, timeout
  let nearby = false
  let aimed = false

  function listen(playing) {
    illuminate(playing)
    radioPlaying(playing)
  }
  function stop() {
    clearTimeout(timeout)
    if (receiver) {
      const player = receiver
      receiver = null
      player.destroy()
    }
    screen.replaceChildren()
    listen(false)
  }
  function close() {
    if (panel.hidden) return
    panel.hidden = true
    stop()
  }
  function unavailable() {
    stop()
    status.textContent = document.pointerLockElement ? 'Esc · Åpne på YouTube ↗' : 'Åpne sangen på YouTube ↗'
  }
  async function switchOn() {
    panel.hidden = false
    status.textContent = 'Kobler til YouTube …'
    if (location.protocol === 'file:') return unavailable()
    const mount = document.createElement('div')
    screen.append(mount)
    timeout = setTimeout(unavailable, 15000)
    try {
      const YT = await youtube()
      if (!mount.isConnected) return // Switched off while the API was loading.
      receiver = new YT.Player(mount, {
        width: '100%',
        height: 200,
        videoId,
        playerVars: { autoplay: 1, playsinline: 1, origin: location.origin },
        events: {
          onReady({ target }) {
            if (target !== receiver) return
            clearTimeout(timeout)
            target.setVolume(35)
            status.textContent = 'YouTube · randomVHStat ↗'
          },
          onAutoplayBlocked({ target }) {
            if (target !== receiver) return
            status.textContent = document.pointerLockElement ? 'Esc · Trykk på spill av' : 'Trykk på spill av'
          },
          onStateChange({ target, data }) {
            if (target !== receiver) return
            if (data === YT.PlayerState.PLAYING) {
              status.textContent = 'YouTube · randomVHStat ↗'
              listen(true)
            }
            if (data === YT.PlayerState.PAUSED) listen(false)
            if (data === YT.PlayerState.ENDED) close()
          },
          onError({ target }) {
            if (target === receiver) unavailable()
          },
        },
      })
    } catch {
      if (screen.firstChild === mount) unavailable()
    }
  }
  function toggle() {
    if (panel.hidden) switchOn()
    else close()
  }
  panel.querySelector('button').onclick = close
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) close()
  })
  illuminate(false)
  return {
    close,
    press() {
      if (aimed || !panel.hidden) toggle()
    },
    // CSS coordinates stay independent of dynamic resolution and device pixel ratio.
    hit(event) {
      if (!nearby) return false
      ray.setFromCamera(
        { x: (2 * event.clientX) / innerWidth - 1, y: 1 - (2 * event.clientY) / innerHeight },
        camera,
      )
      return ray.ray.intersectsBox(target)
    },
    toggle,
    update(onGroundFloor) {
      const { x, z } = camera.position
      // The aisle between the dining table, staircase and tree.
      nearby = onGroundFloor && z > 0.65 && z < 2.84 && x > -1.5 && x < 0.86
      if ((nearby || !panel.hidden) && document.body.classList.contains('hunted')) {
        close()
        nearby = false
      }
      aimed = false
      if (nearby) {
        projected.copy(centre).project(camera)
        aimed = projected.z < 1 && Math.abs(projected.x) < 0.52 && Math.abs(projected.y) < 0.65
      }
      const hidden = !aimed || !panel.hidden
      if (hint.hidden !== hidden) hint.hidden = hidden
    },
  }
}
