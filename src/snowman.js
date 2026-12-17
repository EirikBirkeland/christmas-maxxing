import { warm } from './illumination.js'
import { air } from './atmosphere.js'
import * as T from 'three'
import { V, PI, cos, sin, snow, put, noise, frost, block, ground, gold, canvasMap, wood } from './world.js'
import { wire, bead, sprig } from './christmasSpruce.js'

// Pack the snow by hand. Sample in Cartesian space so the seams close.
function snowBall(detail, roughness) {
  const shape = new T.SphereGeometry(1, detail, detail / 2)
  const points = shape.attributes.position
  for (let i = 0; i < points.count; i++) {
    const p = V().fromBufferAttribute(points, i)
    const n = (f) => noise.noise(p.x * f, p.y * f, p.z * f)
    p.multiplyScalar(1 + roughness * (0.086 * n(2) + 0.044 * n(4.5) + 0.022 * n(12) + 0.008 * n(34)))
    points.setXYZ(i, p.x, p.y, p.z)
  }
  shape.computeVertexNormals()
  return shape
}
const mound = snowBall(68, 0.73)
const puff = snowBall(14, 1.28)
export function powder(x, y, z, w, h, d, angle = 0) {
  put(puff, snow, frost, [x, y, z], [w, h, d], [0, angle, 0])
}

function turned(profile) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    54,
  )
}
const brim = turned([
  [0, -0.017],
  [0.305, -0.021],
  [0.358, -0.018],
  [0.367, -0.01],
  [0.37, 0],
  [0.368, 0.009],
  [0.359, 0.014],
  [0.28, 0.011],
  [0, 0.014],
])
const topHat = turned([
  [0.235, 0],
  [0.233, 0.035],
  [0.226, 0.121],
  [0.239, 0.276],
  [0.238, 0.289],
  [0.227, 0.296],
  [0, 0.299],
])
const silk = turned([
  [0.238, 0.019],
  [0.237, 0.028],
  [0.231, 0.086],
  [0.229, 0.093],
])
const root = turned([
  [0, -0.034],
  [0.034, -0.03],
  [0.052, -0.018],
  [0.053, 0.022],
  [0.047, 0.033],
  [0.05, 0.039],
  [0.041, 0.092],
  [0.038, 0.099],
  [0.04, 0.106],
  [0.026, 0.165],
  [0.023, 0.188],
  [0.022, 0.195],
  [0.018, 0.204],
  [0.019, 0.208],
  [0.009, 0.25],
  [0, 0.263],
])
// Fine rings have uneven, recessed edges across the circumference.
const rings = root.attributes.position
for (let i = 0; i < rings.count; i++) {
  const point = V().fromBufferAttribute(rings, i)
  const variation = noise.noise(point.x * 28, point.y * 81, point.z * 28)
  point.y += 0.004 * variation
  point.x *= 1 + 0.06 * variation
  point.z *= 1 + 0.06 * variation
  rings.setXYZ(i, point.x, point.y, point.z)
}
root.computeVertexNormals()
const coal = new T.IcosahedronGeometry(1, 1)
const pebble = new T.MeshStandardMaterial({ roughness: 0.31, flatShading: true })
const wool = new T.MeshStandardMaterial({ roughness: 0.97 })
const carrot = new T.MeshStandardMaterial({ color: 0xff6616, roughness: 0.74, emissive: 0x461201 })

// A carrot left out through several thaws. As the root slumps, the fine
// horizontal scars in its skin blacken first.
carrot.onBeforeCompile = (shader) => {
  shader.uniforms.rind = { value: air }
  shader.vertexShader =
    'varying vec3 root; uniform float mischief;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      vec3 transformed=position;
      float tip=smoothstep(-.01,.29,position.y)*mischief;
      transformed.xz*=1.-.31*tip;
      transformed.z+=.052*tip*tip;
      transformed.x-=.032*tip;
      root=position;
    `,
    )
  shader.fragmentShader =
    'varying vec3 root; uniform sampler2D rind;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec2 p=vec2(atan(root.x,root.z+.00001)*.159155,root.y);
      float mottle=texture2D(rind,p*vec2(1.,3.4)).r;
      float cut=texture2D(rind,p*vec2(2.,21.)+mottle*.041).r;
      float scar=smoothstep(.61,.79,cut);
      float skin=clamp(.44+.94*mottle+.56*cut-.6*scar,.29,1.);
      float tip=smoothstep(.14,.252,p.y);
      float decay=clamp(.05+.92*mottle+.55*cut-.32*tip-.66*scar,.09,1.);
      vec3 pigment=mix(vec3(mix(1.,skin,.47)),vec3(.29,.62,.69)*decay,mischief);
      diffuseColor.rgb*=pigment;
      outgoingLight*=pigment;
      outgoingLight.gb+=vec2(.011,.002)*mischief*decay;
      #include <opaque_fragment>
    `,
    )
}

// V-shaped stitches in two strands, alternating broad red fields and rows of
// cream snow roses. U follows the length of the scarf, including the tails.
const knit = canvasMap(1024, (ctx, n) => {
  const rows = 24,
    columns = 120
  ctx.scale(n / columns, n / rows)
  ctx.fillStyle = '#770918'
  ctx.fillRect(0, 0, columns, rows)
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const u = Math.abs((i % 24) - 12),
        v = Math.abs(j - 12)
      const diamond = u + v === 6 || (u === v && u < 5) || ((u === 0 || v === 0) && u + v < 6)
      const motif = diamond || v === 8 || v === 10 || (v === 9 && i % 2 === 0) || (u === 10 && v % 5 === 0)
      for (const side of [-1, 1]) {
        ctx.strokeStyle = motif ? (side < 0 ? '#fff2cd' : '#efc593') : side < 0 ? '#e41d2e' : '#b51024'
        ctx.lineWidth = 0.43
        ctx.beginPath()
        ctx.moveTo(i + 0.5 + side * 0.32, j - 0.05)
        ctx.lineTo(i + 0.5 + side * 0.107, j + 1.07)
        ctx.stroke()
      }
    }
})
knit.wrapS = T.RepeatWrapping
knit.colorSpace = T.SRGBColorSpace
knit.anisotropy = 8
const jacquard = new T.MeshStandardMaterial({
  map: knit,
  bumpMap: knit,
  bumpScale: 0.0018,
  side: T.DoubleSide,
})

function scarfPanel(columns, rows, map) {
  const points = [],
    uv = [],
    faces = []
  for (let i = 0; i <= columns; i++)
    for (let j = 0; j <= rows; j++) {
      const u = i / columns,
        v = j / rows
      const [x, y, z, s, t] = map(u, v)
      points.push(x, y, z)
      uv.push(s, t)
      if (!i || !j) continue
      const k = i * (rows + 1) + j
      faces.push(k - rows - 2, k - 1, k, k, k - rows - 1, k - rows - 2)
    }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  return shape
}
const muffler = scarfPanel(92, 24, (u, v) => {
  const a = 2 * PI * u - PI
  const radius = 0.32 - 0.018 * (2 * v - 1) ** 6 + 0.008 * sin(v * 5 * PI + a * 3) + 0.007 * cos(a * 7)
  const height = 1.259 + 0.155 * (v - 0.5) + 0.023 * sin(a + 0.4) - 0.012 * cos(3 * a + v)
  return [sin(a) * radius, height, cos(a) * radius, u, v]
})
function tail(u, v, layer) {
  const w = v - 0.5
  const a = 0.589 + 0.087 * sin(5 * u) + 0.444 * w + 0.31 * layer
  const drop = u * (layer ? 0.421 : 0.613) - 0.033 * w
  const height = 1.299 - drop
  const shoulder = 0.349 + 0.082 * Math.sin(Math.min(PI / 2, drop * 5.3))
  const lower = 0.43 + 0.083 * T.MathUtils.smoothstep(drop, 0.5, 0.736)
  const distance = (drop > 0.33 ? lower : shoulder) + 0.027 * (1 - layer) + 0.007 * sin(w * 13 + u * 6)
  return [sin(a) * distance, height, cos(a) * distance, 0.43 * u, v]
}

// The soot sinks into the snow. Bake the displaced surface and its normals
// once, then interpolate them with the rest of the Christmas transformation.
function winterHead(at, angle) {
  const radius = 0.306
  const head = snowBall(136, 0.73)
    .rotateY(4.56 - angle)
    .scale(radius, radius * 0.956, radius)
  const sunken = head.clone()
  const points = sunken.attributes.position
  const wear = []
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i)
    const front = T.MathUtils.smoothstep(z, 0.09, 0.17)
    const u = Math.abs(x) - 0.115
    const v = y - 0.06 - 0.26 * u + x * 0.036
    const dirt = noise.noise(x * 49, y * 49, 7) + 0.4 * noise.noise(x * 130, y * 130, 12)
    const socket = Math.exp(-((u / 0.062) ** 2 + (v / 0.043) ** 2))
    const brow = Math.exp(-((u / 0.084) ** 2 + ((v - 0.042) / 0.023) ** 2))
    const split = y + 0.13 - 3.17 * x * x - 0.095 * x - 0.004 * dirt
    const groove = Math.exp(-((split / 0.018) ** 2)) * (1 - T.MathUtils.smoothstep(Math.abs(x), 0.137, 0.206))
    const depth = (0.061 * socket + 0.029 * groove - 0.014 * brow) * (1 + 0.17 * dirt)
    points.setZ(i, z - front * depth)
    wear.push(front * (socket * 2.1 + groove * 1.18))
  }
  sunken.computeVertexNormals()
  head.setAttribute('sunken', points)
  head.setAttribute('sunkenNormal', sunken.attributes.normal)
  head.setAttribute('wear', new T.Float32BufferAttribute(wear, 1))

  const ice = snow.clone()
  const frostShader = snow.onBeforeCompile
  ice.onBeforeCompile = (shader) => {
    frostShader(shader)
    shader.vertexShader =
      `
      uniform float mischief;
      attribute vec3 sunken, sunkenNormal;
      attribute float wear;
      varying vec4 stain;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        objectNormal=mix(objectNormal,sunkenNormal,mischief);
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        vec3 transformed=mix(position,sunken,mischief);
        stain=vec4(position,wear);
      `,
        )
    shader.fragmentShader =
      'varying vec4 stain;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if(mischief>0. && stain.z>.08){
          vec2 p=stain.xy;
          float rough=grainSnow(p*53.)+.46*grainSnow(p*126.)-.73;
          float socket=clamp(stain.w*(1.1+.56*rough),0.,1.);
          float soot=smoothstep(.0,.64,stain.w+.15*rough);
          // Branched hairline fractures run from the two outermost coals.
          vec2 f=vec2(abs(p.x)-.14,p.y+.067-.095*p.x);
          float seam=f.y-1.25*f.x-.012*sin(p.x*88.)+.016*rough;
          float fork=f.y-.6*f.x+.026*sin(p.x*54.)+.012*rough;
          float crack=exp(-480.*abs(seam))+.54*exp(-640.*abs(fork));
          crack*=smoothstep(-.02,.015,f.x)*(1.-smoothstep(.066,.124,f.x));
          float shade=smoothstep(.08,.17,stain.z)*mischief;
          // A wet film over the face softens the loose powder's hard glints.
          outgoingLight/=1.+shade*3.8*outgoingLight;
          outgoingLight*=mix(vec3(1.),vec3(.66,.76,.88),shade*soot);
          outgoingLight*=1.-shade*min(.986,.965*socket+.82*crack);
        }
        #include <opaque_fragment>
      `,
      )
  }
  put(head, ice, 0xfffaff, at(0, 1.52, 0), [1, 1, 1], [0, angle, 0])
}

function coals(at, angle) {
  const stone = pebble.clone()
  const offsets = []
  const rocks = coal.clone()
  function add(u, v, w, radius, depth, shift, spark) {
    const rotation = new T.Euler(u * 66, angle, v * 32)
    const scale = V(radius * 1.05, radius, radius * 0.8)
    const drift = V(-depth * sin(angle), shift, -depth * cos(angle))
      .applyQuaternion(new T.Quaternion().setFromEuler(rotation).invert())
      .divide(scale)
    offsets.push(...drift.toArray(), spark)
    put(rocks, stone, 0x21191c, at(u, v, w), scale.toArray(), rotation.toArray())
  }
  for (const side of [-1, 1]) add(side * 0.115, 1.58, 0.276, 0.037, 0.043, -0.004 * side, 1)
  for (let i = -3; i <= 3; i++) {
    add(
      0.047 * i,
      1.39 + 0.007 * i * i,
      0.279 - 0.003 * i * i,
      0.017 + 0.001 * sin(i * 3),
      0.016,
      0.0045 * i + 0.003 * cos(i * 3),
      0,
    )
  }
  rocks.setAttribute('drift', new T.InstancedBufferAttribute(new Float32Array(offsets), 4))
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute vec4 drift;
      uniform float mischief;
      varying vec4 coalPoint;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position+mischief*drift.xyz;
      coalPoint=vec4(mat3(instanceMatrix)*position,drift.w);
    `,
      )
    shader.fragmentShader =
      'varying vec4 coalPoint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        outgoingLight*=1.-.86*mischief;
        if(coalPoint.w>.5 && mischief>0.){
          vec3 ray=normalize(mat3(viewMatrix)*coalPoint.xyz);
          // Measure against the actual sightline, including at the frame edges.
          vec3 sight=normalize(vViewPosition);
          vec3 glint=normalize(sight+vec3(-.055,.085,0.));
          float d=length((ray-glint)*vec3(1.14,.92,1.));
          float spark=1.56*exp(-95.*d*d)+.086*exp(-10.*d*d);
          spark*=.68+.32*smoothstep(-.12,.11,normal.y);
          outgoingLight+=mischief*vec3(1.,.35,.13)*spark;
        }
        #include <opaque_fragment>
      `,
      )
  }
}

export function snowman(x, z) {
  const y = ground(x, z)
  const angle = 0.379
  const at = (u, v, w) => [x + u * cos(angle) + w * sin(angle), y + v, z - u * sin(angle) + w * cos(angle)]
  const center = at(0, 0, 0)
  for (const [level, radius] of [
    [0.376, 0.529],
    [0.977, 0.399],
  ]) {
    put(mound, snow, 0xfffaff, at(0, level, 0), [radius, radius * 0.956, radius], [0, level * 3, 0])
  }
  for (let i = 0; i < 15; i++) {
    const t = i * 2.4
    powder(...at(0.362 * cos(t), 0.024, 0.362 * sin(t)), 0.198, 0.096 + 0.04 * sin(i * 0.8), 0.15)
  }
  function charcoal(u, v, w, r) {
    put(coal, pebble, 0x21191c, at(u, v, w), [r * 1.05, r, r * 0.8], [u * 66, angle, v * 32])
  }
  for (const side of [-1, 1]) {
    const twig = (u, v, w) => at(side * u, v + (side < 0 ? 0.091 : 0) * (u - 0.3), w)
    const limb = [
      [0.261, 0.996, 0.012],
      [0.42, 1.035, 0.051],
      [0.573, 1.067, 0.029],
      [0.693, 1.126, 0.05],
      [0.844, 1.158, 0.069],
      [0.97, 1.232, 0.054],
    ]
    function branch(points, r) {
      for (let i = 1; i < points.length; i++) {
        const tip = twig(...points[i])
        const radius = r * (1 - (0.66 * (i - 1)) / points.length)
        wire(twig(...points[i - 1]), tip, radius, 0x643721, wood)
        bead(...tip, radius, 0x754628, wood)
      }
    }
    branch(limb, 0.028)
    branch([limb[3], [0.726, 1.245, 0.057], [0.703, 1.346, 0.063], [0.741, 1.393, 0.081]], 0.013)
    branch([limb[4], [0.89, 1.11, 0.103], [0.943, 1.13, 0.112]], 0.009)
    branch([limb[2], [0.598, 1.162, -0.029], [0.642, 1.192, -0.06]], 0.011)
    branch([limb[5], [1.038, 1.24, 0.073]], 0.007)
    for (let i = 0; i < 5; i++)
      powder(...twig(0.406 + i * 0.041, 1.059 + i * 0.01, 0.043), 0.033, 0.013, 0.018, angle)
  }
  winterHead(at, angle)
  coals(at, angle)
  for (const v of [0.822, 0.991, 1.143])
    charcoal(0, v, Math.sqrt(0.399 ** 2 - ((v - 0.977) / 0.956) ** 2), 0.039)
  put(root, carrot, 0xffffff, at(0, 1.49, 0.287), [1, 1, 1], [1.435, angle - 0.28, 0, 'YXZ'])
  put(muffler, jacquard, 0xffffff, center, [1, 1, 1], [0, angle, 0])
  for (const layer of [0, 1]) {
    const drape = scarfPanel(39, 17, (u, v) => tail(u, v, layer))
    put(drape, jacquard, 0xffffff, center, [1, 1, 1], [0, angle, 0])
    for (let i = 0; i < 22; i++) {
      const [u, v, w] = tail(1, i / 21, layer)
      wire(
        at(u, v, w),
        at(u + 0.008 * sin(i), v - 0.049 - 0.011 * cos(i * 4), w + 0.021),
        0.0037,
        i % 4 ? 0xc70f22 : 0xfddfa2,
      )
    }
  }
  const tilt = new T.Quaternion().setFromEuler(new T.Euler(-0.032, angle, 0.083, 'YXZ'))
  const hat = (u, v, w) =>
    V(u, v, w)
      .applyQuaternion(tilt)
      .add(V(...at(0, 1.754, 0)))
      .toArray()
  put(brim, wool, 0x201e25, hat(0, 0, 0), [1, 1, 1], tilt)
  put(topHat, wool, 0x24222a, hat(0, 0, 0), [1, 1, 1], tilt)
  put(silk, wool, 0xcb0e24, hat(0, 0, 0), [1, 1, 1], tilt)
  for (const v of [0.021, 0.09]) {
    const edge = v < 0.05 ? 0.238 : 0.232
    put(
      turned([
        [edge, v],
        [edge, v + 0.005],
      ]),
      gold,
      0xffc368,
      hat(0, 0, 0),
      [1, 1, 1],
      tilt,
    )
  }
  put(mound, snow, frost, hat(0, 0.296, 0), [0.232, 0.047, 0.233], tilt)
  for (let i = 0; i < 10; i++) {
    const a = i * 0.27 + 1.64
    powder(...hat(0.292 * sin(a), 0.013, 0.292 * cos(a)), 0.092, 0.02 + 0.015 * sin(i), 0.064, angle + a)
  }
  for (let i = 0; i < 6; i++) {
    sprig(
      hat(0.168, 0.046, 0.173),
      hat(0.184 + 0.068 * sin(i), 0.12 + 0.078 * cos(i), 0.158 + 0.056 * cos(i * 3)),
      0.043,
      0x286633,
      i,
    )
    bead(
      ...hat(0.175 + 0.027 * cos(i), 0.065 + 0.019 * sin(i), 0.213 + 0.012 * sin(i)),
      0.018,
      0xbc1125,
      gold,
    )
  }
  warm(...at(0, 1.43, 0.48), 0.82, 0.46)
  block(x, z, 0.87, 0.87)
}
