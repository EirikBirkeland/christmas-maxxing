// Pixel budgets for a 16:9 image. The actual canvas keeps the window's aspect
// ratio, including in portrait. The first level always keeps full detail.
const budgets = [3200 * 1800, 2560 * 1440, 1920 * 1080, 1600 * 900, 1280 * 720, 960 * 540, 768 * 432]

export function renderLevels(width, height, deviceScale, maxSize, coarse = false) {
  const pixels = width * height
  const native = Math.min(deviceScale, Math.sqrt(11500000 / pixels), maxSize / Math.max(width, height))
  const levels = [{ ratio: native, detail: 0 }]
  // Small phone displays can already be below 720p at native size. Let
  // them shed geometry before cutting the number of pixels any further.
  if (coarse && pixels * native ** 2 <= 1280 * 720 * 1.12) levels.push({ ratio: native, detail: 2 })
  for (const budget of budgets) {
    const ratio = Math.sqrt(budget / pixels)
    if (ratio > native * 0.94) continue
    const balanced = budget >= 2560 * 1440 || (!coarse && levels.length === 1)
    levels.push({ ratio, detail: balanced ? 1 : 2 })
  }
  // Tiny windows can still benefit from simpler meshes and cheaper shading.
  const lowest = levels.at(-1)
  if (lowest.detail !== 2) levels.push({ ratio: lowest.ratio, detail: 2 })
  return levels
}

const target = 1000 / 60
const floor = 1000 / 30

// Sample presentation intervals, including dropped refreshes. A lone stall
// (switching views, opening a tab) shouldn't lower quality for the next shot.
export function frameBudget() {
  let settle, samples, elapsed, longest, late, overload, healthy, cooldown, sinceUpgrade
  function clearWindow() {
    samples = elapsed = longest = late = overload = 0
  }
  function reset() {
    clearWindow()
    healthy = cooldown = 0
    sinceUpgrade = Infinity
    settle = 5
  }
  reset()
  function sample(ms, gpu, index, last, pixelStep) {
    if (ms <= 0) return index
    if (settle > 0) {
      settle--
      return index
    }
    const duration = Math.min(ms, 150)
    sinceUpgrade += duration
    elapsed += duration
    longest = Math.max(longest, duration)
    samples++
    if (duration > floor + 0.5) late++
    overload = duration > floor + 0.5 ? overload + 1 : 0

    // Respond to a sustained sub-30 stretch within a few frames.
    const urgent = overload >= 5
    if (!urgent && (elapsed < 800 || samples < 8)) return index
    const mean = (elapsed - longest) / (samples - 1)
    const missed = late / samples
    cooldown = Math.max(0, cooldown - elapsed)
    let next = index
    // A stable refresh cap (e.g. battery saver) can't be fixed by making
    // the picture blurrier. GPU timings, when available, distinguish it.
    const steady =
      mean <= floor + 0.5 && (longest < mean + 1.5 || (Math.abs(mean - floor) < 0.5 && late <= 1))
    const capped = steady && mean > target * 1.12 && (gpu ? gpu < target * 0.78 : index > 0)
    // Project the pixel cost of the next level before attempting it. A fast
    // recovery is safe when even that larger image has plenty of headroom.
    const projected = gpu * pixelStep
    const plenty = gpu > 0 && projected < target * 0.5
    if (urgent || missed > 0.12 || (!capped && mean > target * 1.12)) {
      const severe = mean > 29 && (urgent || !gpu || gpu > 25)
      const steps = mean > 55 ? 3 : severe ? 2 : 1
      next = Math.min(last, index + steps)
      healthy = 0
      // If a higher setting just failed, wait longer before retrying it.
      cooldown = sinceUpgrade < 3000 ? 15000 : 0
    } else if ((mean < target * 1.04 || (capped && gpu > 0)) && projected < target * 0.95 && missed < 0.04) {
      healthy += elapsed
      const delay = plenty ? 1600 : 4000
      if (index > 0 && !cooldown && healthy >= delay) {
        next--
        sinceUpgrade = 0
        healthy = 0
      }
    } else {
      healthy = 0
    }
    clearWindow()
    if (index !== next) settle = 5
    return next
  }
  return { reset, sample }
}

// Only one query can be in flight. Never wait for it or read back pixels.
// If the browser doesn't expose GPU timers, use the frame intervals alone.
function gpuTimer(gl) {
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  let query = null,
    count = 0,
    average = 0
  function reset() {
    if (query) gl.deleteQuery(query)
    query = null
    count = average = 0
  }
  function render(draw) {
    if (!timer || ++count % 6 !== 0) return draw()
    if (query) {
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return draw()
      const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) average = 0
      else average = average ? average * 0.7 + ms * 0.3 : ms
      gl.deleteQuery(query)
    }
    query = gl.createQuery()
    if (!query) return draw()
    gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    draw()
    gl.endQuery(timer.TIME_ELAPSED_EXT)
  }
  return {
    reset,
    render,
    get ms() {
      return average
    },
  }
}

export function adaptiveGraphics(renderer, configure) {
  const budget = frameBudget()
  const gl = renderer.getContext()
  const maxSize = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), renderer.capabilities.maxTextureSize)
  const timer = gpuTimer(gl)
  let width,
    height,
    levels,
    pixelStep,
    index = 0

  function apply(next) {
    index = next
    const { ratio, detail } = levels[index]
    pixelStep = index > 0 ? (levels[index - 1].ratio / ratio) ** 2 : 1
    // One drawing-buffer change. CSS, control coordinates and the camera's
    // field of view remain independent of the render resolution.
    const canvas = renderer.domElement
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setDrawingBufferSize(width, height, ratio)
    }
    configure(detail, ratio / levels[0].ratio)
    timer.reset()
  }
  function reset() {
    timer.reset()
    budget.reset()
  }
  function resize() {
    width = Math.max(1, innerWidth)
    height = Math.max(1, innerHeight)
    const canvas = renderer.domElement
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    const budgetPixels = levels ? canvas.width * canvas.height : 1280 * 720
    const coarse = matchMedia('(pointer: coarse)').matches
    const startSmall = levels ? index > 0 : coarse
    levels = renderLevels(width, height, devicePixelRatio, maxSize, coarse)
    let next = startSmall ? 1 : 0
    if (startSmall) {
      while (next < levels.length - 1 && levels[next].ratio ** 2 * width * height > budgetPixels * 1.12)
        next++
    }
    budget.reset()
    apply(next)
  }
  function frame(ms, draw) {
    const next = budget.sample(ms, timer.ms, index, levels.length - 1, pixelStep)
    if (next !== index) apply(next)
    timer.render(draw)
  }
  document.addEventListener('visibilitychange', reset)
  return {
    resize,
    frame,
    get gpuMs() {
      return timer.ms
    },
  }
}
