import * as T from 'three'
import { canvasMap, V, cos, sin, PI } from './world.js'
import { mesh, lofted } from './animalCoat.js'
import { reindex } from './detail.js'

// Reproducible guard hairs. Grooming the deer mustn't change the forest layout.
let seed = 61327
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// Fine underwool between the 3D hairs, combed along the spine. Adjacent locks
// sway together. Draw the tips wrapping past each edge into the next repeat.
const wool = canvasMap(512, (ctx, size) => {
  ctx.fillStyle = '#d0d0d0'
  ctx.fillRect(0, 0, size, size)
  for (let $_ = 0; $_ < 31000; $_++) {
    const x = random() * size
    const y = random() * size
    const curl = sin((x * PI) / 64 + sin((y * PI) / 64)) + 0.7 * cos((y * PI) / 32 + (x * PI) / 128)
    const dx = 6 + 23 * random()
    const dy = dx * (curl * 0.115 + 0.25 * (random() - 0.5))
    const value = 92 + random() * 210
    ctx.fillStyle = 'rgba(' + value + ',' + value + ',' + value + ',.68)'
    const width = 0.42 + random()
    const stroke = (u, v) => {
      ctx.beginPath()
      ctx.moveTo(u, v)
      ctx.lineTo(u, v + width)
      ctx.lineTo(u + dx, v + dy)
      ctx.fill()
    }
    stroke(x, y)
    if (x + dx > size) stroke(x - size, y)
    if (y + dy < 0) stroke(x, y + size)
    if (y + dy > size - 1) stroke(x, y - size)
  }
})
wool.wrapS = wool.wrapT = T.RepeatWrapping
wool.anisotropy = 4

const coat = new T.MeshStandardMaterial({
  map: wool,
  roughness: 0.92,
  side: T.DoubleSide,
  vertexColors: true,
})
coat.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
      vec3 n = inverseTransformDirection(normal, viewMatrix);
      float moon = max(.0, dot(n, normalize(vec3(-.64, .71, -.56))));
      float rim = 1. - max(.0, dot(normal, normalize(vViewPosition)));
      float sky = smoothstep(-.6, .95, n.y);
      vec3 scatter = vec3(.11,.116,.138) + vec3(.21,.218,.234)*sky + vec3(.28,.32,.44)*moon;
      outgoingLight += diffuseColor.rgb * scatter;
      outgoingLight += (diffuseColor.rgb * .22 + vec3(.024,.029,.043)) * rim * rim * rim;
      #include <opaque_fragment>
    `,
  )
}

// One continuous surface per muscle group. Scatter the roots directly on its
// triangles so every hair follows the underlying contours without gaps.
export function pelt(
  parent,
  sections,
  dye,
  { up = V(0, 1, 0), rows, columns, count, length, comb, tile, sculpt, blendNormal },
) {
  const surface = lofted(sections, up)
  const shape = new T.BufferGeometry()
  const stride = columns + 1
  const skin = stride * (rows + 1)
  const total = skin + count * 3
  const vertices = new T.BufferAttribute(new Float32Array(3 * total), 3)
  const normals = new T.BufferAttribute(new Float32Array(3 * total), 3)
  const colors = new T.BufferAttribute(new Float32Array(3 * total), 3)
  const uv = new T.BufferAttribute(new Float32Array(2 * total), 2)
  const index = []
  for (let row = 0; row <= rows; row++) {
    const u = row / rows
    for (let column = 0; column <= columns; column++) {
      const v = column / columns
      const p = surface(u, v)
      if (sculpt) sculpt(p, u, v)
      const pigment = dye(p, u, v)
      const k = row * stride + column
      vertices.setXYZ(k, p.x, p.y, p.z)
      colors.setXYZ(k, pigment.r, pigment.g, pigment.b)
      uv.setXY(k, u * tile[0], v * tile[1])
      if (row && column) index.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride)
    }
  }
  const a = V(),
    b = V(),
    c = V()
  const point = (id, out) => out.fromBufferAttribute(vertices, id)
  for (let k = 0; k < skin; k++) {
    const column = k % stride
    const left = column === 0 ? k + columns - 1 : k - 1
    const right = column === columns ? k - columns + 1 : k + 1
    const around = point(right, a).sub(point(left, b))
    const axis = point(k + stride < skin ? k + stride : k, b).sub(point(k < stride ? k : k - stride, c))
    const n = axis.cross(around).normalize()
    if (blendNormal) blendNormal(n, point(k, a))
    normals.setXYZ(k, n.x, n.y, n.z)
  }

  const root = V(),
    n = V(),
    dir = V(),
    side = V(),
    tint = V()
  const triangleCount = index.length / 3
  for (let hair = 0; hair < count; hair++) {
    const k = skin + hair * 3
    const corner = 3 * Math.floor(random() * triangleCount)
    const i = index[corner],
      j = index[corner + 1],
      h = index[corner + 2]
    const r = Math.sqrt(random()),
      s = random() * r
    const interpolate = (attr, result) =>
      result
        .fromBufferAttribute(attr, i)
        .multiplyScalar(1 - r)
        .addScaledVector(a.fromBufferAttribute(attr, j), r - s)
        .addScaledVector(b.fromBufferAttribute(attr, h), s)
    interpolate(vertices, root)
    interpolate(normals, n).normalize()
    interpolate(colors, tint)
    comb(dir, root)
    dir.addScaledVector(n, -dir.dot(n)).normalize()
    side.crossVectors(n, dir)
    const span = length(root) * (0.46 + random() * 0.76)
    const width = span * (0.018 + 0.041 * random())
    const shade = 0.56 + 0.95 * random()
    const u = uv.getX(i),
      v = uv.getY(i)
    dir.addScaledVector(side, (random() - 0.5) * 0.36)
    dir.addScaledVector(n, 0.12 + 0.4 * random())
    const tip = c.copy(root).addScaledVector(dir, span)
    vertices.setXYZ(k, root.x - width * side.x, root.y - width * side.y, root.z - width * side.z)
    vertices.setXYZ(k + 1, root.x + width * side.x, root.y + width * side.y, root.z + width * side.z)
    vertices.setXYZ(k + 2, tip.x, tip.y, tip.z)
    for (let part = 0; part < 3; part++) {
      const light = shade * (part === 2 ? 1.33 : 0.81)
      normals.setXYZ(k + part, n.x, n.y, n.z)
      colors.setXYZ(k + part, light * tint.x, light * tint.y, light * tint.z)
      uv.setXY(k + part, u + part * 0.001, v)
    }
    index.push(k, k + 2, k + 1)
  }
  shape.setAttribute('position', vertices)
  shape.setAttribute('normal', normals)
  shape.setAttribute('color', colors)
  shape.setAttribute('uv', uv)
  shape.setIndex(index)
  // Keep the textured undercoat at every setting. Only thin the outer hairs.
  reindex(shape, index.slice(0, (triangleCount + Math.floor(count * 0.2)) * 3))
  mesh(parent, shape, coat)
}
