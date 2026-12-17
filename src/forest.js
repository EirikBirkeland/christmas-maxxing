import { reindex } from './detail.js'
import * as T from 'three'
import { PI, cos, sin, put, block, canvasMap, range, clearing, inGarden } from './world.js'
import { mischief, clock } from './spell.js'
import { light, sun } from './evening.js'
import { spruceBark } from './spruceBark.js'

// The pattern belongs to the bough, not to the whole tree. Fold each spray
// around its midrib, then bend it down under the weight of the snow.
let seed = 917
function random(low, high) {
  seed = (seed * 16807) % 2147483647
  return low + ((high - low) * seed) / 2147483647
}

const sprays = canvasMap(1536, (ctx) => {
  ctx.lineCap = 'round'
  function twig(x, y, length, a, width, color) {
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.moveTo(x, y)
    ctx.lineTo(x + length * cos(a), y + length * sin(a))
    ctx.stroke()
  }
  function needles(x, y, length, a) {
    twig(x, y, length, a, 3, '#292e20')
    const colors = ['#436852', '#487865', '#608870', '#759679', '#305d50', '#28473b']
    for (let k = 0; k < length; k += 1.5) {
      const angle = a + (k % 3 ? 1 : -1) * random(0.48, 1.37)
      const extent = random(7, 16) * (1 - (k * 0.4) / length)
      twig(x + k * cos(a), y + k * sin(a), extent, angle, random(1.2, 2.3), colors[Math.floor(random(0, 6))])
    }
  }
  function tuft(x, y, length, a, width) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    const grad = ctx.createLinearGradient(0, -width, 0, width)
    grad.addColorStop(0, '#c4d4db')
    grad.addColorStop(0.35, '#f2f7ff')
    grad.addColorStop(0.72, '#cedfe9')
    grad.addColorStop(1, '#788898')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(0, 0, length, width, 0, 0, 2 * PI)
    ctx.fill()
    ctx.restore()
  }
  for (let variant = 0; variant < 3; variant++) {
    ctx.save()
    ctx.translate((variant % 2) * 768, Math.floor(variant / 2) * 768 + 384)
    const loaded = [0, 0.41, 0.96][variant]
    twig(26, 0, 692, 0, 14, '#362820')
    for (let level = 0; level < 18; level += loaded ? 1 : 2) {
      for (const side of [-1, 1]) {
        const x = 44 + level * 34 + random(-11, 11)
        const length = Math.min(714 - x, random(314, 392) * (1 - level * 0.033))
        const a = random(0.73, 1.25) * side
        const lean = random(-0.18, 0.18)
        twig(x, 0, length, a, 6, '#374432')
        for (let i = 0; i < length; i += loaded ? 9 : 16) {
          const t = i / length
          const y = sin(a) * i
          const u = x + cos(a + lean * t) * i
          for (const flip of [-1, 1]) {
            const tip = a + flip * random(0.34, 0.99)
            needles(u, y, random(36, 76) * (1 - 0.59 * t), tip)
          }
        }
        if (random(0, 1) > loaded) continue
        const end = length * random(0.58, 0.94)
        for (let i = end; i >= 0; i -= 10) {
          const t = i / length
          const w = random(14, 36) * (1 - 0.45 * t)
          const u = x + cos(a + lean * t) * i
          const y = sin(a) * i
          tuft(u, y, random(21, 40), a, w)
          for (let k = 0; k < 5; k++) {
            tuft(u + random(-w, w), y + random(-w, w), random(4, 12), a, random(3, 8))
          }
        }
      }
    }
    needles(660, 0, 74, 0)
    if (loaded > 0) for (let x = 660; x > 28; x -= 11) tuft(x, 0, 26, 0, random(13, 36) * loaded)
    ctx.restore()
  }
  // The fourth quadrant shares a draw with the needles. Scales of
  // dimpled frost catch the light at arm's length and fade into powder.
  const powder = ctx.createImageData(768, 768)
  const ice = new Float32Array(768 * 768).fill(237)
  for (const span of [32, 13, 5, 1]) {
    const count = Math.ceil(768 / span) + 1
    const noise = Float32Array.from({ length: count * count }, () => random(-13, 13))
    for (let y = 0; y < 768; y++) {
      const row = Math.floor(y / span) * count
      const v = (y % span) / span
      for (let x = 0; x < 768; x++) {
        const i = row + Math.floor(x / span)
        const u = (x % span) / span
        ice[x + y * 768] +=
          (1 - v) * ((1 - u) * noise[i] + u * noise[i + 1]) +
          v * ((1 - u) * noise[i + count] + u * noise[i + count + 1])
      }
    }
  }
  ice.forEach((value, i) => {
    powder.data[4 * i] = value
    powder.data[4 * i + 1] = value + 3
    powder.data[4 * i + 2] = value + 5
    powder.data[4 * i + 3] = 255
  })
  ctx.putImageData(powder, 768, 768)
})
sprays.colorSpace = T.SRGBColorSpace
sprays.anisotropy = 4
const leaves = new T.MeshBasicMaterial({
  map: sprays,
  alphaTest: 0.37,
  vertexColors: true,
  side: T.DoubleSide,
})
leaves.onBeforeCompile = (shader) => {
  shader.uniforms.night = mischief
  shader.uniforms.clock = clock
  shader.uniforms.sky = { value: light }
  shader.uniforms.sun = { value: sun }
  shader.vertexShader =
    'uniform float clock,night; uniform vec4 sky; uniform vec3 sun;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vec2 branch = mat3(instanceMatrix)[0].xz*position.x+mat3(instanceMatrix)[2].xz*position.z;
    vec2 radial = branch * inversesqrt(dot(branch,branch)+.001);
    float wave=dot(instanceMatrix[3].xz,vec2(.52,.43))+position.y*3.;
    float wind=sin(wave+clock*1.08)+.36*sin(wave*4.+clock*2.26);
    transformed.x+=wind*position.y*position.y*.006;
    transformed.y+=length(position.xz)*wind*.009;
    float facing=max(0.,dot(radial,sun.xz));
    float raking=facing*facing;
    float moon=.89+.18*dot(radial,vec2(.55,-.82));
    vec3 blue=moon*vec3(.226,.367,.649);
    vec3 noon=vec3(.58,.74,.91)+raking*vec3(.86,.67,.46);
    vec3 dusk=vec3(.31,.376,.61)+raking*vec3(1.29,.48,.189);
    vColor.rgb *= mix(mix(blue,noon,sky.x),dusk,sky.y);
    vColor.rgb *= mix(vec3(1.),vec3(.62,.78,.69),night);
  `,
    )
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    outgoingLight*=gl_FrontFacing?1.:.56;
    #include <opaque_fragment>
  `,
  )
}

// Broad, sheltered garden trees, narrow spires, open older spruces with
// a bare skirt, and younger individuals still carrying all their branches.
const forms = [
  { skirt: 0.113, radius: 0.218, taper: 0.85, sag: 0.26, snow: 0.89, tiers: 18 },
  { skirt: 0.142, radius: 0.183, taper: 0.66, sag: 0.35, snow: 0.81, tiers: 19 },
  { skirt: 0.211, radius: 0.208, taper: 0.71, sag: 0.45, snow: 0.64, tiers: 15 },
  { skirt: 0.095, radius: 0.224, taper: 0.96, sag: 0.19, snow: 0.72, tiers: 17 },
]

function crown(form, detail) {
  const positions = [],
    colors = [],
    indices = [],
    reduced = [],
    uv = []
  function vertex(x, y, z, exposure, u, v) {
    positions.push(x, y, z)
    colors.push(exposure, exposure, exposure)
    uv.push(u, v)
  }
  function join(columns, row, stride) {
    const start = positions.length / 3 - columns
    for (let i = start; i < start + columns - 1; i++) {
      const previous = i - columns
      indices.push(previous, previous + 1, i, previous + 1, i + 1, i)
      if (row % stride === 0) {
        const anchor = i - columns * stride
        reduced.push(anchor, anchor + 1, i, anchor + 1, i + 1, i)
      }
    }
  }
  function branch(angle, y, size, fall, tile, light, leader = false) {
    const dx = cos(angle),
      dz = sin(angle)
    const curl = random(0.033, 0.097),
      roll = random(-0.27, 0.27)
    const sweep = random(-0.125, 0.125)
    const width = leader ? 0.61 : random(0.36, 0.47)
    const sag = random(0.54, 0.87)
    const along = (t) => t * size
    const drift = (t) => sweep * t * t * size
    const height = (t) => y - size * (fall * t + curl * sin(PI * t) + 0.06 * t ** 4)
    const folded = (edge) => roll * edge - Math.abs(edge) * sag
    const exposure = (t) => light * (0.25 + 0.78 * t + 0.09 * y)

    // The main spray folds about its rib. Lateral twigs hang almost
    // vertically beyond the edge of the snow, some with a little frost.
    function spray(start, length, breadth, side, load, rows) {
      const fallAway = side ? random(0.66, 1.26) : 0
      const spread = side * random(0.45, 0.83)
      const slant = side * random(0.44, 1.36)
      for (let row = 0; row <= rows; row++) {
        const u = row / rows
        const t = start + u * length
        const center = drift(t) + size * spread * length * u
        const h = height(t) - fallAway * size * length * u * u
        for (const column of [-1, 0, 1]) {
          const edge = breadth * column * size
          const r = along(t) + Math.abs(edge) * 0.08
          const z = center + edge
          const shade = exposure(t) * (column ? 0.7 : 1) * (side ? 0.66 : 1)
          vertex(
            r * dx - z * dz,
            h + folded(edge) + slant * edge,
            r * dz + z * dx,
            shade,
            ((load % 2) + 0.012 + u * 0.976) * 0.5,
            1 - (Math.floor(load / 2) + 0.5 + column * 0.488) * 0.5,
          )
        }
        if (row) join(3, row, rows === 2 ? 2 : 3)
      }
    }
    spray(0, 1, width, 0, tile, detail === 0 ? 2 : 6)
    if (!detail || leader) return
    if (detail === 2 && y < 0.89) {
      for (const side of [-1, 1]) {
        spray(random(0.26, 0.42), random(0.31, 0.45), 0.137, side, 0, 3)
        spray(random(0.53, 0.68), random(0.23, 0.32), 0.092, side, 0, 3)
      }
    } else if (y < 0.86) spray(0.14, 0.75, 0.26, random(-0.36, 0.36), 0, 3)

    if (tile === 0 || (detail === 1 && random(0, 1) > 0.19)) return
    // A continuous ridge gathers into heavy, asymmetrical lobes on
    // individual twigs. Turn both lips under and darken their undersides.
    const begin = random(0.05, 0.22)
    const end = random(0.83, 0.966)
    const thickness = random(0.068, 0.113) * (tile === 1 ? 0.72 : 1)
    const breadth = width * random(0.59, 0.9) * (tile === 1 ? 0.62 : 1)
    const rows = detail === 2 ? 12 : 6
    const lumps = random(0, 6)
    for (let row = 0; row <= rows; row++) {
      const u = (1 - cos((PI * row) / rows)) * 0.5
      const t = begin + (end - begin) * u
      const shape = sin(PI * u) ** 0.38
      const w = size * breadth * shape * (1.21 - 0.59 * u)
      const depth = thickness * size * shape * random(0.9, 1.1)
      const left = w * (random(0.77, 1.02) + 0.21 * cos(26 * u + lumps)),
        right = w * (random(0.77, 1.02) + 0.21 * sin(22 * u - lumps))
      for (const column of [-3, -2, -1, 0, 1, 2, 3]) {
        const side = Math.abs(column)
        const edge = [0.0, 0.54, 1, 0.85][side] * (column < 0 ? -left : right)
        const r = along(t) + Math.abs(edge) * (0.19 - 0.39 * u)
        const z = drift(t) + edge
        const h =
          height(t) +
          folded(edge) * [0, 0.31, 0.56, 1][side] +
          depth * [1, 0.83, 0.31, -0.32][side] -
          size * 0.047 * u ** 8
        const shade = exposure(t) * [1.35, 1.08, 0.69, 0.32][side] * random(0.96, 1.05) * (1 - 0.42 * u ** 8)
        vertex(r * dx - z * dz, h, r * dz + z * dx, shade * 1.18, 0.518 + u * 0.464, 0.25 + 0.074 * column)
      }
      if (row) join(7, row, 3)
    }
  }
  const tiers = detail ? form.tiers : 13
  const phase = random(0, 6)
  for (let tier = 0; tier < tiers; tier++) {
    const y = form.skirt + ((1 - form.skirt) * tier) / tiers
    const radius = form.radius * (1.035 - y) ** form.taper * random(0.9, 1.065)
    const count = (detail ? 11 : 9) - Math.round(5 * y)
    const rotation = tier * 2.4 + phase
    for (let j = 0; j < count; j++) {
      const a = rotation + ((j + random(-0.245, 0.245)) * PI * 2) / count
      const size = radius * random(0.68, 1.16)
      const load = random(0, 1)
      const tile = load < form.snow ? 2 : load < 0.94 ? 1 : 0
      const fall = form.sag * (1 - y) - 0.117 * y + random(-0.13, 0.17) + 0.035 * tile
      const brightness = (0.61 + 0.34 * y) * random(0.72, 1.08)
      branch(a, y + random(-0.014, 0.014), size, fall, tile, brightness)
    }
  }
  for (let i = 0; i < 6; i++) branch(i * 2.4, 0.935, 0.02, -3.2, 1, 0.97, true)
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return reindex(geo, reduced)
}
const nearby = forms.map((form) => crown(form, 2))
const middle = forms.map((form) => crown(form, 1))
const distant = [crown(forms[0], 0)]
export function distantSpruces(count) {
  return new T.InstancedMesh(distant[0], leaves, count)
}
const stem = spruceBark(random)
// Keep the assignment of forms independent of texture detail.
seed = 993
const bark = new T.MeshStandardMaterial({ roughness: 0.91 })
const trunk = new T.CylinderGeometry(0.002, 0.019, 1.026, 10)
export function tree(x, y, z, h, planted = false) {
  const rot = [0, range(0, 6), 0]
  const width = h * range(0.83, 1.14)
  const distance = Math.hypot(x, z)
  if (!planted && clearing(x, z) && distance >= 14) return
  // Keep the deepest folds and highest twig density around the cottage
  // and deer lawn. Assign at planting time so silhouettes never pop.
  const close = distance < 14 || (planted && inGarden(x, z))
  const group = close ? nearby : distance < 28 || planted ? middle : distant
  const geometry = group[Math.floor(random(0, group.length))]
  if (group === nearby) put(stem.trunk, stem.material, 0xf1e7de, [x, y, z], [width, h, width], rot)
  else put(trunk, bark, 0x4c372c, [x, y + h * 0.46, z], [width, h, width], rot)
  put(geometry, leaves, 0xffffff, [x, y, z], [width, h, width], rot)
  block(x, z, h * 0.15, h * 0.15, y - 0.3, y + h)
}
