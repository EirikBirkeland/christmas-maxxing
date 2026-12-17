import * as T from 'three'
import { V, PI, sin, cos } from './world.js'
import { flyingWing } from './finchWings.js'

const smooth = T.MathUtils.smoothstep
const lerp = T.MathUtils.lerp
const shortest = (a, b, t) => a + Math.atan2(sin(b - a), cos(b - a)) * t
export function flight(root, body, head, cuffs, feet, tail, folded, male) {
  const wing = [flyingWing(body, male, -1), flyingWing(body, male, 1)]
  const home = root.position.clone()
  const side = male ? 1 : -1
  const path = new T.CatmullRomCurve3([
    home,
    V(home.x + side * 0.38, 1.63, 5.94),
    V(male ? 7.97 : 6.5, 2.26, 6.76),
    V(7.53, 2.91, 8.82),
    V(male ? 4.1 : 2.3, 2.09, 10.21),
    V(male ? 1.4 : -0.49, 2.89, 13.48),
    V(male ? 3.2 : 2.2, 3.91, 16.28),
    V(male ? 7.93 : 6.82, 3.31, 14.87),
    V(8.3, 2.67, 11.92),
    V(male ? 7.85 : 6.34, 1.91, 8.82),
    V(male ? 8.045 : 6.78, 1.57, 6.48),
    V(home.x + side * 0.16, 1.41, 5.98),
    home,
  ])
  const duration = male ? 5.31 : 5.83
  const a = V(),
    b = V(),
    forward = V()
  return (time) => {
    const t = (time + 48 - (male ? 15 : 38)) % 48
    const u = T.MathUtils.clamp((t - 0.37) / duration, 0, 1)
    const spread = smooth(t, 0.291, 0.51) * (1 - smooth(t, duration + 0.29, duration + 0.56))
    const jump = smooth(t, 0, 0.25) * (1 - smooth(t, 0.3, 0.409))
    const land = Math.max(0, 1 - Math.abs(t - duration - 0.417) / 0.087)
    const perch = 1 - smooth(t, 0, 0.34) + smooth(t, duration + 0.37, duration + 0.75)
    const tuck = smooth(u, 0, 0.039) * (1 - smooth(u, 0.963, 1))
    const phase = t * PI * 2 * 9.35 + sin(t * 5.67)
    const stroke = 1.02 - 0.89 * smooth(cos(t * 6.2), 0.34, 0.88) * sin(PI * u) ** 2
    for (const fold of wing) fold(spread, phase, stroke)
    folded.visible = spread < 0.72
    folded.scale.z = 1 - 0.31 * spread
    feet.visible = cuffs.visible = tuck < 0.81
    feet.position.y = 18 * tuck
    if (t > duration + 0.75) {
      root.position.copy(home)
      body.rotation.x = 0
      tail.scale.z = 1
      return
    }
    // Ease through takeoff and braking, keeping the middle of the flight at
    // near-constant ground speed, banked into the turns.
    const d = u - (0.76 * sin(u * 2 * PI)) / (2 * PI)
    path.getPointAt(d, root.position)
    root.position.y += 0.019 * stroke * tuck * cos(phase + 0.81)
    path.getTangentAt(d, forward)
    path.getTangentAt(Math.max(0, d - 0.019), a)
    path.getTangentAt(Math.min(1, d + 0.019), b)
    const bank = T.MathUtils.clamp((a.z * b.x - a.x * b.z) * 1.12, -0.74, 0.74)
    body.rotation.order = 'YZX'
    body.rotation.y = shortest(body.rotation.y, Math.atan2(-forward.z, forward.x), 1 - perch)
    body.rotation.x = tuck * bank
    body.rotation.z = lerp(body.rotation.z, 0.22 * forward.y + 0.43 * smooth(u, 0.936, 0.996), 1 - perch)
    head.rotation.y *= perch
    head.rotation.z *= perch
    body.position.y = lerp(45, body.position.y, perch) - jump * 6 - land * 8
    tail.scale.z = 1 + 0.59 * spread
    tail.rotation.z -= 0.149 * spread
  }
}
