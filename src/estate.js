import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mischief } from './spell.js'

const { PI, cos, sin } = Math
const sides = [-1, 1]
const scarlet = 0xad2931,
  claret = 0x651820,
  rubber = 0x131520,
  trim = 0x282936
const alloy = 0xc6ccd0,
  glass = 0x21314a,
  coal = 0x08090f
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 0.38 })
const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
const lenses = new T.MeshBasicMaterial({ vertexColors: true })
const glazing = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.108,
  metalness: 0.56,
  transparent: true,
  opacity: 0.78,
  depthWrite: false,
})
const block = new T.BoxGeometry()
const disc = new T.CylinderGeometry(1, 1, 1, 32)
const stamp = new T.Object3D()

// Bake the trim onto the body. Only the four tyres move independently.
function workshop() {
  const batches = new Map()
  function add(shape, material, color, center, dimensions, rotation) {
    const geometry = shape.index ? shape.toNonIndexed() : shape.clone()
    stamp.position.fromArray(center)
    stamp.scale.fromArray(dimensions)
    stamp.rotation.set(...rotation)
    stamp.updateMatrix()
    geometry.applyMatrix4(stamp.matrix)
    const tint = new T.Color(color)
    const rgb = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i)
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
    if (!batches.has(material)) batches.set(material, [])
    batches.get(material).push(geometry)
  }
  function box(x, y, z, w, h, d, color, material = paint, rx = 0, ry = 0, rz = 0) {
    add(block, material, color, [x, y, z], [w, h, d], [rx, ry, rz])
  }
  function curve(x, y, z, w, h, d, r, color, material = paint) {
    add(new RoundedBoxGeometry(w, h, d, 1, r), material, color, [x, y, z], [1, 1, 1], [0, 0, 0])
  }
  function panel(coords, halfWidth, bevel, color, material = paint) {
    const outline = new T.Shape(coords.map(([z, y]) => new T.Vector2(-z, y)))
    const shape = new T.ExtrudeGeometry(outline, {
      depth: halfWidth * 2,
      bevelSegments: 3,
      bevelSize: bevel,
      bevelThickness: bevel,
    })
    add(shape, material, color, [-halfWidth, 0, 0], [1, 1, 1], [0, PI / 2, 0])
  }
  function finish(group) {
    for (const [material, parts] of batches) {
      const mesh = new T.Mesh(mergeGeometries(parts), material)
      mesh.receiveShadow = true
      group.add(mesh)
    }
  }
  return { box, curve, panel, add, finish }
}

function carriage(shop) {
  const { box, curve, panel } = shop
  const profile = [[-2.203, 0.281]]
  for (const axle of [-1.364, 1.356]) {
    profile.push([axle - 0.407, 0.248])
    for (let i = 0; i <= 18; i++) {
      const arc = (PI * i) / 18
      profile.push([axle - 0.407 * cos(arc), 0.346 + 0.407 * sin(arc)])
    }
    profile.push([axle + 0.407, 0.248])
  }
  profile.push([2.206, 0.27], [2.242, 0.786], [1.082, 0.899], [-2.202, 0.91])
  panel(profile, 0.823, 0.038, scarlet)
  box(0, 0.301, 0, 1.27, 0.357, 4.368, rubber, matte)
  curve(0, 0.906, -0.54, 1.739, 0.076, 3.456, 0.032, scarlet)
  panel(
    [
      [-2.173, 0.955],
      [1.087, 0.955],
      [0.502, 1.414],
      [-2.062, 1.414],
    ],
    0.776,
    0.033,
    glass,
    glazing,
  )
  // The driver and seat backs break the light behind the tinted panes.
  for (const side of sides) {
    curve(side * 0.38, 1.056, -0.041, 0.516, 0.334, 0.152, 0.049, trim, matte)
    curve(side * 0.38, 1.236, -0.069, 0.274, 0.184, 0.11, 0.044, rubber, matte)
  }
  curve(0.38, 1.084, 0.122, 0.451, 0.318, 0.211, 0.084, coal, matte)
  curve(0.38, 1.272, 0.147, 0.178, 0.214, 0.204, 0.087, 0x3e302e, matte)
  curve(0.38, 1.341, 0.14, 0.197, 0.101, 0.209, 0.045, claret, matte)
  box(0, 0.965, 0.824, 1.526, 0.091, 0.273, rubber, matte)
  curve(0, 1.013, -1.088, 1.348, 0.198, 0.118, 0.047, rubber, matte)
  curve(0, 1.451, -0.772, 1.638, 0.081, 2.727, 0.04, scarlet)
  curve(0, 1.489, -0.774, 1.59, 0.049, 2.697, 0.024, claret)
  for (const side of sides) {
    // Side mouldings and the four uprights framing the rear quarter glass.
    box(side * 0.865, 0.42, 0, 0.022, 0.13, 1.904, rubber, matte)
    for (const [z, length] of [
      [-0.003, 1.886],
      [1.974, 0.407],
      [-1.987, 0.389],
    ]) {
      box(side * 0.872, 0.501, z, 0.041, 0.081, length, trim)
      box(side * 0.894, 0.527, z, 0.004, 0.009, length, alloy)
    }
    for (const [z, width, angle] of [
      [0.797, 0.079, -0.886],
      [-0.177, 0.09, 0],
      [-1.116, 0.085, 0],
      [-2.119, 0.134, 0.206],
    ]) {
      box(side * 0.802, 1.18, z, 0.058, 0.521 / cos(angle), width, scarlet, paint, angle)
    }
    box(side * 0.815, 1.425, -0.793, 0.023, 0.033, 2.733, alloy)
    box(side * 0.848, 0.931, -0.54, 0.033, 0.047, 3.461, trim)
    box(side * 0.866, 0.938, -0.54, 0.008, 0.014, 3.45, alloy)
    for (const z of [-0.994, -0.057]) {
      box(side * 0.871, 0.821, z, 0.029, 0.061, 0.153, rubber)
      box(side * 0.888, 0.835, z, 0.011, 0.023, 0.139, alloy)
    }
    for (const z of [-0.172, -1.127, 0.941]) {
      const bottom = z < -1 ? 0.689 : 0.251
      box(side * 0.864, (bottom + 0.91) / 2, z, 0.009, 0.91 - bottom, 0.009, claret, matte)
    }
    curve(side * 0.887, 1.017, 0.958, 0.186, 0.07, 0.097, 0.031, trim)
    curve(side * 0.987, 1.074, 0.954, 0.169, 0.132, 0.097, 0.039, rubber)
    box(side * 0.987, 1.077, 0.903, 0.127, 0.089, 0.007, alloy)
    box(side * 0.799, 0.282, -1.731, 0.202, 0.304, 0.025, rubber, matte, 0.109)
    box(side * 0.698, 0.855, 1.704, 0.014, 0.013, 1.057, claret, paint, 0.096)
    box(side * 0.858, 0.735, 1.851, 0.009, 0.055, 0.107, 0xd78528, lenses)
    // Wipers rest diagonally against the hood line.
    box(side * 0.361, 1.008, 1.078, 0.517, 0.013, 0.02, rubber, matte, 0, 0.052, 0.043)
  }
  for (const side of sides) {
    curve(0, 0.447, 2.223 * side, 1.826, 0.195, 0.252, 0.051, trim, matte)
    box(0, 0.488, 2.353 * side, 1.746, 0.017, 0.016, alloy)
    box(0, 0.434, 2.362 * side, 0.438, 0.095, 0.009, 0xd3d7d4)
    for (let i = 0; i < 7; i++) box(0.057 * (i - 3), 0.434, 2.369 * side, 0.019, 0.061, 0.007, rubber)
  }
  box(0, 0.687, 2.278, 0.773, 0.302, 0.044, alloy)
  box(0, 0.686, 2.306, 0.741, 0.264, 0.019, coal)
  for (let i = -10; i <= 10; i++) box(0.034 * i, 0.686, 2.321, 0.007, 0.25, 0.012, 0x7b7b83)
  box(0, 0.686, 2.335, 0.103, 0.104, 0.019, alloy, paint, 0, 0, PI / 4)
  box(0, 0.686, 2.345, 0.08, 0.08, 0.019, glass, paint, 0, 0, PI / 4)
  for (const side of sides) {
    const x = 0.58 * side
    curve(x, 0.686, 2.271, 0.378, 0.263, 0.073, 0.024, alloy)
    box(x, 0.683, 2.311, 0.346, 0.225, 0.01, new T.Color(3.9, 2.96, 1.79), lenses)
    box(x, 0.683, 2.32, 0.174, 0.137, 0.01, new T.Color(12, 8.6, 5), lenses)
    for (let i = -7; i <= 7; i++)
      box(x + 0.022 * i, 0.682, 2.326, 0.003, 0.224, 0.006, new T.Color(2.14, 1.49, 0.67), lenses)
    box(x, 0.586, 2.336, 0.258, 0.008, 0.008, trim, matte)
    box(side * 0.814, 0.673, 2.251, 0.085, 0.218, 0.073, 0xff982b, lenses)
    box(side * 0.74, 0.716, -2.251, 0.212, 0.364, 0.037, rubber)
    for (let i = 0; i < 4; i++) {
      const color = [new T.Color(3.67, 0.021, 0.006), 0xdb2221, 0xcccccc, 0xd08925][i]
      box(side * 0.74, 0.592 + i * 0.082, -2.279, 0.195, 0.072, 0.036, color, i ? paint : lenses)
    }
  }
  box(0, 0.751, -2.246, 0.227, 0.079, 0.038, rubber)
  box(0.091, 1.043, -2.201, 0.866, 0.023, 0.019, rubber, matte, 0, 0, 0.106)
}

function roofRack({ box, curve }) {
  for (const side of sides) {
    for (const z of [-1.523, 0.034]) {
      curve(0.682 * side, 1.577, z, 0.104, 0.164, 0.131, 0.021, rubber, matte)
      box(0.57 * side, 1.624, z, 0.114, 0.107, 0.091, trim)
    }
    box(0, 1.623, -0.745 + side * 0.779, 1.653, 0.052, 0.076, alloy)
  }
  // Wood skis secured with leather straps and the turned tips trailing.
  for (const center of [-0.231, 0.231]) {
    for (const side of sides) {
      const x = center + 0.057 * side
      box(x, 1.67, -0.756, 0.09, 0.034, 2.074, 0xc5853c)
      box(x, 1.691, -0.756, 0.035, 0.006, 2.074, claret)
      for (let i = 0; i < 6; i++) {
        const angle = 0.165 * (i + 0.5)
        box(
          x,
          1.67 + 0.31 * (1 - cos(angle)),
          -1.793 - 0.31 * sin(angle),
          0.09,
          0.034,
          0.056,
          0xc5853c,
          paint,
          angle,
        )
      }
      box(x, 1.721, -0.665, 0.098, 0.081, 0.172, trim)
      box(x, 1.715, -0.415, 0.078, 0.062, 0.062, alloy)
    }
    for (const z of [-1.523, 0.034]) box(center, 1.665, z, 0.219, 0.102, 0.053, 0x7a301a)
  }
}

function wheel() {
  const shop = workshop()
  const { box, add } = shop
  function hub(x, radius, width, color, material = paint) {
    add(disc, material, color, [x, 0, 0], [radius, width, radius], [0, 0, -PI / 2])
  }
  hub(0, 0.316, 0.193, rubber, matte)
  hub(0.082, 0.29, 0.061, trim, matte)
  hub(0.103, 0.229, 0.023, alloy)
  hub(0.117, 0.195, 0.016, rubber)
  hub(0.142, 0.076, 0.028, alloy)
  hub(0.161, 0.039, 0.014, trim)
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18
    box(0, 0.317 * cos(a), 0.317 * sin(a), 0.189, 0.015, 0.041, trim, matte, a)
    if (i % 3 === 0) box(0.13, 0.134 * cos(a), 0.134 * sin(a), 0.032, 0.142, 0.028, alloy, paint, a)
  }
  const group = new T.Group()
  shop.finish(group)
  return group
}

export function estate() {
  const body = new T.Group()
  const shop = workshop()
  carriage(shop)
  roofRack(shop)
  shop.finish(body)
  const tyre = wheel()
  const wheels = []
  for (const side of sides)
    for (const axle of [-1.364, 1.356]) {
      const hub = tyre.clone()
      hub.position.set(0.735 * side, 0.322, axle)
      hub.rotation.order = 'YXZ'
      body.add(hub)
      wheels.push({ hub, side, front: axle > 0 })
    }
  return {
    body,
    roll(distance, steering, glow) {
      for (const { hub, side, front } of wheels) {
        hub.rotation.x = (side * distance) / 0.323
        hub.rotation.y = (side < 0 ? PI : 0) + (front ? steering : 0)
      }
      lenses.color.setRGB(1 - 0.24 * mischief.value, 1, 0.99 + 0.19 * mischief.value).multiplyScalar(glow)
      glazing.opacity = 0.78 * glow
    },
  }
}
