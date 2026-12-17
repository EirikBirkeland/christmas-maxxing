import test from 'node:test'
import assert from 'node:assert/strict'
import { idleClock, tourFrame } from '../src/idle.js'

test('the tour starts 30 seconds after the most recent input and stops on activity', () => {
  const clock = idleClock(150)
  assert.ok(clock.seconds(30149, false) < 0)
  assert.equal(clock.seconds(30150, false), 0)
  assert.equal(clock.seconds(47150, false), 17)
  clock.activity(47151)
  assert.ok(clock.seconds(47151, false) < 0)
  assert.equal(clock.seconds(77151, false), 0)
})

test('holding a walking control keeps the camera with the player', () => {
  const clock = idleClock(0)
  for (let time = 0; time <= 60000; time += 1000) assert.ok(clock.seconds(time, true) < 0)
  assert.ok(clock.seconds(89999, false) < 0)
  assert.equal(clock.seconds(90000, false), 0)
})

test('the camera pans, fades between rooms and loops through the available locations', () => {
  assert.equal(tourFrame(0, 2).index, -1)
  assert.ok(tourFrame(2, 2).pan < tourFrame(7, 2).pan)
  assert.equal(tourFrame(5, 2).shade, 0)
  assert.equal(tourFrame(9.65, 2).shade, 1)
  assert.equal(tourFrame(14, 2).index, 1)
  assert.equal(tourFrame(23, 2).index, 0)
})
