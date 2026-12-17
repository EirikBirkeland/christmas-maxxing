import { V, solids, playerRadius, cellar, cellarDoor, loftSteps, inGarden } from './world.js'
import { surface, onStair } from './surface.js'

// One grid per storey. Connect floors only at the loft landing and rear door, even where they
// overlap vertically. Build a few rows per frame during the quiet interval.
// Keep the whole walker clear of each corner, with 15 mm to spare between grid points.
const radiusWithClearance = playerRadius + 0.015
const scale = 8,
  radius = 274,
  side = radius * 2 + 1,
  storey = side * side
const offsets = [1, -1, side, -side, side + 1, side - 1, -side + 1, -side - 1]
const layers = [0, 1, 2]
const index = (x, z, layer) => layer * storey + (z + radius) * side + x + radius
const xOf = (i) => ((i % side) - radius) / scale
const zOf = (i) => (Math.floor((i % storey) / side) - radius) / scale
export function paths() {
  const heights = new Float32Array(storey * layers.length).fill(NaN)
  const edges = new Uint8Array(storey * layers.length)
  const parents = new Int32Array(storey * layers.length)
  const queue = new Int32Array(storey * layers.length)
  function* build() {
    for (const layer of layers) {
      const upper = layer === 1,
        below = layer === 2
      const width = upper ? 33 : below ? 36 : 208,
        depth = upper ? 12 : below ? 26 : 272
      for (let row = -depth; row <= depth; row++) {
        const z = row / scale
        for (let col = -width; col <= width; col++) {
          const x = col / scale
          if (upper && onStair(x, z)) continue
          if (!upper && !below && !inGarden(x, z)) continue
          heights[index(col, row, layer)] = below ? cellar : surface(x, z, upper)
        }
        if (row % 10 === 0) yield
      }
      for (const solid of solids) {
        const w = solid.w + radiusWithClearance,
          d = solid.d + radiusWithClearance
        for (
          let row = Math.max(-depth, Math.ceil((solid.z - d) * scale));
          row <= Math.min(depth, (solid.z + d) * scale);
          row++
        )
          for (
            let col = Math.max(-width, Math.ceil((solid.x - w) * scale));
            col <= Math.min(width, (solid.x + w) * scale);
            col++
          ) {
            const i = index(col, row, layer)
            if (heights[i] + 0.04 < solid.max && heights[i] + 1.55 > solid.min) heights[i] = NaN
          }
      }
      for (let row = -depth; row <= depth; row++) {
        for (let col = -width; col <= width; col++) {
          const i = index(col, row, layer)
          if (!Number.isFinite(heights[i])) continue
          for (let k = 0; k < 8; k++) {
            const offset = offsets[k]
            if (k >= 4) {
              const dx = offsets[k % 2],
                dz = offset - dx
              if (!(
                Math.abs(heights[i + dx] - heights[i]) < 0.35 && Math.abs(heights[i + dz] - heights[i]) < 0.35
              ))
                continue
            }
            if (Math.abs(heights[i + offset] - heights[i]) < 0.35) edges[i] |= 1 << k
          }
        }
        if (row % 12 === 0) yield
      }
    }
    // Mark the component reachable from the front step.
    search(index(46, -36, 0), -1)
    for (let i = 0; i < edges.length; i++) if (!parents[i]) edges[i] = 0
  }
  const portals = new Map()
  function connect(a, b) {
    portals.set(a, b)
    portals.set(b, a)
  }
  const landing = Math.floor(loftSteps.end * scale)
  const clearance = loftSteps.width / 2 - radiusWithClearance
  const first = Math.ceil((loftSteps.z - clearance) * scale)
  const last = Math.floor((loftSteps.z + clearance) * scale)
  for (let row = first; row <= last; row++) connect(index(landing, row, 0), index(landing + 1, row, 1))
  for (let col = -3; col <= 3; col++) {
    const x = Math.round(cellarDoor * scale) + col
    connect(index(x, -27, 0), index(x, -26, 2))
  }
  function search(start, end) {
    let head = 0,
      tail = 1
    parents.fill(0)
    queue[0] = start
    parents[start] = start
    while (head < tail) {
      const i = queue[head++]
      if (i === end) return
      const flags = edges[i]
      for (let k = 0; k < 8; k++) {
        if (!(flags & (1 << k))) continue
        const next = i + offsets[k]
        if (parents[next]) continue
        parents[next] = i
        queue[tail++] = next
      }
      if (portals.has(i)) {
        const next = portals.get(i)
        if (edges[next] && !parents[next]) {
          parents[next] = i
          queue[tail++] = next
        }
      }
    }
  }
  function nearest(p) {
    const col = Math.round(p.x * scale),
      row = Math.round(p.z * scale)
    let best = Infinity,
      result
    for (let r = 0; r <= radius; r++) {
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
          for (const layer of layers) {
            const k = index(col + i, row + j, layer)
            if (!edges[k]) continue
            const distance = (xOf(k) - p.x) ** 2 + (zOf(k) - p.z) ** 2 + (heights[k] - p.y) ** 2
            if (distance < best) {
              best = distance
              result = k
            }
          }
        }
      if (best < ((r + 0.5) / scale) ** 2) return result
    }
    throw Error('No connected path')
  }
  const point = (i) => V(xOf(i), heights[i], zOf(i))
  function route(from, to) {
    const start = nearest(from),
      finish = nearest(to)
    search(finish, start)
    const way = []
    for (let i = start; i !== finish; i = parents[i]) {
      if (!parents[i]) throw Error('Disconnected route')
      way.push(point(parents[i]))
    }
    return way
  }
  // Prefer a point behind the player and at least several seconds away.
  function spawn(p, forward) {
    const center = nearest(p)
    let best = -Infinity,
      chosen = center
    for (let i = 0; i < 36; i++) {
      const angle = (i * Math.PI) / 18
      const x = Math.round(p.x * scale + 72 * Math.cos(angle))
      const z = Math.round(p.z * scale + 72 * Math.sin(angle))
      if (Math.abs(x) > 208 || Math.abs(z) > 272) continue
      const k = index(x, z, 0)
      if (!edges[k]) continue
      const direction = point(k).sub(p).normalize()
      const score = -direction.dot(forward) - Math.abs(direction.y) * 0.6
      if (score > best) {
        best = score
        chosen = k
      }
    }
    return point(chosen)
  }
  const job = build()
  let ready = false
  return {
    prepare() {
      if (!ready) ready = job.next().done
      return ready
    },
    route,
    spawn,
  }
}
