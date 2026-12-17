import * as T from 'three'
import { V, PI, cos, sin } from './world.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

let state = 8863
export const variation = () => (state = (state * 16807) % 2147483647) / 2147483647
export const color = (n) => new T.Color(n)
export const smooth = T.MathUtils.smoothstep
export function group(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  parent.add(node)
  node.position.set(x, y, z)
  return node
}
export function mesh(parent, shape, material, x = 0, y = 0, z = 0) {
  const surface = new T.Mesh(shape, material)
  surface.position.set(x, y, z)
  parent.add(surface)
  return surface
}
const sphere = new T.SphereGeometry(1, 24, 16)
export function oval(parent, material, x, y, z, a, b, c) {
  const obj = mesh(parent, sphere, material, x, y, z)
  obj.scale.set(a, b, c)
  return obj
}
export function cord(parent, material, r, path) {
  return mesh(
    parent,
    new T.TubeGeometry(new T.CatmullRomCurve3(path.map((v) => V(...v))), 14, r, 6),
    material,
  )
}
const coat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.94 })
coat.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float sheen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=sheen*(diffuseColor.rgb*.18+vec3(.013,.014,.022));
    #include <opaque_fragment>
  `,
  )
}

const outdoors = coat.clone()
outdoors.onBeforeCompile = (shader) => {
  coat.onBeforeCompile(shader)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
    float moon=.5+.5*dot(worldNormal,normalize(vec3(.42,.76,-.61)));
    outgoingLight+=diffuseColor.rgb*(vec3(.108,.122,.152)+vec3(.32,.37,.5)*moon*moon);
    #include <opaque_fragment>
  `,
  )
}

// The same parameterization supplies the skin, the tangent comb direction,
// the guard hairs at the silhouette and the coat markings at their roots.
export function fur(parent, point, dye, count, length, rows = 46, columns = 56) {
  const coords = [],
    pigments = [],
    normals = [],
    indices = []
  function vertex(p, tint, k, n) {
    coords.push(p.x, p.y, p.z)
    pigments.push(k * tint.r, k * tint.g, k * tint.b)
    normals.push(n.x, n.y, n.z)
  }
  function frame(u, v) {
    const p = point(u, v)
    const comb = point(u + 0.0003, v)
      .sub(point(u - 0.0003, v))
      .normalize()
    const across = point(u, v + 0.0003)
      .sub(point(u, v - 0.0003))
      .normalize()
    const normal = comb.clone().cross(across).normalize()
    return { p, comb, across, normal }
  }
  for (let i = 0; i <= rows; i++) {
    const u = T.MathUtils.clamp(i / rows, 0.0005, 0.9995)
    for (let j = 0; j <= columns; j++) {
      const v = j / columns
      const { p, normal } = frame(u, v)
      vertex(p, dye(p, u, v), 0.84, normal)
      const k = i * (columns + 1) + j
      if (i * j) indices.push(k - columns - 2, k - 1, k, k - columns - 2, k, k - columns - 1)
    }
  }
  for (let i = 0; i < count; i++) {
    const u = 0.001 + 0.998 * variation(),
      v = variation()
    const { p, normal, comb, across } = frame(u, v)
    const tint = dye(p, u, v)
    const size = length * (0.46 + 0.76 * variation())
    const width = size * (0.036 + 0.073 * variation())
    const k = coords.length / 3
    const shade = 0.57 + 0.83 * variation()
    const direction = variation() - 0.5
    p.addScaledVector(normal, 0.00009)
    const tip = p
      .clone()
      .addScaledVector(comb, size)
      .addScaledVector(normal, size * (0.19 + 0.24 * variation()))
      .addScaledVector(across, direction * 0.39 * size)
    vertex(p.clone().addScaledVector(across, -width), tint, shade * 0.86, normal)
    vertex(tip, tint, shade * 1.21, normal)
    vertex(p.addScaledVector(across, width), tint, shade, normal)
    indices.push(k, k + 1, k + 2)
  }
  const geo = new T.BufferGeometry()
  for (const [name, data] of [
    ['position', coords],
    ['normal', normals],
    ['color', pigments],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  geo.setIndex(indices)
  return mesh(parent, geo, coat)
}

// Cross sections give centre X/Y/Z, horizontal radius, vertical radius.
// The spine and each radius are interpolated with the same knot spacing.
export function lofted(samples, up = V(0, 1, 0)) {
  const spine = new T.CatmullRomCurve3(
    samples.map((p) => V(...p.slice(0, 3))),
    false,
    'catmullrom',
  )
  const widths = new T.CatmullRomCurve3(
    samples.map((p) => V(p[3], p[4], 0)),
    false,
    'catmullrom',
  )
  const rings = new Map()
  return (u, v) => {
    let ring = rings.get(u)
    if (!ring) {
      const point = spine.getPoint(u)
      const dir = spine.getTangent(u)
      const radius = widths.getPoint(u)
      const cross = up.clone().cross(dir).normalize()
      const high = dir.clone().cross(cross).normalize()
      ring = { point, cross: cross.multiplyScalar(radius.x), high: high.multiplyScalar(radius.y) }
      if (rings.size < 160) rings.set(u, ring)
    }
    return ring.point
      .clone()
      .addScaledVector(ring.cross, sin(2 * PI * v))
      .addScaledVector(ring.high, cos(2 * PI * v))
  }
}

export function snowLight(group) {
  group.traverse((child) => {
    if (child.material === coat) child.material = outdoors
  })
}

export function combine(parent) {
  const groups = new Map()
  for (const child of [...parent.children]) {
    if (child.isGroup) {
      combine(child)
      continue
    }
    if (!child.isMesh || !child.geometry.index) continue
    if (!groups.has(child.material)) groups.set(child.material, [])
    groups.get(child.material).push(child)
  }
  for (const [surface, parts] of groups) {
    if (parts.length < 2) continue
    const merged = mergeGeometries(
      parts.map((part) => {
        parent.remove(part)
        part.updateMatrix()
        return part.geometry.clone().applyMatrix4(part.matrix)
      }),
    )
    mesh(parent, merged, surface)
  }
}
export function shadow(parent, width, depth, opacity) {
  const material = new T.ShaderMaterial({
    uniforms: { opacity: { value: opacity } },
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform float opacity;varying vec2 v;void main(){gl_FragColor=vec4(.013,.008,.017,opacity*(1.-smoothstep(.115,.49,length(v))));}',
  })
  const s = mesh(parent, new T.PlaneGeometry(width, depth, 16, 12), material)
  s.rotation.x = -PI / 2
  return s
}
