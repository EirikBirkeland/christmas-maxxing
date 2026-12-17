import * as T from 'three'
import { assembly, camera, scene, canvasMap, noise, PI, sin, cos } from './world.js'
import { clock, mischief } from './spell.js'

const trees = []
const { smoothstep } = T.MathUtils
const { exp, abs, hypot } = Math
// The dark channels run lengthwise through the bark. Thin cross-grain
// breaks and pale, lifted scales interrupt them along the older wood.
const rind = canvasMap(512, (ctx, size) => {
  const pixels = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const height = y * 0.022
      const grain = x * 0.048 + 0.81 * noise.noise(0.017 * x, 0.006 * y, 12)
      const shear = noise.noise(grain * 0.66, height * 0.56, 2)
      const flake = noise.noise(grain * 2.4, height * 1.28, 17)
      const grit = noise.noise(x * 0.63, y * 0.48, 3.5)
      const channel = abs(shear + flake * 0.21 + grit * 0.112)
      const split = smoothstep(channel, 0, 0.127)
      const scale = exp(-(((channel - 0.164) / 0.058) ** 2))
      const fibre = noise.noise(grain * 5.1, height * 0.66, 4)
      const value = 109 + split * 92 + scale * 35 + fibre * 84 + grit * 82 + flake * 65
      const index = (y * size + x) * 4
      pixels.data[index] = value
      pixels.data[index + 1] = value * 0.96
      pixels.data[index + 2] = value * 0.89
      pixels.data[index + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
})
rind.wrapS = rind.wrapT = T.MirroredRepeatWrapping
rind.colorSpace = T.SRGBColorSpace
rind.anisotropy = 4
const bark = new T.MeshStandardMaterial({
  map: rind,
  bumpMap: rind,
  bumpScale: 0.009,
  roughness: 0.93,
  side: T.DoubleSide,
  vertexColors: true,
})
// Coals are buried in the knots and the lowest part of the split. Only
// these flecks keep their colour in shadow. The ridges in front occlude them.
bark.onBeforeCompile = (shader) => {
  shader.uniforms.second = clock
  shader.vertexShader =
    'attribute float coal; varying float heat;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n heat=coal;')
  shader.fragmentShader =
    'varying float heat; uniform float second;\n' +
    shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      float fire=heat*(.79+.12*sin(second*1.7+heat)+.09*cos(second*3.4-heat));
      totalEmissiveRadiance+=vec3(.74,.098,.021)*fire;
    `,
    )
}

// Coordinates are in thousandths of the spruce's height. A single mesh
// carries both the exposed grain and the broken branches around it.
class Branches {
  positions = []
  colors = []
  uv = []
  heat = []
  indices = []
  point(p, color, u, v, heat = 0) {
    this.positions.push(...p)
    this.colors.push(color.r, color.g, color.b)
    this.uv.push(u, v)
    this.heat.push(heat)
  }
  strip(rows, cols, sample) {
    const first = this.positions.length / 3
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        sample(row / rows, col / cols)
        if (!row || !col) continue
        const d = first + row * (cols + 1) + col
        const b = d - cols - 1
        this.indices.push(b - 1, b, d, d, d - 1, b - 1)
      }
    }
  }
  branch(path, width, base, tip, steps = 12) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    const { normals, binormals } = curve.computeFrenetFrames(steps, false)
    const start = new T.Color(base),
      end = new T.Color(tip)
    const count = width > 9 ? 12 : 7
    const grain = path[0][1] * 0.31 + width
    this.strip(steps, count, (t, u) => {
      const i = Math.round(t * steps),
        a = u * 2 * PI + t * 0.83
      const flute = sin(5 * a + grain + t * 2.44) + 0.49 * cos(3 * a + grain)
      const r = width * (0.022 + (1 - t) ** 0.81) * (1 + 0.114 * flute + 0.081 * cos(19 * t + grain))
      const p = curve
        .getPointAt(t)
        .addScaledVector(normals[i], r * cos(a))
        .addScaledVector(binormals[i], r * sin(a))
      const color = start
        .clone()
        .lerp(end, t * t)
        .multiplyScalar(0.83 + 0.23 * flute)
      this.point(p.toArray(), color, u * width * 0.014, t * 0.47)
    })
  }
  mesh(parent) {
    const geometry = new T.BufferGeometry()
    const positions = new T.Float32BufferAttribute(this.positions, 3)
    geometry.setAttribute('position', positions)
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setAttribute('coal', new T.Float32BufferAttribute(this.heat, 1))
    geometry.setIndex(this.indices)
    // Pull the cracks a little narrower on the out-breath. Nearby slivers
    // of wood move with the same grain, right down to their broken ends.
    const closed = positions.clone()
    for (let $_ = 0; $_ < positions.count; $_++) {
      const x = positions.getX($_),
        y = positions.getY($_),
        z = positions.getZ($_)
      const pull = exp(-((x / 89) ** 2 + ((y - 386) / 87) ** 2))
      const lid = exp(-(((abs(x) - 56) / 39) ** 2 + ((y - 556) / 31) ** 2))
      closed.setXYZ($_, x * (1 - 0.51 * pull), y + (410 - y) * pull * 0.54 - 10 * lid, z - 8 * pull + 6 * lid)
    }
    geometry.setAttribute('position', closed)
    geometry.computeVertexNormals()
    geometry.morphAttributes.position = [closed]
    geometry.morphAttributes.normal = [geometry.attributes.normal.clone()]
    geometry.setAttribute('position', positions)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, bark)
    parent.add(mesh)
    return mesh
  }
}

// A lightning scar opens down the grain. Build it as a depression in
// the wood itself, including two deep hollows around old branch knots.
function exposedWood(tree, seed) {
  const sapwood = new T.Color(0xdca87d)
  const ash = new T.Color(0xaba19a)
  const flute = (x, y) => noise.noise(x, y, seed)
  tree.strip(194, 116, (v, u) => {
    const y = 177 + 574 * v
    const span = 172 - 82 * v
    const x = (2 * u - 1) * span
    const grain = x + 24 * flute(x * 0.009, y * 0.007) + 5 * flute(x * 0.047, y * 0.019)
    const side = Math.tanh(0.064 * x)
    const grit = flute(0.16 * grain, 0.057 * y)
    const fracture = flute(0.067 * grain, 0.023 * y)
    const ridge = flute(grain * 0.038, y * 0.003)
    const split = x + 6 * sin((y - 365) * 0.044) + 8 * flute(3.1, y * 0.026)
    const splitY = (y - 391 + 0.139 * x) / 87
    const gap = hypot(split / (43 + 9 * splitY), splitY) + 0.22 * fracture + 0.145 * grit
    const height = y - 548 - side * 5 - 0.24 * (abs(x) - 58)
    const eye = hypot((abs(x) - 57) / 34, height / (20 + side * 3)) + 0.16 * fracture + 0.074 * grit
    const distance = Math.min(gap, eye)
    const socket = 1 - smoothstep(eye, 0.64, 1.52)
    const throat = 1 - smoothstep(gap, 0.67, 1.24)
    const lip = exp(-(((distance - 1.27) / 0.25) ** 2))
    const profile = sin(u * PI) ** 0.6 * smoothstep(v, 0, 0.24) * (1 - smoothstep(v, 0.71, 1))
    const crack = exp(-(((ridge + 0.18 * fracture + 0.043 * grit) / 0.064) ** 2))
    const splinter = 8 * ridge + 5 * fracture + 2 * grit - 5 * crack
    const z = (273 - 146 * v + splinter + 12 * lip - 22 * socket - 72 * throat) * profile
    const shade = 0.026 + (1 - 0.61 * crack) * smoothstep(distance, 0.68, 1.23)
    const color = ash
      .clone()
      .lerp(sapwood, 0.5 + 0.31 * ridge + 0.16 * fracture)
      .multiplyScalar(
        Math.max(0.014, shade * (0.87 + 0.67 * ridge + 0.54 * fracture + 0.37 * lip + grit * 0.34)),
      )
    const ember = hypot(abs(x) - 51, height - 1.4)
    const fire = (exp(-0.044 * ember * ember) * 2.5 + 0.285 * exp(-0.006 * ember * ember)) * socket
    const sparks = throat * exp(-((splitY + 0.29) ** 2) * 6) * Math.max(0, grit + 0.52 * fracture - 0.15) ** 2
    tree.point(
      [x, y, z],
      color,
      x * 0.0032 + 0.024 * ridge + 0.008 * fracture + seed * 0.11,
      y * 0.0031,
      fire + 0.24 * sparks,
    )
  })
}

// Torn roots at the margin of the exposed wood curve out into the
// boughs. Occasional slivers of bark bridge the opening at odd angles.
function roots(tree, seed) {
  for (const side of [-1, 1]) {
    for (let $_ = 0; $_ < 19; $_++) {
      const angle = $_ * 2.398 + side * seed
      const spread = cos(2.1 * angle)
      const y = 336 + 17 * $_ + 12 * spread
      const z = 225 - (y - 188) * 0.25
      const brow = 23 * exp(-(((y - 551) / 48) ** 2))
      const x = side * (96 - 0.068 * (y - 400) + 18 * sin(angle) + brow)
      const shift = side * (18 + spread * 18)
      const reach = 84 + 42 * cos(4.1 * angle)
      const knee = [x + shift, y - reach * 0.42, z - 11]
      tree.branch(
        [
          [x - side * 31, y + 42, z - 96],
          [x - side * 17, y + 25, z - 26 - brow],
          [x, y, z + 7 * spread],
          knee,
          [x + 1.46 * shift, y - reach * 0.74, z - 41],
          [x + shift * 2.9, y - reach, z - 111],
        ],
        7 + 5 * spread,
        0x956f50,
        0xffbf91,
        17,
      )
      tree.branch(
        [knee, [x + 1.6 * shift, y - reach * 0.59, z - 6], [x + 2.3 * shift, y - reach * 0.74, z - 39]],
        3.1 + spread,
        0x946448,
        0xa0765a,
      )
    }
    for (let $_ = 0; $_ < 24; $_++) {
      const t = $_ * 3.83 + side * seed
      const y = 376 + sin(t) * 77
      const x = side * (40 + 19 * cos(t))
      const z = 191 - (y - 376) * 0.21
      tree.branch(
        [
          [x + side * 22, y + 25, z - 35],
          [x + side * 9, y + 8, z + 6],
          [x, y, z + 8 * cos(3 * t)],
          [x - side * (4 + 10 * sin(2 * t)), y - 11 - 19 * cos(8 * t), z - 23],
        ],
        1.6 + 0.79 * sin(5 * t),
        0x44312a,
        0x93644a,
        8,
      )
    }
  }
}

function creature(pivot, h) {
  const tree = new Branches()
  exposedWood(tree, h)
  roots(tree, h)
  const trunk = tree.mesh(pivot)
  trunk.visible = false
  return (amount, t) => {
    trunk.visible = amount > 0
    if (!trunk.visible) return
    trunk.scale.set(h * 0.00082, h / 1000, (h * amount) / 1000)
    trunk.morphTargetInfluences[0] = 0.51 + 0.49 * sin(1.11 * t + 0.94 * sin(0.56 * t) + 0.08 * sin(4.9 * t))
  }
}

// Only the shoots alongside the split part. The trunk can follow the
// walker without spinning the star, tinsel and whole canopy in place.
function partBoughs(group, x, y, z, h) {
  const affected = []
  for (const mesh of group.children) {
    const matrices = mesh.instanceMatrix.array
    const parts = []
    for (let $_ = 0; $_ < mesh.count; $_++) {
      const index = $_ * 16 + 12
      const a = matrices[index],
        b = matrices[index + 1],
        c = matrices[index + 2]
      const v = (b - y) / h
      if (v <= 0.257 || v >= 0.688) continue
      const half = 0.076 - (v - 0.36) * 0.023 + 0.016 * sin(37 * v)
      const offset = h * smoothstep(v, 0.257, 0.32) * (1 - smoothstep(v, 0.57, 0.688))
      parts.push({
        index,
        a,
        b,
        c,
        u: (a - x) / h,
        w: (c - z) / h,
        half,
        offset,
        rise: v - 0.45,
        moved: false,
      })
    }
    if (parts.length) affected.push({ mesh, parts })
  }
  let last = 0,
    heading = 0
  return (amount, yaw) => {
    if (last === amount && abs(yaw - heading) < 0.0004) return
    last = amount
    heading = yaw
    const right = cos(yaw),
      forward = sin(yaw)
    for (const { mesh, parts } of affected) {
      const matrices = mesh.instanceMatrix.array
      let changed = false
      for (const part of parts) {
        const { index, a, b, c, u, w, half, offset, rise } = part
        const across = right * u - forward * w
        const front = forward * u + right * w
        const shift =
          amount *
          offset *
          smoothstep(front, 0.005, 0.092) *
          (1 - smoothstep(abs(across), half - 0.02, half + 0.065))
        if (!shift && !part.moved) continue
        part.moved = shift > 0
        changed = true
        const side = 0.023 * Math.tanh(across * 58)
        matrices[index] = a + shift * (right * side - forward * 0.147)
        matrices[index + 1] = b + shift * rise * 0.11
        matrices[index + 2] = c - shift * (forward * side + right * 0.147)
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true
    }
  }
}

export function treeCrown(x, y, z, h, build) {
  const pivot = new T.Group()
  pivot.position.set(x, y, z)
  scene.add(pivot)
  const tree = assembly(build)
  const stir = creature(pivot, h)
  trees.push({ pivot, tree, h, stir })
}

export function animateTrees() {
  for (const entry of trees) {
    const { x, y, z } = entry.pivot.position
    entry.part = partBoughs(entry.tree, x, y, z, entry.h)
    entry.yaw = 0
    entry.stir(1, 0)
  }
  let awake = true
  return (time, dt) => {
    const amount = mischief.value
    if (!amount && !awake) return
    for (const entry of trees) {
      const { pivot, h, stir, part } = entry
      const dx = camera.position.x - pivot.position.x,
        dz = camera.position.z - pivot.position.z
      const target = Math.atan2(dx, dz)
      if (!awake) entry.yaw = target
      if (amount === 1) entry.yaw = Math.atan2(sin(entry.yaw), cos(entry.yaw))
      const delta = target - entry.yaw
      entry.yaw += Math.atan2(sin(delta), cos(delta)) * (1 - Math.exp(-dt * 1.48))
      pivot.rotation.y = entry.yaw
      part(amount, entry.yaw)
      stir(amount, time + h)
    }
    awake = amount > 0
  }
}
