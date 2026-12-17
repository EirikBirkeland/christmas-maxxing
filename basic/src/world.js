import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
export const scene = new T.Scene()
export const camera = new T.PerspectiveCamera(66, innerWidth / innerHeight, 0.035, 270)
export const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.body.append(renderer.domElement)
export const { sin, cos, PI } = Math
export const V = (...args) => new T.Vector3(...args)
let seed = 202612
export function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export const range = (a, b) => a + (b - a) * random()
export const noise = new ImprovedNoise()
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 14, 10)
const round = new T.CylinderGeometry(1, 1, 1, 12),
  spike = new T.ConeGeometry(1, 1, 9)
const batches = new Map(),
  stamp = new T.Object3D()
export function canvasMap(size, paint) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  paint(c.getContext('2d'), size)
  return new T.CanvasTexture(c)
}
const grain = canvasMap(512, (ctx, n) => {
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, n, n)
  for (let i = 0; i < 4500; i++) {
    const y = random() * n,
      x = random() * n
    ctx.fillStyle = 'rgba(80,40,24,' + range(0.025, 0.19) + ')'
    ctx.fillRect(x, y, range(5, 260), range(0.25, 1.5))
  }
})
grain.colorSpace = T.SRGBColorSpace
grain.wrapS = grain.wrapT = T.RepeatWrapping
grain.anisotropy = 8
export const plain = new T.MeshStandardMaterial({ roughness: 0.79 })
export const wood = new T.MeshStandardMaterial({
  map: grain,
  roughness: 0.67,
  bumpMap: grain,
  bumpScale: 0.003,
})
export const snow = new T.MeshStandardMaterial({ roughness: 0.94 })
export const gold = new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.42 })
export const glow = new T.MeshBasicMaterial({ toneMapped: false })
export const frost = 0xe8f4ff
const radiance = []
export function put(geometry, material, color, position, size, rotation = [0, 0, 0]) {
  if (!batches.has(geometry)) batches.set(geometry, new Map())
  const group = batches.get(geometry)
  if (!group.has(material)) group.set(material, [])
  stamp.position.fromArray(position)
  stamp.scale.fromArray(size)
  if (rotation.isQuaternion) stamp.quaternion.copy(rotation)
  else stamp.rotation.set(...rotation)
  stamp.updateMatrix()
  group.get(material).push([stamp.matrix.clone(), new T.Color(color)])
}
export function box(x, y, z, w, h, d, color, mat = plain, rot) {
  put(cube, mat, color, [x, y, z], [w, h, d], rot)
}
export function orb(x, y, z, r, color, mat = plain, ry = r, rz = r) {
  put(ball, mat, color, [x, y, z], [r, ry, rz])
}
export function rod(a, b, r, color, mat = plain, conical = false) {
  const delta = V(...b).sub(V(...a))
  const length = delta.length()
  const rotation = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), delta.normalize())
  put(
    conical ? spike : round,
    mat,
    color,
    a.map((v, i) => (v + b[i]) / 2),
    [r, length, r],
    rotation,
  )
}
export function beam(a, b, w, d, color, mat = wood) {
  const delta = V(...b).sub(V(...a))
  const length = delta.length()
  const rotation = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), delta.normalize())
  put(
    cube,
    mat,
    color,
    a.map((v, i) => (v + b[i]) / 2),
    [w, length, d],
    rotation,
  )
}
export function lamp(x, y, z, color, power, distance) {
  const l = new T.PointLight(color, power, distance, 1.7)
  l.position.set(x, y, z)
  scene.add(l)
  return l
}
export function halo(x, y, z, r, color = 0xffad46) {
  radiance.push([x, y, z, r, new T.Color(color)])
}
export function bulb(x, y, z, r = 0.026, color = 0xffe3a1, strength = 12) {
  orb(x, y, z, r, color, glow)
  halo(x, y, z, r * strength, color === 0xffe3a1 ? 0xff982f : color)
}
export function finish() {
  for (const [geometry, group] of batches) {
    for (const [material, items] of group) {
      const mesh = new T.InstancedMesh(geometry, material, items.length)
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = material !== glow
      mesh.receiveShadow = true
      scene.add(mesh)
    }
  }
  batches.clear()
  // Camera-facing light halos share one draw call.
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  geo.instanceCount = radiance.length
  geo.setAttribute(
    'centerSize',
    new T.InstancedBufferAttribute(new Float32Array(radiance.flatMap((row) => row.slice(0, 4))), 4),
  )
  geo.setAttribute(
    'tint',
    new T.InstancedBufferAttribute(new Float32Array(radiance.flatMap((row) => row[4].toArray())), 3),
  )
  const fx = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 centerSize;attribute vec3 tint;varying vec3 lightColor;varying vec2 v;
    void main(){v=uv*2.-1.;lightColor=tint;vec4 p=viewMatrix*vec4(centerSize.xyz,1.);
    p.xy+=position.xy*centerSize.w;p.z+=min(.09,centerSize.w*.12);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 lightColor;varying vec2 v;
    void main(){float t=max(0.,1.-length(v));gl_FragColor=vec4(lightColor,.39*t*t*t);}`,
    }),
  )
  fx.frustumCulled = false
  scene.add(fx)
}
export const solids = [],
  doors = []
export function block(x, z, w, d, min = -10, max = 50) {
  solids.push({ x, z, w: w / 2, d: d / 2, min, max })
}
export const floor = 0.36,
  loft = 3.12,
  half = 10 / 3
export function ground(x, z) {
  const outside = Math.max(0, Math.abs(x) - 9, Math.abs(z) - 8)
  const hill = Math.max(0, x - 10) * Math.exp(-((z / 9) ** 2))
  return (
    0.045 +
    0.66 * hill +
    Math.min(1, outside / 7) * (0.32 * noise.noise(x * 0.26, z * 0.2, 5) + 0.08 * sin(z * 2)) +
    Math.max(0, Math.hypot(x, z) - 18) * 0.21
  )
}
