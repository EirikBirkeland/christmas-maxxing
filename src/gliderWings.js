import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { quill, vanes } from './finchWings.js'

// Long flight feathers fan out behind two shorter, overlapping rows.
function wing() {
  const feathers = []
  for (let row = 0; row < 3; row++) {
    const count = 9 - row
    for (let index = 0; index < count; index++) {
      const t = index / (count - 1)
      const depth = row * 2.7 - t * 4
      const length = (1 - row * 0.22) * (1 + 0.031 * Math.sin(index * 4.3 + row))
      const x = (-2 - 36 * Math.sin(t * 1.32)) * length
      const y = (65 - 52 * t) * length
      const path = [
        [4, 0, depth],
        [x * 0.3 + 3, y * 0.41, depth - 1],
        [x * 0.78, y * 0.77, depth - 3],
        [x, y, depth - 7],
      ]
      const tint = [0xfff1d9, 0xffaa44, 0xfff7ec][row]
      const feather = quill(path, [0, 0, 1], 4.4 - row * 0.52, tint, false, 1.15)
      const pigment = feather.attributes.color.array
      const sheen = row === 1 ? 2.5 : 1.5
      for (let $_ = 0; $_ < pigment.length; $_++) pigment[$_] *= sheen
      feathers.push(feather)
    }
  }
  return mergeGeometries(feathers)
}

export function gliderWings(scene, camera) {
  const pair = new T.Group()
  const geometry = wing()
  for (const side of [-1, 1]) {
    const mesh = new T.Mesh(geometry, vanes)
    mesh.scale.x = side
    pair.add(mesh)
  }
  pair.visible = false
  scene.add(pair)
  let spread = 0
  return (time, dt, deployed, height) => {
    spread = deployed ? Math.min(1, spread + dt / 0.36) : 0
    pair.visible = spread > 0
    if (!pair.visible) return

    // Keep the centre clear for aiming the landing, including on narrow phones.
    pair.position.copy(camera.position)
    pair.quaternion.copy(camera.quaternion)
    const distance = 0.88
    const halfHeight = distance * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const halfWidth = halfHeight * camera.aspect
    const open = T.MathUtils.smoothstep(spread, 0, 1) * T.MathUtils.smoothstep(height, 0, 0.18)
    for (const mesh of pair.children) {
      const side = Math.sign(mesh.scale.x)
      const sway = 0.023 * Math.sin(time * 2.8 + side * 0.41)
      mesh.position.set(side * halfWidth, -halfHeight * (1.16 + (1 - open) * 0.69), -distance)
      mesh.scale.set((side * halfWidth) / 100, halfHeight / 60, halfHeight / 105)
      mesh.rotation.z = side * (sway - (1 - open) * 0.96)
    }
  }
}
