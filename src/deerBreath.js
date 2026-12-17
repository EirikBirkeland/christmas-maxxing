import * as T from 'three'
import { camera, canvasMap, noise, scene, V } from './world.js'
const { smoothstep } = T.MathUtils

// Translucent wisps, softer towards the edges. The vapor stays where the
// muzzle exhaled it as the deer takes the next step or turns its head.
const mist = canvasMap(128, (ctx, n) => {
  const data = ctx.createImageData(n, n)
  for (let row = 0; row < n; row++) {
    for (let column = 0; column < n; column++) {
      const u = (2 * column) / n - 1
      const v = (2 * row) / n - 1
      const cloud =
        0.54 + 0.49 * noise.noise(1.98 * u, 2.45 * v, 8) + 0.23 * noise.noise(5.45 * u, 5.01 * v, 2)
      const fade = 1 - smoothstep(Math.hypot(u, v), 0.12, 0.99)
      data.data.set([255, 255, 255, 255 * fade * cloud], 4 * (row * n + column))
    }
  }
  ctx.putImageData(data, 0, 0)
})

export function exhale(head, scale) {
  const puffs = Array.from({ length: 8 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: mist, color: 0xd5e6f3, depthWrite: false }))
    sprite.visible = false
    scene.add(sprite)
    return { sprite, origin: V(), velocity: V(), lastCycle: -1 }
  })
  const near = V()
  return (t, phase, curse, graze) => {
    const exhalation = (t * 2.31 + phase - Math.PI / 2) / (Math.PI * 2)
    const active =
      curse < 0.8 && graze < 0.9 && head.getWorldPosition(near).distanceToSquared(camera.position) < 144
    for (const [i, puff] of puffs.entries()) {
      const delayed = exhalation - i * 0.026
      const cycle = Math.floor(delayed)
      const age = (delayed - cycle) * 2.72
      const { sprite, origin, velocity } = puff
      sprite.visible = active && age < 1.13
      if (!sprite.visible) continue
      if (puff.lastCycle !== cycle) {
        const side = i % 2 ? 1 : -1
        origin.set(0.401, -0.142, 0.028 * side).applyMatrix4(head.matrixWorld)
        velocity.set(0.82, -0.56, 0.25 * side).transformDirection(head.matrixWorld)
        puff.lastCycle = cycle
      }
      sprite.position.copy(origin).addScaledVector(velocity, 0.145 * (1 - Math.exp(-4 * age)) * scale)
      sprite.position.y += 0.145 * age * age
      sprite.position.x += 0.068 * age
      sprite.scale.setScalar((0.041 + 0.33 * age) * scale)
      sprite.material.opacity =
        0.081 * smoothstep(age, 0, 0.093) * (1 - smoothstep(age, 0.24, 1.13)) * (1 - curse)
      sprite.material.rotation = i * 1.13 + age * 0.74
    }
  }
}
