import test from 'node:test'
import assert from 'node:assert/strict'
import { ambush, clearPounce } from '../src/ambush.js'

test('the cat changes gradually and gives a full warning even if approached later', () => {
  for (const fps of [30, 60, 120, 240]) {
    const state = ambush()
    state.advance(4, false)
    assert.equal(state.change, 0.5)
    state.advance(70, false)
    assert.equal(state.change, 1)
    assert.equal(state.attack, 0)
    for (let $_ = 0; $_ < 1.75 * fps; $_++) state.advance(1 / fps, true)
    assert.equal(state.attack, 0)
    state.advance(0.07, true)
    assert.ok(state.attack > 0)
  }
})

test('backing out before the spring breaks the stare, but the pounce commits', () => {
  const state = ambush()
  state.advance(9.5, true)
  assert.equal(state.stare, 1.5)
  state.advance(0.1, false)
  assert.equal(state.stare, 0)
  state.advance(0.7, true)
  assert.equal(state.attack, 0)
  state.advance(1.15, true)
  state.advance(0.5, false)
  assert.ok(state.attack >= 0.5)
  state.reset()
  assert.deepEqual([state.change, state.stare, state.attack], [0, 0, 0])
})

test('the pounce reaches the Cat view but stops at furniture and at the edge of the hearth', () => {
  const bed = { x: 3.012, z: 1.32 }
  const table = { x: 2.48, z: -0.63, w: 0.72, d: 0.33 }
  const tree = { x: 1.36, z: 2.136, w: 0.59, d: 0.59 }
  const obstacles = [table, tree]
  assert.ok(clearPounce(bed, { x: 2.434, z: 1.28 }, obstacles))
  assert.equal(clearPounce(bed, { x: 2.5, z: -0.64 }, obstacles), false)
  assert.equal(clearPounce(bed, { x: 1.07, z: 2.17 }, obstacles), false)
  assert.equal(clearPounce(bed, { x: 0.5, z: 1.32 }, obstacles), false)
})
