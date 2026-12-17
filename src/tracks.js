import { accumulation, initialDepth } from './evening.js'
import * as T from 'three'
import { ground } from './world.js'

// RGBA makes it possible to upload a few small rows per footfall in Three.
// R is compacted snow, G is the displaced lip and B is the sole tread.
const extent = 64
const offset = 5
const scale = 48
const size = scale * extent
const data = new Uint8Array(size * size * 4)
export const remainingPrint = `(1.-smoothstep(.025,.28,snowpack+${initialDepth}-stamp.a))`
export const tracks = new T.DataTexture(data, size, size)
tracks.minFilter = tracks.magFilter = T.LinearFilter
tracks.needsUpdate = true

export function print(x, z, dx, dz, side, live, weight = 1) {
  const centerX = (x + 0.108 * side * dz) * scale + size / 2
  const centerZ = (z - offset - 0.108 * side * dx) * scale + size / 2
  const left = Math.round(centerX) - 12,
    top = Math.round(centerZ) - 12
  if (left < 0 || top < 0 || left + 25 > size || top + 25 > size) return
  for (let row = top; row < top + 25; row++) {
    for (let col = left; col < left + 25; col++) {
      const u = (col + 0.5 - centerX) / scale,
        v = (row + 0.5 - centerZ) / scale
      const along = (u * dx + v * dz) / weight
      const across = (v * dx - u * dz) / weight
      // The heel and forefoot leave two separate compressions.
      const heel = Math.hypot(across, Math.max(0, Math.abs(along + 0.093) - 0.013)) - 0.052
      const ball = Math.hypot(across + 0.007 * side, Math.max(0, Math.abs(along - 0.051) - 0.047)) - 0.063
      const d = Math.min(heel, ball)
      if (d > 0.065) continue
      const index = (row * size + col) * 4
      const depth = 1 - T.MathUtils.smoothstep(d, -0.028, 0.028)
      const rib = 0.5 + 0.5 * Math.cos((along - 0.59 * Math.abs(across)) * 123)
      data[index] = Math.max(data[index], Math.round(depth * 248))
      data[index + 1] = Math.max(data[index + 1], Math.round(210 * Math.exp(-((d - 0.021) ** 2) * 2080)))
      data[index + 3] = Math.round((accumulation.value + initialDepth) * 255)
      data[index + 2] = Math.max(data[index + 2], Math.round(depth * rib * 224))
    }
    if (live) tracks.addUpdateRange((row * size + left) * 4, 100)
  }
  if (live) tracks.needsUpdate = true
}
// A pair of tapered cleaves rather than a boot sole. The stride animation
// calls this only at hoof contact. Existing deeper prints survive crossings.
export function hoofPrint(x, z, yaw, sizeFactor) {
  const centerX = x * scale + size / 2
  const centerZ = (z - offset) * scale + size / 2
  const left = Math.floor(centerX) - 5
  const top = Math.floor(centerZ) - 5
  if (left < 0 || top < 0 || left + 11 > size || top + 11 > size) return
  const dx = Math.cos(yaw) / (sizeFactor * scale)
  const dz = -Math.sin(yaw) / (sizeFactor * scale)
  for (let row = top; row < top + 11; row++) {
    for (let col = left; col < left + 11; col++) {
      const u = col + 0.5 - centerX
      const v = row + 0.5 - centerZ
      const along = u * dx + v * dz
      const side = Math.abs(v * dx - u * dz)
      const radius = Math.hypot(along / 0.053, (side - 0.021 + 0.093 * along) / 0.017)
      if (radius > 2.1) continue
      const i = 4 * (row * size + col)
      const depth = 1 - T.MathUtils.smoothstep(radius, 0.4, 1.22)
      const ridge = Math.exp(-((radius - 1.35) ** 2) * 6)
      data[i] = Math.max(data[i], Math.round(179 * depth))
      data[i + 1] = Math.max(data[i + 1], Math.round(149 * ridge))
      data[i + 3] = Math.round((accumulation.value + initialDepth) * 255)
    }
    tracks.addUpdateRange(4 * (row * size + left), 44)
  }
  tracks.needsUpdate = true
}

function path(points, count) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  for (let i = 0; i < count; i++) {
    const t = i / count
    const p = curve.getPointAt(t),
      dir = curve.getTangentAt(t)
    const angle = Math.atan2(dir.x, dir.z) + 0.13 * Math.sin(4.6 * i)
    print(p.x, p.z, Math.sin(angle), Math.cos(angle), i % 2 ? 1 : -1, false)
  }
}
path(
  [
    [5, 12],
    [3.4, 8],
    [5.3, 4.2],
    [5.4, 0.4],
    [5.93, -3.6],
    [5.25, -4.5],
  ],
  32,
)
path(
  [
    [4.1, 6.7],
    [1.7, 5.95],
    [0.24, 4.86],
    [-1, 4.8],
  ],
  11,
)
path(
  [
    [-1.66, -3.66],
    [-2.56, -4.98],
    [-5.98, -4.21],
    [-6.62, -1.14],
    [-5.9, 2.9],
    [-4.95, 4.1],
  ],
  20,
)

// Separate trails. A jump to a preset camera must not mark the intervening snow.
export function footsteps(weight = 1) {
  let prevX,
    prevZ,
    stride = 0,
    side = 1
  return (x, y, z) => {
    const dx = x - prevX,
      dz = z - prevZ
    prevX = x
    prevZ = z
    const length = Math.hypot(dx, dz)
    if (!(length > 0)) return
    if (length > 0.6 || Math.abs(y - ground(x, z)) > 0.016) {
      stride = 0
      return
    }
    stride += length
    if (stride < 0.52 * weight) return
    stride -= 0.52 * weight
    side *= -1
    print(x, z, dx / length, dz / length, side, true, weight)
  }
}

export const powderVertex = `
  #ifndef USE_INSTANCING
    vec2 stepUV=(point.xz-vec2(0.,${offset}.))/${extent}.+.5;
    vec4 stamp=texture2D(trackMap,stepUV);
    vec2 mark=stamp.rg*${remainingPrint};
    transformed.y+=snowpack*(.021+.043*smoothstep(7.,13.,length(point.xz)));
    transformed.y+=-.043*mark.x+.012*mark.y;
    point.y=transformed.y;
  #endif
`
export const powderNormal = `
  vec3 boot=vec3(0.);
  #ifndef USE_INSTANCING
    vec2 stepUV=(snowPos.xz-vec2(0.,${offset}.))/${extent}.+.5;
    vec4 stamp=texture2D(trackMap,stepUV);
    boot=stamp.rgb*${remainingPrint};
    if(boot.x+boot.y>.01){
      const vec2 off=vec2(1./${size}.,0.);
      vec2 slope=vec2(texture2D(trackMap,stepUV+off).r-texture2D(trackMap,stepUV-off).r,
                      texture2D(trackMap,stepUV+off.yx).r-texture2D(trackMap,stepUV-off.yx).r);
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*.79);
    }
  #endif
`
