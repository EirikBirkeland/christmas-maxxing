import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Spend real GPU time on a small surface that never reaches the screen.
// Allocate it only when the user explicitly enables the load test.
function workload(renderer) {
  const target = new T.WebGLRenderTarget(1280, 720, { depthBuffer: false })
  const steps = { value: 0 }
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: { steps },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform int steps;
      void main(){
        vec4 p=gl_FragCoord.xyxy*.001+vec4(1.1,.2,3.2,4.8);
        for(int i=0;i<steps;i++){
          p=sin(p.wxyz*4.15+p.zwxy);
          p=sin(p.yzwx*5.35+p);
        }
        gl_FragColor=p;
      }`,
    }),
  )
  return (iterations) => {
    renderer.setRenderTarget(target)
    for (let left = iterations; left > 0; left -= 4096) {
      steps.value = Math.min(left, 4096)
      quad.render(renderer)
    }
    renderer.setRenderTarget(null)
  }
}

export function gpuTest(renderer, pacing) {
  const panel = document.querySelector('#gpu-test')
  const slider = panel.querySelector('input')
  const readout = panel.querySelector('output')
  const rate = panel.querySelector('#gpu-rate')
  const timing = panel.querySelector('#gpu-time')
  const mode = panel.querySelector('#gpu-mode')
  const limitLabel = panel.querySelector('#limit-label')
  const limits = Array.from(panel.querySelectorAll('[data-limit]'))
  const preference = 'jul-pa-hytten.frame-limit'
  const canvas = renderer.domElement
  let run,
    scale,
    detail,
    requested = 0,
    iterations = 0
  let elapsed = 0,
    frames = 0

  function showLimit() {
    limitLabel.textContent = pacing.mode === 'auto' ? `FPS-grense · Opptil ${pacing.limit}` : 'FPS-grense'
  }
  function measure() {
    elapsed = frames = 0
    rate.textContent = 'Måler…'
    timing.textContent = ''
    showLimit()
  }
  function selectLimit(value) {
    pacing.select(value === 'auto' ? value : Number(value))
    for (const button of limits) {
      button.setAttribute('aria-pressed', String(button.dataset.limit === String(pacing.mode)))
    }
    measure()
  }
  // File URLs and private windows may have storage disabled.
  let saved = 'auto'
  try {
    saved = localStorage.getItem(preference)
  } catch {}
  selectLimit(saved)
  for (const button of limits) {
    button.onclick = () => {
      selectLimit(button.dataset.limit)
      try {
        localStorage.setItem(preference, String(pacing.mode))
      } catch {}
    }
  }

  function showMode() {
    const name = ['Full kvalitet', 'Balansert', 'Ytelse'][detail]
    mode.textContent = `${canvas.width} × ${canvas.height} · ${name}`
  }
  function configure(nextDetail, nextScale) {
    detail = nextDetail
    scale = nextScale
    iterations = Math.min(iterations, Math.round(requested * scale * scale))
    if (!panel.hidden) showMode()
  }
  function setLoad(value) {
    slider.value = value
    const level = slider.valueAsNumber
    readout.value = level ? `${level} / ${slider.max}` : 'Av'
    requested = level ? 64 * 2 ** (level - 1) : 0
    if (!requested) iterations = 0
  }
  function toggle() {
    setLoad(0)
    panel.hidden = !panel.hidden
    if (panel.hidden) return
    showMode()
    measure()
  }
  slider.oninput = () => setLoad(slider.value)
  panel.querySelector('#gpu-reset').onclick = () => setLoad(0)
  panel.querySelector('#gpu-close').onclick = toggle
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (event.code === 'KeyG' && !event.repeat) toggle()
    if (panel.hidden) return
    if (event.code === 'KeyF' && !event.repeat) {
      const current = limits.findIndex((button) => button.dataset.limit === String(pacing.mode))
      limits[(current + 1) % limits.length].click()
    }
    if (event.key === '+' || event.key === '=') setLoad(slider.valueAsNumber + 1)
    if (event.key === '-') setLoad(slider.valueAsNumber - 1)
  })
  // Treat the workload like extra per-pixel shading. A lower resolution
  // reduces its cost. Ramp up gently so a big slider jump on a slower card
  // can't queue the maximum amount of work in one frame.
  function update(ms, gpu) {
    if (panel.hidden || ms <= 0) return
    const goal = Math.round(requested * scale * scale)
    if (ms < 35) iterations = Math.ceil(iterations * 1.15) + 24
    iterations = Math.min(goal, iterations)
    frames++
    elapsed += ms
    if (elapsed < 400) return
    showLimit()
    const fps = Math.round((1000 * frames) / elapsed)
    rate.textContent = `${fps} FPS`
    if (pacing.browserHz) rate.textContent += ` · Nettleser ${pacing.browserHz} Hz`
    timing.textContent = `Per bilde ${(elapsed / frames).toFixed(1).replace('.', ',')} ms`
    if (gpu > 0) timing.textContent += ` · GPU ${gpu.toFixed(1).replace('.', ',')} ms`
    elapsed = frames = 0
  }
  function draw() {
    if (!iterations) return
    if (!run) run = workload(renderer)
    run(iterations)
  }
  return { configure, update, draw }
}
