// Silvered glass, painted snow roses and folded Norwegian paper baskets.
import { lighter } from './detail.js'
import * as T from 'three'
import { PI, sin, cos, put, orb, gold, canvasMap } from './world.js'

function rose(ctx, x, y, r, ink) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = ink
  for (let i = 0; i < 8; i++) {
    ctx.rotate(PI / 4)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0.185 * r, 0.44 * r)
    ctx.lineTo(0, r)
    ctx.lineTo(-0.185 * r, 0.44 * r)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0.28 * r, 0.67 * r, 0.055 * r, 0, PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

const garnet = '#bc0d1e',
  honey = '#f4b144',
  champagne = '#fff1bb'
const coats = [garnet, '#941728', honey, champagne]
const gilt = canvasMap(1024, (ctx, n) => {
  coats.forEach((base, row) => {
    ctx.save()
    ctx.translate(0, row * 256 + 128)
    ctx.fillStyle = base
    ctx.fillRect(0, -128, n, 256)
    const contrast = row === 2 ? garnet : honey
    ctx.scale(1, 0.5)
    for (const side of [-1, 1]) {
      ctx.fillStyle = contrast
      ctx.fillRect(0, side * 71 - 2, n, 4)
      ctx.fillRect(0, side * 80 - 1, n, 2)
      ctx.fillRect(0, side * 163 - 3, n, 6)
      for (let x = 0; x < n; x += 16) {
        ctx.beginPath()
        ctx.ellipse(x, side * 93, 3, 4, 0, 0, PI * 2)
        ctx.fill()
      }
    }
    if (row === 1 || row === 2) {
      ctx.fillStyle = row === 1 ? honey : '#8e271f'
      ctx.fillRect(0, -24, n, 48)
      for (let x = 0; x < n; x += 64) {
        rose(ctx, x, 0, 19, row === 1 ? garnet : champagne)
        for (const side of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(x, side * 23)
          ctx.bezierCurveTo(x + 22, side * 88, x + 42, side * 88, x + 64, side * 23)
          ctx.strokeStyle = contrast
          ctx.lineWidth = 3
          ctx.stroke()
        }
      }
    } else {
      for (let x = 0; x < n; x += 128) {
        rose(ctx, x, 0, 58, row === 0 ? champagne : garnet)
        rose(ctx, x + 64, 0, 19, honey)
      }
    }
    ctx.restore()
  })
})
gilt.colorSpace = T.SRGBColorSpace
gilt.anisotropy = 8
const silvered = new T.MeshStandardMaterial({
  map: gilt,
  metalness: 0.48,
  roughness: 0.112,
  bumpMap: gilt,
  bumpScale: 0.00013,
})

// Glass profiles share a single page of decoration. V runs from base to cap.
function blownGlass(row, segments, rings) {
  const profile = []
  for (let i = 0; i <= rings; i++) {
    const angle = (PI * i) / rings
    let width = sin(angle)
    if (row === 1) width *= 0.83 + 0.17 * cos(4 * angle)
    if (row === 2) width *= 0.9 - 0.14 * cos(3 * angle)
    profile.push(new T.Vector2(width, -cos(angle)))
  }
  const shape = new T.LatheGeometry(profile, segments)
  const uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, (3 - row + 0.025 + 0.95 * uv.getY(i)) / 4)
  return shape
}
const forms = coats.map(($_, i) => lighter(blownGlass(i, 24, 14), blownGlass(i, 10, 7)))
const crown = new T.LatheGeometry(
  [
    [0.31, 0.924],
    [0.29, 1.03],
    [0.34, 1.05],
    [0.34, 1.1],
    [0.16, 1.15],
    [0, 1.15],
  ].map(([r, y]) => new T.Vector2(r, y)),
  18,
)
for (let i = 0; i < crown.attributes.position.count; i += 6) {
  crown.attributes.position.setY(i, i % 12 === 0 ? 0.86 : 0.97)
}
crown.computeVertexNormals()
const hook = new T.TorusGeometry(0.161, 0.025, 4, 12)
export function bauble(x, y, z, r, color, elongated = false) {
  const row = color === 0xbc1020 ? 0 : color === 0x970817 ? 1 : color === 0xfdb93d ? 2 : 3
  const h = r * (elongated ? 1.56 : 1)
  const angle = x * 8 + z * 10
  put(forms[row], silvered, 0xffffff, [x, y, z], [r, h, r], [0, angle, 0])
  put(crown, gold, 0xeec16b, [x, y, z], [r, h, r], [0, angle, 0])
  put(hook, gold, 0xffce70, [x, y + h * 1.24, z], [r, r, r], [0, angle, 0])
  if (elongated) orb(x, y - h, z, 0.18 * r, 0xe5bb6a, gold, r * 0.28)
}

// The paper handles are bent over the supporting twig. Flat woven strips
// alternate over and under each other in the square portion of the heart.
const woven = canvasMap(256, (ctx, n) => {
  ctx.fillStyle = garnet
  ctx.fillRect(0, 0, n, n)
  ctx.fillStyle = '#fff8d6'
  ctx.fillRect(n / 2, 0, n / 2, n)
  ctx.translate(n / 2, n * 0.96)
  ctx.rotate(-PI / 4)
  const unit = (n * 0.61) / 4
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#fff8d6' : garnet
      ctx.fillRect(i * unit, (-j - 1) * unit, unit + 1, unit + 1)
      ctx.fillStyle = '#4122134a'
      ctx.fillRect(i * unit, (-j - 1) * unit, unit, 2)
    }
})
woven.colorSpace = T.SRGBColorSpace
woven.anisotropy = 8
const paper = new T.MeshStandardMaterial({ map: woven, roughness: 0.81, side: T.DoubleSide })
const shape = new T.Shape()
shape.moveTo(0, -1)
shape.lineTo(0.82, -0.18)
shape.bezierCurveTo(1.48, 0.47, 0.55, 1.37, 0, 0.72)
shape.bezierCurveTo(-0.55, 1.37, -1.48, 0.47, -0.82, -0.18)
shape.closePath()
const heart = new T.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false, curveSegments: 10 })
const uv = heart.attributes.uv
for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + 0.465 * uv.getX(i), 0.5 + 0.465 * uv.getY(i))
const loop = new T.TorusGeometry(0.51, 0.047, 4, 16, PI)
export function basket(x, y, z, size, a) {
  put(heart, paper, 0xffffff, [x, y, z], [size, size, size], [0, a, 0])
  put(loop, gold, 0xedc566, [x, y + size * 0.89, z], [size, size, size], [0, a, 0])
}

// Pine cones have offset, overlapping scales. One shared mesh keeps these
// small botanical details to one draw per pass.
function pineCone() {
  const points = [],
    tint = []
  for (let i = 0; i < 68; i++) {
    const t = i / 68,
      a = i * 2.4,
      r = (0.48 + 0.55 * sin(PI * (t + 0.1))) * (0.98 - t * 0.35)
    const vertex = (da, dy, distance, shade) => {
      points.push(r * distance * cos(a + da), 1.18 - 2.14 * t - dy, r * distance * sin(a + da))
      tint.push(shade, shade * 0.78, shade * 0.57)
    }
    for (const side of [-1, 1]) {
      vertex(0, 0, 0.24, 0.23)
      vertex(side * 0.36, 0.34, 0.94, 0.63)
      vertex(0, 0.47, 1.1, 1.28)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  shape.computeVertexNormals()
  return shape
}
const cone = pineCone()
const scale = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true })
export function pinecone(x, y, z, r, a) {
  put(cone, scale, 0xbf8757, [x, y, z], [r, r, r], [-0.54, a, 0.53 * sin(x * 11 + y * 6), 'YXZ'])
}

const orange = canvasMap(256, (ctx, n) => {
  ctx.translate(n / 2, n / 2)
  ctx.fillStyle = '#b64b15'
  ctx.fillRect(-128, -128, n, n)
  ctx.fillStyle = '#ffd078'
  ctx.beginPath()
  ctx.arc(0, 0, 116, 0, 2 * PI)
  ctx.fill()
  for (let i = 0; i < 11; i++) {
    ctx.rotate((PI * 2) / 11)
    ctx.fillStyle = i % 2 ? '#ff9621' : '#f38116'
    ctx.beginPath()
    ctx.moveTo(12, 2)
    ctx.arc(0, 0, 106, 0.025, 0.54)
    ctx.fill()
    for (let j = 0; j < 40; j++) {
      ctx.rotate(0.013)
      ctx.strokeStyle = j % 2 ? '#ffed9799' : '#c3572877'
      ctx.beginPath()
      ctx.moveTo(35 + sin(i * j) * 20, 0)
      ctx.lineTo(94 + sin(j * 2) * 10, 0)
      ctx.stroke()
    }
    ctx.rotate(-40 * 0.013)
  }
})
orange.colorSpace = T.SRGBColorSpace
const rind = new T.MeshStandardMaterial({ map: orange, side: T.DoubleSide })
const slice = new T.CircleGeometry(1, 28)
export function citrus(x, y, z, r, a) {
  put(slice, rind, 0xffffff, [x, y, z], [r, r, r], [-0.3, a + 0.21 * sin(y * 7), 0, 'YXZ'])
}
