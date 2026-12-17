import { reindex } from './detail.js'
import { clock } from './spell.js'
import { air } from './atmosphere.js'
import { warm } from './illumination.js'
import * as T from 'three'
import { V, PI, sin, cos, put, orb, gold, canvasMap } from './world.js'

// Each fir tip has a central shoot and radial ranks of smaller needles.
const needles = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.84 })
const shoot = new T.BufferGeometry()
const vertices = [],
  colors = []
for (let i = 0; i < 56; i++) {
  const t = i / 56,
    a = i * 2.4,
    width = 1 - t * 0.74,
    radius = width * (0.7 + 0.52 * sin(23 * a))
  for (const side of [-1, 1]) {
    vertices.push(
      0.05 * cos(a) + 0.24 * side * width * sin(a),
      t * 0.84,
      0.05 * sin(a) - 0.24 * side * width * cos(a),
    )
    colors.push(0.39, 0.47, 0.43)
  }
  vertices.push(radius * cos(a), t * 0.84 + 0.29 * width + 0.15, radius * sin(a))
  colors.push(1.1, 1.15, 0.97)
}
shoot.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
shoot.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
shoot.computeVertexNormals()
const sparse = []
for (let vertex = 0; vertex < shoot.attributes.position.count; vertex += 12) {
  sparse.push(vertex, vertex + 1, vertex + 2)
}
reindex(shoot, sparse)
export function sprig(a, b, r, tint) {
  const direction = V(...b).sub(V(...a))
  put(
    shoot,
    needles,
    tint,
    a,
    [r, direction.length(), r],
    new T.Quaternion().setFromUnitVectors(V(0, 1, 0), direction.normalize()),
  )
}

// Folded velvet with contrasting woven selvedges and fishtail ends.
const ribbon = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.46 })
function ribbonMesh() {
  const mesh = new T.BufferGeometry(),
    points = [],
    tints = [],
    faces = []
  const across = [-1, -0.92, -0.5, 0, 0.5, 0.92, 1]
  function strip(position) {
    const start = points.length / 3,
      n = across.length
    for (let i = 0; i <= 24; i++) {
      across.forEach((u, j) => {
        points.push(...position(i / 24, u))
        tints.push(...new T.Color(Math.abs(u) === 1 ? 0xffd67a : 0xc11225).toArray())
        if (i && j) {
          const k = start + i * n + j
          faces.push(k - n - 1, k - n, k, k, k - 1, k - n - 1)
        }
      })
    }
  }
  for (const s of [-1, 1]) {
    strip((t, u) => {
      const a = t * PI * 2,
        q = 1 - cos(a)
      return [
        s * (0.25 * q + 0.03 + 0.023 * u * q),
        0.066 * q + u * (0.05 + 0.071 * q),
        0.13 * sin(a) + 0.02 * cos(6 * u),
      ]
    })
    strip((t, u) => {
      const f = t * (1 + 0.11 * Math.abs(u))
      return [
        s * (0.23 * f + 0.1 * u + 0.033 * sin(f * 7)),
        -0.58 * f + 0.033 * u,
        -0.05 + 0.045 * sin(f * 9 + s) + 0.018 * cos(5 * u),
      ]
    })
  }
  mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  return mesh
}
const velvet = ribbonMesh()
export function bow(x, y, z, size, a = 0) {
  put(velvet, ribbon, 0xffffff, [x, y, z], [size, size, size], [0, a, 0])
  orb(x, y, z, 0.115 * size, 0xe2a040, gold)
}

// Oiled paper stars, alternating warm and dark folds around a glowing core.
const folded = new T.BufferGeometry(),
  folds = [],
  facets = [],
  paperUv = []
for (let i = 0; i < 16; i++) {
  function tip(j) {
    const angle = (j * PI) / 8,
      r = j % 2 ? 0.34 : j % 4 ? 0.77 : 1
    return [sin(angle) * r, cos(angle) * r, 0]
  }
  for (const side of [-1, 1]) {
    folds.push(0, 0, side * 0.285, ...tip(i), ...tip(i + 1))
    for (const [x, y] of [[0, 0], tip(i), tip(i + 1)]) paperUv.push(0.5 + x * 0.5, 0.5 + y * 0.5)
    facets.push(1.7, 1.5, 0.84)
    const color = new T.Color(i % 2 ? 0xffab34 : 0xffed9f)
    facets.push(...color.toArray(), ...color.toArray())
  }
}
folded.setAttribute('position', new T.Float32BufferAttribute(folds, 3))
folded.setAttribute('color', new T.Float32BufferAttribute(facets, 3))
folded.setAttribute('uv', new T.Float32BufferAttribute(paperUv, 2))
// Pinpricks punched into the paper transmit the light from a lamp inside.
// Spread the motif over the entire star so it stays continuous across folds.
const pierced = canvasMap(512, (ctx, n) => {
  ctx.fillStyle = '#e3cfad'
  ctx.fillRect(0, 0, n, n)
  ctx.translate(n / 2, n / 2)
  const dot = (x, y, r) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 8; i++) {
    ctx.save()
    ctx.scale(i % 2 ? 0.77 : 1, 1)
    ctx.strokeStyle = '#bd864c'
    ctx.lineWidth = 2
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(53, side * 21)
      ctx.lineTo(212, side * 3)
      ctx.stroke()
      ctx.fillStyle = '#fff'
      for (let j = 0; j < 9; j++) dot(65 + 17 * j, (15 - 1.39 * j) * side, 3.7 - 0.23 * j)
    }
    ctx.fillStyle = '#fff'
    for (let j = 0; j < 4; j++) dot(86 + 27 * j, 0, 4.6 - j * 0.55)
    ctx.restore()
    ctx.rotate(PI / 4)
  }
  ctx.strokeStyle = '#bd864c'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, PI * 2)
  ctx.stroke()
  for (let i = 0; i < 16; i++) {
    ctx.rotate(PI / 8)
    dot(i % 2 ? 30 : 43, 0, i % 2 ? 3 : 5)
  }
})
pierced.colorSpace = T.SRGBColorSpace
pierced.anisotropy = 8
const paper = new T.MeshBasicMaterial({
  map: pierced,
  vertexColors: true,
  side: T.DoubleSide,
  toneMapped: false,
})

export function star(x, y, z, r, a = 0) {
  put(folded, paper, 0xffffff, [x, y, z], [r, r, r], [0, a, 0])
  for (const side of [-1, 1])
    warm(x + sin(a) * r * 0.31 * side, y, z + cos(a) * r * 0.31 * side, r * 1.7, 0.54)
}

// Snowflake block print in the red channel. Warm foil and paper are mixed
// independently of the parcel tint so the pattern reads even on dark green.
const print = canvasMap(512, (ctx, n) => {
  ctx.fillStyle = '#161616'
  ctx.fillRect(0, 0, n, n)
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#f2f2f2'
  ctx.lineWidth = 2.7
  ctx.lineCap = 'round'
  for (let row = 0; row < 6; row++)
    for (let col = 0; col < 6; col++) {
      ctx.save()
      ctx.translate(((col + 0.5) * n) / 6, ((row + 0.5) * n) / 6)
      if ((col + row) % 2) {
        ctx.beginPath()
        ctx.moveTo(0, 15)
        ctx.bezierCurveTo(-35, -8, -10, -20, 0, -9)
        ctx.bezierCurveTo(10, -20, 35, -8, 0, 15)
        ctx.fill()
      } else {
        for (let i = 0; i < 6; i++) {
          ctx.rotate(PI / 3)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(0, -28)
          ctx.moveTo(-8, -22)
          ctx.lineTo(0, -14)
          ctx.lineTo(8, -22)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(0, -34, 2, 0, 2 * PI)
          ctx.fill()
        }
      }
      ctx.restore()
    }
})
print.anisotropy = 8
export const wrapping = new T.MeshStandardMaterial({ map: print, roughness: 0.61 })
export const lid = new T.MeshStandardMaterial({ roughness: 0.47 })
// Thin splits under tension in a few of the parcels. The paper lifts at
// different times, briefly showing a little light from inside the package.
wrapping.onBeforeCompile = (shader) => {
  shader.uniforms.parcelTime = clock
  shader.uniforms.fibre = { value: air }
  shader.vertexShader =
    'varying float parcel;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float key=dot(instanceMatrix[3].xyz,vec3(12.31,6.1,3.42))+normal.x*5.31+normal.z*1.83;
      parcel=abs(normal.y)>.5?0.:fract(sin(key)*2731.6);`,
    )
  shader.fragmentShader =
    'varying float parcel; uniform float parcelTime; uniform sampler2D fibre;\n' +
    shader.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float stamp=texture2D(map,vMapUv).r;
      vec3 foil=diffuseColor.g>.55?vec3(.63,.16,.035):vec3(.95,.57,.21);
      diffuseColor.rgb=mix(diffuseColor.rgb,foil,stamp*.62);
      if(mischief>0. && parcel>.57){
        float side=parcel>.785?1.:-1.;
        float seed=fract(parcel*31.);
        float strain=smoothstep(.31,.98,sin(parcelTime*1.33+seed*23.)+.24*sin(parcelTime*2.78));
        float y=(vMapUv.y-.47+.2*(seed-.5))/(.17+.12*seed);
        float x=side*(vMapUv.x-.5)-.255-.069*y-.038*y*y;
        float nick=texture2D(fibre,vec2(seed,y*.23)).r-.5;
        float rough=texture2D(fibre,vMapUv*4.).r-.5;
        float edge=x+.058*nick+.015*rough;
        float taper=max(0.,1.-y*y);
        float width=(.007+.019*strain)*taper;
        float dist=abs(edge)-width;
        float aa=clamp(fwidth(dist),.002,.04);
        float tear=(1.-smoothstep(-aa,aa,dist))*smoothstep(0.,.23,taper)*mischief;
        float fold=(1.-smoothstep(0.,.042,abs(dist)))*taper;
        vec3 paper=diffuseColor.rgb*(1.-.75*fold);
        paper+=vec3(.66,.46,.29)*fold*fold*(.7+rough)*step(0.,edge);
        diffuseColor.rgb=mix(diffuseColor.rgb,paper,mischief);
        diffuseColor.rgb*=1.-tear;
        float under=1.-smoothstep(0.,.37,abs(y-.31+.53*strain));
        totalEmissiveRadiance+=vec3(.52,.107,.029)*strain*under*tear;
      }`,
    )
}

const tag = canvasMap(256, (ctx, n) => {
  ctx.fillStyle = '#fff4c8'
  ctx.fillRect(0, 0, n, n)
  ctx.strokeStyle = '#b85327'
  ctx.lineWidth = 4
  ctx.strokeRect(9, 12, 238, 232)
  ctx.fillStyle = '#901824'
  ctx.textAlign = 'center'
  ctx.scale(1, 1.72)
  ctx.font = 'italic 60px Georgia,serif'
  ctx.fillText('God jul', 136, 91)
  ctx.beginPath()
  ctx.arc(32, 73, 8, 0, 2 * PI)
  ctx.fill()
})
tag.colorSpace = T.SRGBColorSpace
tag.anisotropy = 8
export const label = new T.PlaneGeometry()
export const stock = new T.MeshStandardMaterial({ map: tag })
