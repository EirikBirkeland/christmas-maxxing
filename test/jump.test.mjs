import test from 'node:test'
import assert from 'node:assert/strict'
import { trampoline, trampolineSurface, verticalJump } from '../src/jump.js'

const { x, y, z, mat, rim } = trampoline

test('Space hops 1 m and the mat bounces 50 m at every supported refresh rate', () => {
  for (const fps of [30, 60, 90, 120, 165, 240]) {
    for (const metres of [1, 50]) {
      const jump = verticalJump()
      let pitch = -0.109
      if (metres === 1) jump.hop()
      else assert.ok(jump.stepOn(x, z, pitch))
      let peak = 0
      for (let $_ = 0; $_ < 7 * fps && jump.active; $_++) {
        pitch = jump.advance(1 / fps, pitch)
        peak = Math.max(peak, jump.height)
        if (metres === 1) assert.equal(pitch, -0.109)
        if ($_ === 4) jump.hop()
      }
      assert.ok(peak <= metres && peak > metres - 0.002)
      assert.equal(jump.active, false)
      assert.equal(jump.height, 0)
      assert.equal(pitch, -0.109)
    }
  }
})

test('the padded rim is walkable and only contact with the mat starts a bounce', () => {
  const jump = verticalJump()
  const snow = -0.12
  assert.equal(trampolineSurface(x, z + rim + 0.01, snow), snow)
  const edge = trampolineSurface(x, z + (rim + mat) / 2, snow)
  assert.ok(edge > snow && edge < y)
  assert.equal(trampolineSurface(x, z, snow), y)
  assert.equal(jump.stepOn(x, z + mat + 0.01, 0), false)
  assert.equal(jump.stepOn(x, z + mat - 0.01, 0), true)
  jump.advance(7, 0)
  assert.equal(jump.stepOn(x, z, 0), false)
  assert.equal(jump.active, false)
  assert.equal(jump.stepOn(x + rim, z, 0), false)
  assert.equal(jump.stepOn(x, z, 0), true)
})

test('a hop over the mat triggers the springs only on landing, including a repeat hop', () => {
  const jump = verticalJump()
  for (let $_ = 0; $_ < 2; $_++) {
    jump.hop()
    jump.advance(0.35, 0)
    assert.equal(jump.stepOn(x, z, 0), false)
    assert.equal(jump.bouncing, false)
    jump.advance(0.6, 0)
    assert.equal(jump.stepOn(x, z, 0), true)
    assert.equal(jump.bouncing, true)
    jump.advance(7, 0)
  }
})

test('a low ceiling limits launch and crossing under a beam caps a hop in progress', () => {
  const jump = verticalJump()
  jump.hop(0)
  assert.equal(jump.active, false)
  jump.hop(0.5)
  jump.advance(Math.sqrt(1 / 9.81), 0)
  assert.equal(jump.height, 0.5)
  jump.advance(0.01, 0, 0.3)
  assert.equal(jump.height, 0.3)
})

test('mouse look overrides the tilt and changing views cancels flight', () => {
  const jump = verticalJump()
  jump.stepOn(x, z, 0)
  assert.ok(jump.advance(3, 0) > 1)
  jump.look()
  assert.equal(jump.advance(1, 0.4), 0.4)
  assert.equal(jump.rising, false)
  jump.cancel()
  assert.equal(jump.advance(0.1, 0.7), 0.7)
  assert.equal(jump.height, 0)
  assert.equal(jump.stepOn(x, z, 0), true)
})

test('wings preserve the trampoline apex, slow the descent and fold on landing', () => {
  for (const fps of [30, 60, 90, 120, 165, 240]) {
    const jump = verticalJump()
    jump.stepOn(x, z, 0.11)
    jump.advance(0.5, 0.11)
    jump.deploy()
    let peak = 0
    let frames = 0
    let pitch = 0.11
    while (jump.active && frames < 25 * fps) {
      const before = jump.height
      const rising = jump.rising
      jump.deploy()
      pitch = jump.advance(1 / fps, pitch)
      if (!rising) {
        assert.ok(jump.height <= before)
        assert.ok((before - jump.height) * fps <= 2.701)
      }
      peak = Math.max(peak, jump.height)
      frames++
    }
    assert.ok(peak <= 50 && peak > 49.998)
    assert.ok(frames / fps > 21 && frames / fps < 23)
    assert.equal(pitch, 0.11)
    assert.equal(jump.height, 0)
    assert.equal(jump.gliding, false)
    assert.equal(jump.stepOn(x, z, 0.11), false)
  }
})

test('opening wings during free fall cannot regain altitude, even above sloping ground', () => {
  const jump = verticalJump()
  jump.stepOn(x, z, 0)
  jump.advance(5.2, 0)
  const before = jump.height
  jump.deploy()
  jump.advance(0.5, 0, Infinity, -0.4)
  assert.ok(Math.abs(jump.height - 0.4 - (before - 1.35)) < 1e-8)
  jump.deploy()
  jump.advance(0.5, 0, Infinity, 0.4)
  assert.ok(Math.abs(jump.height - (before - 2.7)) < 1e-8)
  jump.cancel()
  assert.equal(jump.active, false)
  assert.equal(jump.gliding, false)
})

test('Space can also slow a short hop, with no lift from the ground or repeated presses', () => {
  const jump = verticalJump()
  jump.deploy()
  assert.equal(jump.gliding, false)
  jump.hop()
  jump.advance(0.55, 0)
  const start = jump.height
  jump.deploy()
  jump.advance(0.45, 0)
  assert.ok(jump.height > 0 && jump.height < start)
  jump.deploy()
  jump.advance(1, 0)
  assert.equal(jump.height, 0)
  assert.equal(jump.gliding, false)
  jump.hop()
  assert.equal(jump.gliding, false)
})
