import test from 'node:test'
import assert from 'node:assert/strict'
import { cameraGlide } from '../src/glide.js'
import { frameBudget, renderLevels } from '../src/quality.js'

const levels = renderLevels(3840, 2160, 1, 16384)
function session(index = 0) {
  const budget = frameBudget()
  return (frames, ms, gpu = 0) => {
    for (let $_ = 0; $_ < frames; $_++) {
      const cost = index ? (levels[index - 1].ratio / levels[index].ratio) ** 2 : 1
      index = budget.sample(ms, gpu, index, levels.length - 1, cost)
    }
    return index
  }
}

test('4K has a 1440p intermediate level and 1080p can use all three modes', () => {
  assert.deepEqual(levels[0], { ratio: 1, detail: 0 })
  assert.deepEqual(levels[2], { ratio: 2 / 3, detail: 1 })
  const hd = renderLevels(1920, 1080, 1, 16384)
  assert.deepEqual(
    hd.slice(0, 3).map((level) => level.detail),
    [0, 1, 2],
  )
})

test('portrait, high DPI and tiny windows stay within the device limits', () => {
  for (const [width, height, dpr] of [
    [390, 844, 3],
    [3440, 1440, 2],
    [375, 220, 1],
  ]) {
    const scales = renderLevels(width, height, dpr, 4096)
    let last = dpr
    for (const { ratio } of scales) {
      assert.ok(ratio > 0 && ratio <= last)
      assert.ok(ratio * Math.max(width, height) <= 4096)
      last = ratio
    }
    assert.equal(scales.at(-1).detail, 2)
  }
})

test('a single hitch and a display capped at 30 with a fast GPU keep full quality', () => {
  const run = session()
  run(12, 1000 / 60, 5)
  run(1, 700, 5)
  assert.equal(run(120, 1000 / 60, 5), 0)
  assert.equal(run(150, 1000 / 30, 5), 0)
})

test('sustained overload drops quickly, then restores 4K in stages', () => {
  const run = session()
  run(5, 1000 / 60, 4)
  assert.equal(run(5, 43, 41), 2)
  assert.equal(run(320, 1000 / 60, 12), 2)
  assert.equal(run(120, 1000 / 60, 3), 1)
  assert.equal(run(120, 1000 / 60, 3), 0)
})

test('frame intervals alone work without WebGL timers and never exceed the level bounds', () => {
  const run = session()
  assert.equal(run(120, 1000 / 30), 2)
  assert.equal(run(100, 90), levels.length - 1)
  assert.equal(run(2600, 1000 / 60), 0)
})

function pan(fps, seconds) {
  const glide = cameraGlide()
  glide.mouse(100, 50, 0)
  let angles = [0, 0]
  for (let $_ = 0; $_ < fps * seconds; $_++) angles = glide.advance(1 / fps, ...angles)
  return angles
}
test('camera glide follows the same curve and lands at the same angle at different refresh rates', () => {
  const [yaw, pitch] = pan(60, 0.1)
  assert.ok(yaw > -0.15 && yaw < -0.075)
  for (const fps of [30, 60, 120]) {
    const [x, y] = pan(fps, 0.1)
    assert.ok(Math.abs(yaw - x) < 1e-9 && Math.abs(pitch - y) < 1e-9)
    const [endX, endY] = pan(fps, 1)
    assert.ok(Math.abs(endX + 0.15) < 1e-9 && Math.abs(endY - 0.075) < 1e-9)
  }
})
test('pitch clamps and switching views cancels any remaining movement', () => {
  const glide = cameraGlide()
  glide.mouse(100, 5000, 1.45)
  const [, pitch] = glide.advance(0.08, 0, 1.45)
  assert.ok(pitch <= 1.48 && pitch > 1.45)
  glide.cancel()
  assert.deepEqual(glide.advance(0.016, 0.437, -0.109), [0.437, -0.109])
})

test('phones can use lighter geometry at 720p and still recover native detail', () => {
  const phone = renderLevels(390, 844, 3, 4096, true)
  assert.equal(phone[0].detail, 0)
  const start = phone.find(({ ratio }) => ratio ** 2 * 390 * 844 <= 1280 * 720 * 1.12)
  assert.equal(start.detail, 2)
  const small = renderLevels(360, 740, 1, 4096, true)
  assert.deepEqual(small, [
    { ratio: 1, detail: 0 },
    { ratio: 1, detail: 2 },
  ])
})

test('a failed upgrade stays backed off even if the lower setting looks cheap', () => {
  const run = session(1)
  assert.equal(run(120, 1000 / 60, 3), 0)
  assert.equal(run(12, 40, 35), 1)
  assert.equal(run(500, 1000 / 60, 3), 1)
  assert.equal(run(600, 1000 / 60, 3), 0)
})
