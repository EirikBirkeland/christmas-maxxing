import * as T from 'three'
import { canvasMap, sin, cos, PI } from './world.js'

// Spruce bark cracks in small overlapping plates. Repeat a full turn
// around the stem, roughly once per metre up it on a mature tree.
export function spruceBark(random) {
  const map = canvasMap(512, (ctx, n) => {
    ctx.fillStyle = '#352622'
    ctx.fillRect(0, 0, n, n)
    const flakes = ['#806347', '#695142', '#513e36', '#735945', '#685049', '#9a7c60', '#50423b']
    for (let i = 0; i < 2700; i++) {
      const x = random(0, n),
        y = random(0, n)
      const w = random(3, 10),
        h = random(11, 46)
      const shade = flakes[Math.floor(random(0, flakes.length))]
      const lean = random(-0.21, 0.21)
      for (const u of x < 15 ? [x, x + n] : x > n - 15 ? [x, x - n] : [x]) {
        for (const v of y < 46 ? [y, y + n] : y > n - 46 ? [y, y - n] : [y]) {
          ctx.save()
          ctx.translate(u, v)
          ctx.rotate(lean)
          ctx.beginPath()
          ctx.moveTo(-w, 0)
          ctx.lineTo(-0.6 * w, -0.54 * h)
          ctx.lineTo(0.26 * w, -h)
          ctx.lineTo(0.91 * w, -0.52 * h)
          ctx.lineTo(w, 0.32 * h)
          ctx.lineTo(-0.47 * w, h)
          ctx.closePath()
          ctx.strokeStyle = '#392720'
          ctx.lineWidth = 2
          ctx.stroke()
          ctx.fillStyle = shade
          ctx.fill()
          ctx.beginPath()
          ctx.moveTo(-0.8 * w, 0.06 * h)
          ctx.lineTo(-0.54 * w, -0.52 * h)
          ctx.lineTo(0.22 * w, -0.93 * h)
          ctx.lineWidth = 1.33
          ctx.strokeStyle = '#b7997b'
          ctx.stroke()
          ctx.restore()
        }
      }
    }
    const pixels = ctx.getImageData(0, 0, n, n)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grit = random(-29, 29)
      for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] += grit
    }
    ctx.putImageData(pixels, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.012, roughness: 0.95 })
  const points = [],
    uv = [],
    indices = []
  const sections = [
    [-0.05, 0.031],
    [0.012, 0.026],
    [0.054, 0.021],
    [0.149, 0.018],
    [0.33, 0.015],
    [0.6, 0.011],
    [0.96, 0.001],
  ]
  const sides = 30
  for (const [index, [height, radius]] of sections.entries()) {
    for (let i = 0; i <= sides; i++) {
      const a = (2 * PI * i) / sides
      const raised = 0.11 * cos(7 * a + height * 3) + 0.09 * sin(11 * a - height * 5)
      const r = radius * (1 + raised * (index < 3 ? 1 : 0.52))
      const p = points.length / 3
      points.push(r * cos(a), height, r * sin(a))
      uv.push(i / sides, height * 8.8)
      if (index && i) indices.push(p - 1, p, p - 1 - sides, p - 1, p - 1 - sides, p - 2 - sides)
    }
  }
  const trunk = new T.BufferGeometry()
  trunk.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  trunk.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  trunk.setIndex(indices)
  trunk.computeVertexNormals()
  return { trunk, material }
}
