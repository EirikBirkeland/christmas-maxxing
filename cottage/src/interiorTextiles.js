import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { put, box, canvasMap, PI, range, rod } from './world.js'
import { shadeFloor } from './lighting.js'

const round = new RoundedBoxGeometry(1, 1, 1, 3, 0.15)
export function cushion(x, y, z, w, h, d, color, mat, rotation) {
  put(round, mat, color, [x, y, z], [w, h, d], rotation)
}
function blanket(bg, detail) {
  const knit = canvasMap(1024, (g, n) => {
    g.fillStyle = bg
    g.fillRect(0, 0, n, n)
    g.fillStyle = detail
    function diamond(x, y, w, h) {
      g.beginPath()
      g.moveTo(x, y - h)
      g.lineTo(x + w, y)
      g.lineTo(x, y + h)
      g.lineTo(x - w, y)
      g.fill()
    }
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 5; col++) {
        const x = 128 + 192 * col,
          y = 128 + 192 * row
        g.save()
        g.translate(x, y)
        for (let i = 0; i < 8; i++) {
          g.rotate(PI / 4)
          diamond(0, 38, 12, 32)
          diamond(0, 82, 4, 5)
          g.fillRect(13, 49, 6, 6)
        }
        g.restore()
        if (row < 4 && col < 4) {
          diamond(x + 96, y + 96, 23, 23)
          g.clearRect(x + 90, y + 90, 12, 12)
        }
      }
    g.strokeStyle = detail
    for (const w of [5, 12, 29]) {
      g.lineWidth = w === 12 ? 3 : 6
      g.strokeRect(w, w, n - 2 * w, n - 2 * w)
    }
    for (let k = 0; k < 64; k++)
      for (const a of [21, n - 21]) {
        diamond(8 + 16 * k, a, 7, 4)
        diamond(a, 8 + 16 * k, 4, 7)
      }
    // Loops of alternating light and dark yarn.
    for (let y = 0; y < n; y += 5)
      for (let x = 0; x < n; x += 4) {
        g.fillStyle = 'rgba(10,0,0,' + range(0.05, 0.24) + ')'
        g.fillRect(x, y, 1.6, 4)
        g.fillStyle = 'rgba(255,246,211,' + range(0.02, 0.14) + ')'
        g.fillRect(x + 2, y + 1, 1.5, 3)
      }
  })
  knit.colorSpace = T.SRGBColorSpace
  knit.anisotropy = 8
  const fabric = new T.MeshStandardMaterial({ map: knit, bumpMap: knit, bumpScale: 0.0013, roughness: 0.98 })
  shadeFloor(fabric)
  return fabric
}
export const fabric = blanket('#95192a', '#ffebc6')
export const blue = blanket('#183d48', '#f1dcbb')
const weave = canvasMap(512, (g, n) => {
  // Paired yarns reverse direction at the centre of each stripe. The
  // dark valley follows the crossing thread rather than the whole motif.
  const pixels = g.createImageData(n, n)
  const tones = []
  for (let y = 0; y < n; y += 3) for (let x = 0; x < n; x += 3) tones.push(range(0.03, 0.32))
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const warp = Math.floor(x / 4),
        weft = Math.floor(y / 4)
      const direction = (warp >> 3) % 2 ? 1 : -1
      const upper = (warp + direction * weft + 128) % 4 < 2
      const tone = tones[warp * 128 + weft]
      const rib = [-0.62, 0.14, 0.31, 0.09][(upper ? x : y) % 4]
      const dye = 210 + 41 * tone + rib * 53 + (upper ? 9 : -12)
      const i = (y * n + x) * 4
      pixels.data[i] = dye + 5
      pixels.data[i + 1] = dye + 1
      pixels.data[i + 2] = dye - 1
      pixels.data[i + 3] = 255
    }
  }
  g.putImageData(pixels, 0, 0)
})
weave.anisotropy = 4
weave.wrapS = weave.wrapT = T.RepeatWrapping
export const wool = new T.MeshStandardMaterial({
  map: weave,
  bumpMap: weave,
  bumpScale: 0.00075,
  roughness: 0.97,
})

const welts = new Map()
export function piping(x, y, z, width, depth, radius, tint) {
  const key = width + ',' + depth + ',' + radius
  if (!welts.has(key)) {
    const path = new T.CurvePath()
    const corners = []
    for (const i of [0, 1, 2, 3]) {
      const u = (i === 0 || i === 3 ? 1 : -1) * (width / 2 - radius)
      const v = (i < 2 ? 1 : -1) * (depth / 2 - radius)
      for (let j = 0; j <= 6; j++) {
        const a = ((i + j / 6) * PI) / 2
        corners.push(new T.Vector3(u + radius * Math.cos(a), 0, v + radius * Math.sin(a)))
      }
    }
    corners.forEach((p, i) => path.add(new T.LineCurve3(p, corners[(i + 1) % corners.length])))
    welts.set(key, new T.TubeGeometry(path, 180, 0.0028, 6, true))
  }
  put(welts.get(key), wool, tint, [x, y, z], [1, 1, 1])
}

export function rug(x, y, z, w, d, material) {
  box(x, y, z, w, 0.022, d, 0xffffff, material)
  for (const s of [-1, 1])
    for (let i = 0; i < 95; i++) {
      const a = x + s * (w / 2 - 0.003)
      const b = z + (i / 95 - 0.5) * d
      rod([a, y, b], [a + s * range(0.048, 0.074), y - 0.005, b + range(-0.009, 0.009)], 0.005, 0xd9bd94)
    }
}
