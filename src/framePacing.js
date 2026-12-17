const fixedRates = [60, 90, 120]

// A fixed limit sets the cadence. Auto spends spare GPU time on extra
// frames while the resolution controller keeps its normal 60 FPS budget.
export function framePacing() {
  let mode = 'auto'
  let limit = 120
  let deadline = -Infinity
  let windowStart = 0
  let callbacks = 0
  let gpuTotal = 0
  let gpuSamples = 0
  let browserHz = 0

  function reset() {
    deadline = -Infinity
    limit = mode === 'auto' ? 120 : mode
    callbacks = gpuTotal = gpuSamples = browserHz = 0
  }
  function select(value) {
    mode = fixedRates.includes(value) ? value : 'auto'
    reset()
  }
  function adjust(now, gpuMs) {
    if (!callbacks) windowStart = now
    callbacks++
    if (gpuMs > 0) {
      gpuTotal += gpuMs
      gpuSamples++
    }
    const elapsed = now - windowStart
    if (elapsed < 600) return

    // Count every browser callback, including those the limiter skips.
    browserHz = Math.round((1000 * (callbacks - 1)) / elapsed)
    const average = gpuSamples ? gpuTotal / gpuSamples : 0
    callbacks = gpuTotal = gpuSamples = 0
    if (mode !== 'auto') return

    // Boost above 120 with headroom. Hysteresis keeps minor fluctuations
    // from continually switching caps. Use callback timing without GPU queries.
    function canBoost(rate) {
      const raising = rate > limit
      if (average > 0) return average * rate <= (raising ? 840 : 950)
      return browserHz >= rate * (raising ? 0.96 : 0.87)
    }
    const next = canBoost(240) ? 240 : canBoost(165) ? 165 : 120
    if (next !== limit) {
      limit = next
      deadline = -Infinity
    }
  }
  function due(now, gpuMs) {
    adjust(now, gpuMs)
    // Keep fractional time across refreshes (e.g. 90 FPS on 144 Hz).
    // Tolerate rounded timestamps and discard missed slots after a stall.
    if (now + 0.5 < deadline) return false
    const period = 1000 / limit
    const late = now - deadline
    if (late >= period - 0.5 || (late > 0 && late < 0.2)) deadline = now
    deadline += period
    return true
  }
  return {
    select,
    reset,
    due,
    get limit() {
      return limit
    },
    get browserHz() {
      return browserHz
    },
    get mode() {
      return mode
    },
  }
}
