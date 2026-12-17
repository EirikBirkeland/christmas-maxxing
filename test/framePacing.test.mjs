import test from 'node:test'
import assert from 'node:assert/strict'
import { framePacing } from '../src/framePacing.js'

function display(hz, mode = 'auto') {
  const pacing = framePacing()
  pacing.select(mode)
  let tick = 0
  function run(seconds, gpuMs = 2) {
    let frames = 0
    for (let $_ = 0; $_ < hz * seconds; $_++) {
      const now = Math.round((tick++ * 10000) / hz) / 10
      if (pacing.due(now, gpuMs)) frames++
    }
    return frames / seconds
  }
  return { pacing, run }
}

test('default Auto follows a 165 Hz display, with and without GPU timing', () => {
  assert.equal(framePacing().mode, 'auto')
  for (const gpuMs of [0, 3, 4.8]) {
    const { pacing, run } = display(165)
    run(2, gpuMs)
    assert.equal(run(5, gpuMs), 165)
    assert.equal(pacing.browserHz, 165)
  }
})

test('fixed limits retain fractional frame time and respect slower displays', () => {
  for (const hz of [60, 90, 120, 144, 165, 240, 360]) {
    for (const limit of [60, 90, 120]) {
      const { pacing, run } = display(hz, limit)
      assert.equal(run(10), Math.min(hz, limit))
      assert.equal(pacing.browserHz, hz)
    }
  }
})

test('Auto uses GPU headroom for 240 FPS and backs off under load', () => {
  const { pacing, run } = display(240)
  run(2, 3)
  assert.equal(run(2, 3), 240)
  run(2, 5)
  assert.equal(pacing.limit, 165)
  run(2, 8)
  assert.equal(run(2, 8), 120)
  run(2, 2)
  assert.equal(run(2, 2), 240)
  const fast = display(360)
  fast.run(2)
  assert.equal(fast.run(3), 240)
})

test('a stall, tab switch or changed limit never creates a burst of catch-up frames', () => {
  const pacing = framePacing()
  pacing.select(60)
  assert.ok(pacing.due(0, 2))
  assert.ok(pacing.due(1829, 2))
  assert.equal(pacing.due(1835, 2), false)
  pacing.select(90)
  assert.ok(pacing.due(1840, 2))
  assert.equal(pacing.due(1846, 2), false)
  pacing.reset()
  assert.equal(pacing.mode, 90)
  assert.ok(pacing.due(1850, 2))
})

test('fractional 239.76 Hz refresh stays evenly spaced at a 60 FPS lock', () => {
  const pacing = framePacing()
  pacing.select(60)
  for (let tick = 0; tick < 2400; tick++) {
    const now = Math.round((tick * 10000) / 239.76) / 10
    assert.equal(pacing.due(now, 2), tick % 4 === 0)
  }
})
