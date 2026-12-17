import { lighter } from './detail.js'
import { light } from './evening.js'
import { roadX, roadSlope } from './roadPath.js'
import { bakeLampShadows } from './lamplight.js'
import { mill } from './timber.js'
import { mischief, clock as spellClock } from './spell.js'
import { warm, bakeLights, lightSurfaces } from './illumination.js'
import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
export const scene = new T.Scene()
export const camera = new T.PerspectiveCamera(66, innerWidth / innerHeight, 0.035, 270)
export const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
renderer.toneMapping = T.NoToneMapping
renderer.toneMappingExposure = 1.15
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.body.append(renderer.domElement)
export const { sin, cos, PI } = Math
export const V = (...args) => new T.Vector3(...args)
// Shared world layout begins with tree placement. Materials use independent seeds.
let seed = 2066797084
export function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export const range = (a, b) => a + (b - a) * random()
export const noise = new ImprovedNoise()
const cube = new T.BoxGeometry(),
  ball = lighter(new T.SphereGeometry(1, 18, 12), new T.SphereGeometry(1, 9, 6))
const round = lighter(new T.CylinderGeometry(1, 1, 1, 12), new T.CylinderGeometry(1, 1, 1, 6)),
  spike = new T.ConeGeometry(1, 1, 9)
const stamp = new T.Object3D()
const assemblies = new Map()
let batches = new Map()
assemblies.set(scene, batches)

// Preserve a moving assembly as one group, including its instanced parts.
export function assembly(build) {
  const parent = batches
  const group = new T.Group()
  scene.add(group)
  batches = new Map()
  assemblies.set(group, batches)
  try {
    build()
  } finally {
    batches = parent
  }
  return group
}
export function canvasMap(size, paint) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  paint(c.getContext('2d'), size)
  return new T.CanvasTexture(c)
}
// Broad flowing growth rings, dark winter growth, and fine fibres.
// Use an independent seed so material changes never move the outdoor props.
const grain = canvasMap(1024, (ctx, n) => {
  const pixels = ctx.createImageData(n, n)
  const knots = [
    [0.18, 0.32],
    [0.76, 0.68],
    [0.53, 0.09],
  ]
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n
      let bend = v + 0.022 * noise.noise(u * 3, v * 6, 1) + 0.004 * noise.noise(u * 7, v * 17, 8)
      let stain = 0
      for (const [cx, cy] of knots) {
        const r = (u - cx) ** 2 + ((v - cy) * 2.8) ** 2
        bend += (v - cy) * 2.15 * Math.exp(-125 * r)
        stain += 77 * Math.exp(-2400 * r)
      }
      const line = Math.pow(0.5 + 0.5 * sin(286 * bend + noise.noise(u * 6, bend * 35, 4)), 5)
      const fibre = noise.noise(u * 11, bend * 410, 6)
      const patina = 7 + 19 * line + 16 * fibre + stain + 8 * noise.noise(u * 3, bend * 36, 13)
      const idx = (x + y * n) * 4
      pixels.data[idx] = 255 - patina * 0.65
      pixels.data[idx + 1] = 255 - patina * 0.91
      pixels.data[idx + 2] = 255 - patina * 1.16
      pixels.data[idx + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
})
grain.colorSpace = T.SRGBColorSpace
grain.wrapS = grain.wrapT = T.MirroredRepeatWrapping
grain.anisotropy = 8
export const plain = new T.MeshStandardMaterial({ roughness: 0.79 })
export const wood = new T.MeshStandardMaterial({
  map: grain,
  roughness: 0.58,
  bumpMap: grain,
  bumpScale: 0.0018,
})
export const snow = new T.MeshStandardMaterial({ roughness: 0.94 })
export const gold = new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.42 })
export const glow = new T.MeshBasicMaterial({ toneMapped: false, color: new T.Color(2.25, 1.7, 1.22) })
export const frost = 0xe8f4ff

const planks = wood.clone()
const indoorMetal = new Map()
export function put(geometry, material, color, position, size, rotation = [0, 0, 0]) {
  if (material.metalness > 0.2 && Math.abs(position[0]) < 4.5 && Math.abs(position[2]) < 3.33) {
    if (!indoorMetal.has(material)) {
      const copy = material.clone()
      copy.userData.indoor = true
      indoorMetal.set(material, copy)
    }
    material = indoorMetal.get(material)
  }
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
  put(cube, mat === wood ? planks : mat, color, [x, y, z], [w, h, d], rot)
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
export function lamp(x, y, z, color, power, distance, shadows = false) {
  const l = new T.PointLight(color, power * 0.72, distance, 1.7)
  l.position.set(x, y, z)
  // The firelight shadow stays fixed while its brightness flickers.
  if (shadows) {
    l.castShadow = true
    l.shadow.mapSize.set(512, 512)
    l.shadow.camera.near = 0.14
    l.shadow.bias = -0.002
    l.shadow.normalBias = 0.012
    l.shadow.autoUpdate = false
    l.shadow.needsUpdate = true
  }
  scene.add(l)
  return l
}
// A warm filament seen through milky glass, with a darker amber rim.
const glassBulb = new T.ShaderMaterial({
  uniforms: { mischief, spellClock, eveningLight: { value: light } },
  vertexShader: `
    varying vec3 tint; varying float circuit;
    varying vec3 N;
    varying vec3 eye;
    void main(){
      tint=instanceColor; circuit=dot(instanceMatrix[3].xyz,vec3(3.1,1.8,.9));
      N=normalMatrix*mat3(instanceMatrix)*normal;
      vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader: `
    varying vec3 tint; varying float circuit;
    varying vec3 N;
    varying vec3 eye;
    uniform float mischief,spellClock; uniform vec4 eveningLight;
    void main(){
      float f=clamp(dot(normalize(N),normalize(eye)),0.,1.);
      vec3 light=mix(vec3(.85,.35,.088),vec3(4.05,2.24,1.24),f*f);
      light+=vec3(1.5,1.14,.88)*pow(f,16.);
      // Uneven filament brightness and a slow fluctuation along each wire.
      float wave=.5+.5*sin(circuit*.37-spellClock*.93+.68*sin(spellClock*.51));
      float age=fract(circuit*.73);
      vec3 filament=mix(vec3(.52,.082,.032),vec3(.85,.46,.2),smoothstep(.24,.74,age));
      filament*=mix(.09,1.,smoothstep(.11,.34,age));
      light*=mix(.089,1.,smoothstep(.08+.16*fract(circuit),.48+.3*fract(circuit),eveningLight.z));
      gl_FragColor=vec4(mix(tint*light,filament*light*(.46+.29*wave),mischief),1.);
    }`,
})
const lens = lighter(new T.SphereGeometry(1, 11, 8), new T.SphereGeometry(1, 6, 4))
export function bulb(x, y, z, r = 0.026, color = 0xffe3a1) {
  const variation = 0.9 + 0.1 * sin(71 * x + 13 * y + 57 * z)
  put(
    lens,
    glassBulb,
    new T.Color(color).multiplyScalar(variation),
    [x, y, z],
    [r * 0.81, r * 0.93, r * 0.81],
  )
  warm(x, y, z, Math.min(0.45, 0.105 + r * 6.1), 0.57 * variation)
}
// The bounding sphere of a world-wide instance batch always intersects the
// camera. Split costly batches into cells so Three can skip unseen trees.
function cells(geometry, items) {
  const vertices = geometry.index ? geometry.index.count : geometry.attributes.position.count
  if (vertices * items.length < 180000) return [items]
  const span = vertices > 4000 ? 16 : 5
  const result = new Map()
  for (const item of items) {
    const matrix = item[0].elements
    const x = Math.floor(matrix[12] / span + 0.5),
      z = Math.floor(matrix[14] / span + 0.5)
    const key = x + z * 256
    if (!result.has(key)) result.set(key, [])
    result.get(key).push(item)
  }
  return result.values()
}
export function finish() {
  bakeLights()
  for (const [parent, parts] of assemblies) {
    for (const [geometry, group] of parts) {
      for (const [material, batch] of group) {
        if (material.map === grain && geometry === cube) mill(material)
        lightSurfaces(material)
        for (const items of cells(geometry, batch)) {
          const mesh = new T.InstancedMesh(geometry, material, items.length)
          items.forEach(([matrix, color], i) => {
            mesh.setMatrixAt(i, matrix)
            mesh.setColorAt(i, color)
          })
          mesh.castShadow = material !== glow && material !== glassBulb
          mesh.receiveShadow = true
          parent.add(mesh)
        }
      }
    }
  }
  assemblies.clear()
  batches.clear()
  bakeLampShadows(scene, renderer)
}
export const playerRadius = 0.175
export const solids = [],
  doors = []
export function block(x, z, w, d, min = -10, max = 50) {
  solids.push({ x, z, w: w / 2, d: d / 2, min, max })
}
export const floor = 0.36,
  loft = 3.12,
  half = 10 / 3
export const loftPartitions = [-2.76, 2.32]
export const cellar = -2.32
export const cellarDoor = -1.65
export const backSteps = { start: -0.84, end: 1.8, z: -4.18, width: 1.34, count: 12 }
// Metres along X from the foot of the stairs to the loft landing.
export const loftSteps = { start: -2, end: 0.52, z: 0, width: 1.16, count: 13 }
export function ground(x, z) {
  // The lawn meets the terrace. The opposite corner is a walk-out basement.
  const slope = T.MathUtils.smoothstep
  const hollow =
    slope(-z, -2.75, 3.32) * (1 - slope(-z, 6.1, 12)) * slope(x, -11, -4.2) * (1 - slope(x, -0.75, 4.25))

  const lawn = slope(z, 7, 15) * (1 - slope(Math.abs(x), 10 + 17 * slope(z, 24, 36), 32))
  const verge = 1 - slope(roadDistance(x, z), 3.4, 10)
  const open = Math.max(lawn, verge)
  const beyond = Math.max(0, Math.abs(x) - 9, Math.abs(z) - 8)
  const hill = Math.min(14, Math.max(0, x - 10)) * Math.exp(-((z / 9) ** 2))
  const relief = 0.32 * noise.noise(x * 0.26, z * 0.2, 5) + 0.08 * sin(z * 2)
  const westBank = slope(-x, 10, 22) * (1 - slope(Math.abs(z), 9, 24))
  const grass =
    0.045 +
    (cellar - 0.085) * hollow +
    (1 - verge) * Math.min(1, beyond / 7) * relief * (1 - lawn * 0.78) +
    (1 - open) * (0.66 * hill + Math.max(0, Math.hypot(x, z) - 18) * 0.21) -
    1.6 * slope(z, 10, 29) -
    0.46 * westBank * (1 - verge)
  // A rocky drop to the inlet beyond the road. Keep the raised ends wooded.
  const shore =
    slope(z, 36 + 2.6 * noise.noise(0.08 * x, 0, 2), 48) * (1 - slope(Math.abs(x), 26, 52)) * (1 - verge)
  const rocks = 2.1 * noise.noise(x * 0.25, z * 0.17, 38) + 1.5 * relief
  return grass * (1 - shore) + (-10 + rocks) * shore
}
export function roadDistance(x, z) {
  return Math.abs(x - roadX(z)) / Math.hypot(1, roadSlope(z))
}
export function clearing(x, z) {
  if (roadDistance(x, z) < 3.9) return true
  if (z > 8 && Math.abs(x) < (z < 31 ? 11.4 : 21)) return true
  if (z > 6 && Math.abs(x - 4) < 0.53 * z) return true
  if (z > -6 && z < 11 && x < -8 && x > -14) return true
  return x > 7.1 && x < 11.8 && z > -2.7 && z < 4.1
}
export function inGarden(x, z) {
  // Keep walkers on the garden side of the country road.
  if (x < roadX(z) + 2.65 * Math.hypot(1, roadSlope(z))) return false
  return x * x + z * z <= 676 || (z >= 18 && z <= 34 && x < 13.2)
}
