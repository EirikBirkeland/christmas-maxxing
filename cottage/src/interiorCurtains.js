import * as T from 'three'
import { canvasMap, PI, sin, cos } from './world.js'

// The check runs through the folds. The small gold stripes are yarn in
// the cloth, not bands along the projected width of the window.
const twill = canvasMap(1024, (ctx, size) => {
  ctx.fillStyle = '#9a1829'
  ctx.fillRect(0, 0, size, size)
  for (const vertical of [true, false]) {
    function stripe(at, width, color) {
      ctx.fillStyle = color
      if (vertical) ctx.fillRect(at, 0, width, size)
      else ctx.fillRect(0, at, size, width)
    }
    const repeat = vertical ? 256 : 64
    for (let i = 0; i < size; i += repeat) {
      stripe(i + repeat * 0.08, repeat * 0.42, '#1c192b84')
      stripe(i + repeat * 0.21, repeat * 0.17, '#16383677')
      stripe(i + repeat * 0.27, repeat * 0.03, '#efba68ad')
      stripe(i + repeat * 0.64, repeat * 0.17, '#ffdbb576')
      stripe(i + repeat * 0.67, repeat * 0.045, '#771629cd')
      stripe(i + repeat * 0.861, repeat * 0.026, '#ffdaa4de')
    }
    for (let i = 0; i < size; i += 3) stripe(i, 1, '#fff0c723')
  }
  for (const x of [0, 979]) {
    ctx.fillStyle = '#6a1728'
    ctx.fillRect(x, 0, 45, size)
    ctx.fillStyle = '#cfa374'
    ctx.fillRect(x + 6, 0, 3, size)
    ctx.fillRect(x + 36, 0, 3, size)
    for (let y = 3; y < size; y += 8) {
      ctx.beginPath()
      ctx.moveTo(x + 22, y - 3)
      ctx.lineTo(x + 33, y)
      ctx.lineTo(x + 22, y + 3)
      ctx.lineTo(x + 12, y)
      ctx.fill()
    }
  }
})
twill.colorSpace = T.SRGBColorSpace
twill.anisotropy = 8
export const linen = new T.MeshStandardMaterial({
  map: twill,
  bumpMap: twill,
  bumpScale: 0.00038,
  side: T.DoubleSide,
  roughness: 0.94,
  vertexColors: true,
})
function curtain(sign) {
  const geometry = new T.PlaneGeometry(1, 1, 92, 56)
  const position = geometry.attributes.position
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + 0.5,
      v = position.getY(i) + 0.5
    const tie = Math.exp(-((v - 0.36) ** 2) / 0.016)
    const spread = 0.35 + 0.094 * v - 0.215 * tie
    const ripple = sin(7 * u + sign * 2.3 * v) + 0.45 * cos(15 * u - v * 4)
    const phase = PI * (10 * u + 0.21 * v + 0.18 * ripple)
    const fold = sin(phase) + 0.18 * sin(2 * phase + 0.8)
    const arc = 0.12 * sin(v * PI) * (1 - tie)
    const depth = 0.26 + 0.055 * sin(PI * v) + fold * 0.044 * (1 - 0.69 * tie)
    const edge = 0.17 - u * spread + 0.006 * sin(8 * v + sign) - 0.012 * (1 - v)
    const hem = 0.007 * cos(phase + 0.5) + 0.006 * sin(4 * u + sign)
    position.setXYZ(i, sign * edge, v + hem * (1 - v) - arc * u * u * 0.3, -depth)
    const occlusion = 0.81 + 0.18 * fold - 0.12 * tie
    colors.push(occlusion, occlusion, occlusion)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
export const folds = [curtain(-1), curtain(1)]
