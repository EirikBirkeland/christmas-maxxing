import * as T from 'three'
import { put, canvasMap, PI, wood, sin, cos } from './world.js'

// Keep variation in the furnishings independent of tree and garden placement.
let seed = 1786
export function variation(min, max) {
  seed = (seed * 48271) % 2147483647
  return min + ((max - min) * seed) / 2147483647
}

export function turned(profile, facets = 28) {
  return new T.LatheGeometry(
    profile.map(([radius, height]) => new T.Vector2(radius, height)),
    facets,
  )
}

// A little contact shade where small objects meet a horizontal surface.
// The feathered edge avoids drawing a dark outline on pale tabletops.
const shadow = canvasMap(128, (ctx) => {
  const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  falloff.addColorStop(0, 'rgba(0,0,0,.81)')
  falloff.addColorStop(0.48, 'rgba(0,0,0,.57)')
  falloff.addColorStop(0.76, 'rgba(0,0,0,.19)')
  falloff.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 128, 128)
})
const shade = new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false, opacity: 0.72 })
const plane = new T.PlaneGeometry()
export function contact(x, y, z, w, d = w, a = 0) {
  put(plane, shade, 0, [x, y + 0.0006, z], [w, d, 1], [-PI / 2, a, 0, 'YXZ'])
}

const leg = turned(
  [
    [0, 0],
    [0.83, 0],
    [0.97, 0.038],
    [0.97, 0.082],
    [0.81, 0.097],
    [0.77, 0.14],
    [0.58, 0.16],
    [0.52, 0.22],
    [0.74, 0.31],
    [0.94, 0.51],
    [0.94, 0.53],
    [0.83, 0.55],
    [0.86, 0.578],
    [0.96, 0.58],
    [1, 0.611],
    [0.93, 0.64],
    [0.75, 0.658],
    [0.86, 0.676],
    [1, 0.7],
    [0.95, 0.739],
    [0.65, 0.82],
    [0.91, 0.86],
    [0.95, 0.89],
    [0.95, 0.931],
    [1, 0.94],
    [1, 1],
    [0, 1],
  ],
  18,
)
export function turnedLeg(x, y, z, r, height, c) {
  put(leg, wood, c, [x, y, z], [r, height, r])
  contact(x, y, z, 4.5 * r)
}

// Pine sprigs in a simple herringbone pattern on painted stoneware.
export function rosemaling(g, x, y, size, angle) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(size, size)
  g.strokeStyle = '#74703e'
  g.fillStyle = '#264a35'
  g.lineWidth = 0.06
  g.beginPath()
  g.moveTo(-1, 0.25)
  g.quadraticCurveTo(0.21, -0.14, 0.84, 0.08)
  g.stroke()
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const u = i * 0.375 - 0.64
      g.beginPath()
      g.ellipse(u, s * 0.166 + 0.16 * u * u, 0.293 - 0.025 * i, 0.074, s * 0.52, 0, 2 * PI)
      g.fill()
    }
  }
  g.fillStyle = '#a41f21'
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3
    g.beginPath()
    g.arc(0.8 + 0.172 * cos(a), 0.144 * sin(a), 0.121, 0, 2 * PI)
    g.fill()
  }
  g.restore()
}
