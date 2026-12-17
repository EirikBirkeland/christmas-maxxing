import { batch, jitter, patina, rim } from './woodenSentinel.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, scene, PI, cos, sin } from './world.js'

function material(color, metalness = 0, roughness = 0.72) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
const leather = material(0x241922),
  iron = material(0x383238, 0.68, 0.38)
const brass = material(0xb28a48, 0.48, 0.37),
  coat = material(0x661a1f)
const bone = material(0xe5c695)
bone.map = bone.bumpMap = patina
bone.bumpScale = 0.0016
// Paint has flaked off where the lower jaw knocks against its stops.
const endgrain = material(0xa0774a)
endgrain.map = endgrain.bumpMap = patina
endgrain.bumpScale = 0.002
const glass = material(0x191514, 0.23, 0.17)
const soot = material(0x080506),
  maroon = material(0x33040b)
const fur = material(0xa59a88),
  silver = material(0xcfc6bb, 0.42, 0.35)
const motor = material(0x99401a, 0.21)
// A low, cold reflection from the snow keeps the mask and the chain
// legible in deep shade without adding a light to the rest of the scene.
for (const surface of [leather, iron, brass, coat, bone, endgrain, fur, silver, motor]) {
  rim(surface, surface === bone || surface === endgrain)
  surface.emissive.copy(surface.color).multiplyScalar(surface === bone ? 0.14 : 0.134)
}
const stare = new T.MeshBasicMaterial({ color: new T.Color(0.81, 0.65, 0.49) })
const sphere = new T.SphereGeometry(1, 16, 10)
const cube = new RoundedBoxGeometry(1, 1, 1, 1, 0.075)
function add(parent, child, x, y, z) {
  parent.add(child)
  child.position.set(x, y, z)
  return child
}
const joint = (p, ...at) => add(p, new T.Group(), ...at)
function part(parent, g, m, x, y, z, w = 1, h = 1, d = 1) {
  const mesh = add(parent, new T.Mesh(g, m), x, y, z)
  mesh.scale.set(w, h, d)
  return mesh
}
const box = (p, m, ...args) => part(p, cube, m, ...args)
const oval = (p, m, ...args) => part(p, sphere, m, ...args)
function profile(parent, m, levels, depth = 1) {
  return part(
    parent,
    new T.LatheGeometry(
      levels.map(([y, r]) => new T.Vector2(r, y)),
      36,
    ),
    m,
    0,
    0,
    0,
    1,
    1,
    depth,
  )
}
function bend(p, m, r, points) {
  return part(p, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => V(...a))), 15, r, 8), m, 0, 0, 0)
}
function mask(head) {
  // Broad, flat facets on a carved limewood face. Draw the cheeks in around
  // the sockets, lift the zygomatic ridge and break the symmetry at the jaw.
  const face = profile(
    head,
    bone,
    [
      [-0.226, 0.02],
      [-0.218, 0.061],
      [-0.183, 0.091],
      [-0.128, 0.124],
      [-0.094, 0.125],
      [-0.056, 0.151],
      [-0.034, 0.157],
      [0.012, 0.153],
      [0.047, 0.157],
      [0.069, 0.168],
      [0.101, 0.159],
      [0.162, 0.145],
      [0.18, 0],
    ],
    0.91,
  )
  const p = face.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const socket = Math.exp(-(((Math.abs(x) - 0.068) / 0.044) ** 2) - ((y - 0.014) / 0.037) ** 2)
    p.setXYZ(
      i,
      x + 0.004 * sin(y * 25),
      y + 0.004 * sin(x * 43),
      z + (z > 0 ? -0.038 * socket : 0) + 0.003 * jitter(),
    )
  }
  face.geometry.computeVertexNormals()
  const mouth = oval(head, soot, 0, -0.131, 0.107, 0.061, 0.017, 0.018)
  mouth.rotation.z = 0.072
  oval(head, bone, 0.004, -0.187, 0.083, 0.076, 0.037, 0.032)
  // A loose, skewed wooden jaw and a narrow gap under the lip.
  for (let $_ = -4; $_ <= 4; $_++) {
    const x = $_ * 0.0158
    const z = 0.135 - x * x * 4.4
    const chip = $_ === -2 ? 0.014 : jitter() * 0.006
    const block = box(head, endgrain, x, -0.115 + chip / 2, z, 0.015, 0.025 - chip, 0.013)
    block.rotation.set(0.17, x * 6, 0.08 * sin($_))
    const jaw = box(
      head,
      bone,
      x + 0.003,
      -0.161 + 0.084 * x,
      z - 0.009,
      0.0156,
      0.033 + jitter() * 0.004,
      0.018,
    )
    jaw.rotation.set(-0.19, x * 6, 0.076)
  }
  for (const s of [-1, 1]) {
    const socket = oval(head, soot, 0.067 * s, 0.011, 0.108, 0.042, 0.023 + 0.003 * s, 0.015)
    socket.rotation.y = s * 0.45
    socket.rotation.z = -s * 0.06
    const lid = joint(head, 0.064 * s, 0.01, 0.113)
    lid.rotation.y = 0.445 * s
    oval(lid, glass, 0, 0, 0, 0.021, 0.019, 0.013)
    oval(lid, soot, 0, 0, 0.009, 0.012, 0.013, 0.006)
    oval(lid, stare, -0.004, 0.004, 0.015, 0.0028, 0.0021, 0.001)
    // Unpainted, heavy brow over two deeply set glass beads.
    bend(head, bone, 0.012, [
      [s * 0.017, 0.047, 0.146],
      [s * 0.068, 0.056, 0.132],
      [s * 0.129, 0.049, 0.094],
    ])
    bend(head, bone, 0.009, [
      [s * 0.033, -0.041, 0.146],
      [s * 0.082, -0.046, 0.135],
      [s * 0.131, -0.019, 0.083],
    ])
    bend(head, maroon, 0.00135, [
      [s * 0.056, -0.031, 0.146],
      [s * 0.062, -0.052, 0.137],
      [s * 0.055, -0.084, 0.131],
    ])
    bend(head, leather, 0.0032, [
      [s * 0.091, -0.084, 0.122],
      [s * 0.096, -0.124, 0.097],
      [s * 0.078, -0.181, 0.071],
    ])
    oval(head, brass, 0.089 * s, -0.104, 0.109, 0.009, 0.01, 0.012)
    oval(head, iron, 0.089 * s, -0.104, 0.119, 0.004, 0.004, 0.003)
    for (let i = 0; i < 37; i++) {
      const x = s * (0.116 + jitter() * 0.051)
      const z = 0.067 - jitter() * 0.195
      const length = 0.23 + jitter() * 0.131
      bend(head, i % 5 === 0 ? leather : i % 3 ? fur : iron, 0.0024 + jitter() * 0.005, [
        [x, 0.123, z * 0.59],
        [x * 1.08, -0.031, z],
        [x * 1.13, -0.16, z - 0.023],
        [x * 1.13 + s * 0.021 * sin(i), -length, z + 0.034 * cos(i)],
      ])
    }
  }
  bend(head, maroon, 0.0017, [
    [-0.093, 0.118, 0.119],
    [-0.08, 0.097, 0.132],
    [-0.076, 0.085, 0.146],
    [-0.063, 0.079, 0.149],
  ])
  bend(head, maroon, 0.0018, [
    [0.094, 0.104, 0.12],
    [0.092, 0.079, 0.132],
    [0.101, 0.061, 0.127],
    [0.102, 0.043, 0.126],
  ])
  const nose = profile(
    head,
    bone,
    [
      [-0.086, 0.009],
      [-0.077, 0.029],
      [-0.059, 0.032],
      [-0.04, 0.019],
      [0.048, 0.014],
      [0.065, 0],
    ],
    1.31,
  )
  nose.position.z = 0.149
  nose.rotation.x = -0.24
  for (const s of [-1, 1]) oval(head, soot, s * 0.016, -0.07, 0.199, 0.007, 0.005, 0.006)
  bend(head, maroon, 0.0024, [
    [0.051, 0.117, 0.141],
    [0.034, 0.091, 0.155],
    [0.052, 0.079, 0.143],
    [0.038, 0.042, 0.143],
  ])
  // Crushed shako and stamped brass eight-point winter star.
  profile(
    head,
    leather,
    [
      [0.099, 0.179],
      [0.121, 0.192],
      [0.163, 0.188],
      [0.273, 0.204],
      [0.291, 0.211],
      [0.308, 0.195],
      [0.311, 0],
    ],
    0.93,
  )
  for (const y of [0.112, 0.15, 0.271, 0.29]) {
    const r = y > 0.2 ? 0.208 : 0.194
    profile(
      head,
      brass,
      [
        [y, r],
        [y + 0.008, r + 0.002],
        [y + 0.011, r],
      ],
      0.944,
    )
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    oval(head, brass, 0.19 * sin(a), 0.135, 0.18 * cos(a), 0.0057, 0.0057, 0.006)
  }
  oval(head, brass, 0, 0.21, 0.186, 0.057, 0.057, 0.015)
  oval(head, maroon, 0, 0.21, 0.194, 0.049, 0.049, 0.013)
  for (let i = 0; i < 4; i++) box(head, brass, 0, 0.21, 0.208, 0.012, 0.087, 0.006).rotation.z = (PI * i) / 4
  oval(head, brass, 0, 0.21, 0.214, 0.016, 0.016, 0.007)
  for (const s of [-1, 1]) {
    bend(head, brass, 0.0039, [
      [s * 0.043, 0.217, 0.186],
      [s * 0.09, 0.182, 0.164],
      [s * 0.134, 0.182, 0.134],
      [s * 0.185, 0.257, 0.063],
    ])
  }
}
function chainsaw(body) {
  const tool = joint(body, 0.044, -0.114, 0.409)
  box(tool, motor, 0, 0, 0, 0.25, 0.204, 0.31)
  box(tool, iron, 0.126, 0, 0, 0.039, 0.171, 0.277)
  box(tool, leather, 0, 0.095, -0.02, 0.221, 0.049, 0.204)
  for (let i = 0; i < 7; i++) box(tool, soot, -0.128, 0.051 - i * 0.017, -0.027, 0.01, 0.009, 0.151)
  bend(tool, leather, 0.022, [
    [-0.068, -0.04, -0.13],
    [-0.072, 0.028, -0.28],
    [-0.074, 0.076, -0.271],
    [-0.045, 0.067, -0.116],
  ])
  bend(tool, iron, 0.021, [
    [-0.125, -0.048, 0.007],
    [-0.177, 0.134, 0.012],
    [-0.102, 0.186, 0.04],
    [0.144, 0.186, 0.041],
    [0.157, 0.023, 0.021],
  ])
  box(tool, soot, 0.03, 0.147, 0.138, 0.25, 0.128, 0.018).rotation.x = 0.27
  // Wrapped leather mitts are in tool space so the knuckles never drift
  // from the two handles when the running engine twists and kicks.
  for (const s of [-1, 1]) {
    const glove = s < 0 ? joint(tool, -0.073, 0.056, -0.221) : joint(tool, 0.083, 0.181, 0.046)
    glove.rotation.y = s < 0 ? PI / 2 : 0
    oval(glove, leather, 0, 0.031, 0, 0.079, 0.061, 0.064)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.032
      bend(glove, leather, 0.017, [
        [x, 0.031, 0.027],
        [x, 0.002, 0.044],
        [x, -0.028, 0.027],
        [x, -0.029, 0.005],
      ])
      oval(glove, iron, x, 0.045, 0.035, 0.013, 0.014, 0.018)
    }
    oval(glove, leather, -0.054, -0.012, -0.03, 0.027, 0.049, 0.028)
  }
  for (const s of [-1, 1]) {
    const side = s * 0.147
    const cover = joint(tool, side, 0, -0.031)
    cover.rotation.z = (-s * PI) / 2
    profile(cover, s < 0 ? motor : iron, [
      [-0.028, 0.086],
      [0.015, 0.091],
      [0.024, 0.078],
      [0.025, 0],
    ])
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6
      box(cover, soot, 0.059 * sin(a), 0.026, 0.059 * cos(a), 0.012, 0.005, 0.034).rotation.y = a + 0.34
    }
    profile(cover, leather, [
      [0.021, 0.037],
      [0.028, 0.034],
      [0.028, 0],
    ])
    profile(cover, silver, [
      [0.029, 0.014],
      [0.035, 0.011],
      [0.035, 0],
    ])
    for (const dz of [-0.122, 0.09])
      for (const dy of [-0.066, 0.066]) {
        oval(tool, silver, side * 0.93, dy, dz, 0.011, 0.009, 0.01)
      }
  }
  for (let i = 0; i < 6; i++) box(tool, iron, 0, 0.115, -0.101 + i * 0.015, 0.164, 0.018, 0.008)
  box(tool, leather, -0.02, 0.016, 0.15, 0.168, 0.097, 0.031)
  for (let i = 0; i < 7; i++) box(tool, iron, -0.086 + i * 0.022, 0.013, 0.171, 0.01, 0.069, 0.014)
  for (let i = 0; i < 4; i++)
    box(tool, iron, -0.069 + i * 0.056, 0.153, 0.146, 0.025, 0.057, 0.013).rotation.x = 0.27
  for (let i = 0; i < 5; i++)
    box(tool, iron, 0.141, -0.096 + i * 0.033, 0.155, 0.015, 0.023, 0.067).rotation.x = 0.54

  const blade = joint(tool, 0.099, -0.026, 0.119)
  box(blade, silver, 0, 0, 0.278, 0.022, 0.126, 0.562)
  oval(blade, silver, 0, 0, 0.553, 0.012, 0.063, 0.063)
  box(blade, iron, 0, 0, 0.273, 0.024, 0.026, 0.308)
  for (const s of [-1, 1]) {
    oval(blade, iron, 0.012 * s, 0, 0.551, 0.003, 0.021, 0.021)
    oval(blade, silver, 0.015 * s, 0, 0.551, 0.003, 0.009, 0.009)
    for (const y of [-0.049, 0.049]) box(blade, iron, 0.011 * s, y, 0.296, 0.002, 0.003, 0.508)
    for (let i = 0; i < 6; i++) {
      const angle = (i * PI) / 3
      oval(blade, iron, 0.012 * s, 0.034 * cos(angle), 0.551 + 0.034 * sin(angle), 0.002, 0.004, 0.004)
    }
  }
  const teeth = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.017, 0.021), iron, 54)
  const rivets = new T.InstancedMesh(
    new T.CylinderGeometry(0.004, 0.004, 0.033, 7).rotateZ(PI / 2),
    silver,
    54,
  )
  const cutters = new T.InstancedMesh(new T.BoxGeometry(0.014, 0.01, 0.014).rotateX(-0.37), silver, 27)
  blade.add(teeth, rivets, cutters)
  const stamp = new T.Object3D()
  return (time, lift) => {
    tool.rotation.set(
      0.095 - 0.11 * sin(time * 1.34) - lift * 0.57,
      -0.86 + 0.07 * sin(time * 1.79) + lift * 0.93,
      -0.18 + 0.014 * sin(time * 94),
    )
    tool.position.y = -0.114 + lift * 0.219 + 0.002 * sin(time * 130)
    const end = 0.553,
      curve = PI * 0.066
    for (let i = 0; i < 54; i++) {
      const d = ((i / 54 + time * 2.27) % 1) * (2 * end + curve)
      const a = T.MathUtils.clamp((d - end) / 0.066, 0, PI)
      const z = d < end ? d : d > end + curve ? end * 2 + curve - d : end + 0.066 * sin(a)
      stamp.position.set(0, 0.066 * cos(a), z)
      stamp.rotation.x = a
      stamp.updateMatrix()
      teeth.setMatrixAt(i, stamp.matrix)
      rivets.setMatrixAt(i, stamp.matrix)
      if (i % 2 === 0) {
        stamp.position.x = i % 4 === 0 ? 0.008 : -0.008
        stamp.position.y += 0.011 * cos(a)
        stamp.position.z += 0.011 * sin(a)
        stamp.updateMatrix()
        cutters.setMatrixAt(i / 2, stamp.matrix)
      }
    }
    teeth.instanceMatrix.needsUpdate =
      rivets.instanceMatrix.needsUpdate =
      cutters.instanceMatrix.needsUpdate =
        true
    return tool
  }
}

// The cavalry coat has long tails in back and a cutaway front. This leaves
// space for the thigh to lift without passing through the embroidered hem.
function skirt(trunk, material, levels, depth) {
  const piece = profile(trunk, material, levels, depth)
  const p = piece.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const front = T.MathUtils.smoothstep(z, -0.118, 0.089)
    const lower = T.MathUtils.smoothstep(-y, 0.182, 0.51)
    const raised = lower * front
    const pleat = sin(16 * Math.atan2(z, x)) * 0.011 * lower
    p.setXYZ(i, x * (1 + pleat * 3), y + raised * 0.137, z + raised * 0.041 + pleat)
  }
  piece.geometry.computeVertexNormals()
}

function uniform(trunk) {
  skirt(
    trunk,
    coat,
    [
      [-0.52, 0.304],
      [-0.49, 0.326],
      [-0.431, 0.305],
      [-0.195, 0.24],
      [-0.142, 0.218],
      [-0.084, 0.216],
      [-0.042, 0.234],
      [0.015, 0.228],
      [0.185, 0.261],
      [0.279, 0.277],
      [0.349, 0.28],
      [0.389, 0.229],
      [0.431, 0.118],
    ],
    0.761,
  )
  skirt(
    trunk,
    leather,
    [
      [-0.534, 0.309],
      [-0.515, 0.322],
      [-0.5, 0.32],
    ],
    0.77,
  )
  skirt(
    trunk,
    brass,
    [
      [-0.496, 0.328],
      [-0.484, 0.327],
    ],
    0.77,
  )
  profile(
    trunk,
    leather,
    [
      [-0.181, 0.247],
      [-0.089, 0.233],
    ],
    0.8,
  )
  box(trunk, brass, 0, -0.131, 0.193, 0.113, 0.077, 0.018)
  box(trunk, leather, 0, -0.131, 0.204, 0.087, 0.052, 0.014)
  box(trunk, brass, 0.028, -0.131, 0.216, 0.047, 0.008, 0.007)
  for (const s of [-1, 1]) {
    bend(trunk, maroon, 0.011, [
      [s * 0.037, -0.35, 0.282],
      [s * 0.018, -0.255, 0.243],
      [s * 0.017, -0.18, 0.181],
      [s * 0.016, 0.097, 0.192],
      [s * 0.039, 0.327, 0.207],
    ])
    for (let i = 0; i < 5; i++) {
      const y = 0.298 - i * 0.075
      const z = 0.208 - i * 0.008
      oval(trunk, brass, s * 0.09, y, z, 0.017, 0.018, 0.011)
      bend(trunk, brass, 0.0042, [
        [0, y - 0.018, z + 0.012],
        [s * 0.054, y - 0.019, z + 0.012],
        [s * 0.103, y, z],
        [s * 0.094, y + 0.012, z + 0.003],
        [s * 0.069, y + 0.012, z + 0.005],
      ])
    }
    const pouch = box(trunk, leather, s * 0.195, -0.185, 0.135, 0.118, 0.134, 0.059)
    pouch.rotation.y = s * 0.81
    box(trunk, iron, s * 0.214, -0.15, 0.151, 0.121, 0.036, 0.034).rotation.y = s * 0.81
    oval(trunk, brass, s * 0.229, -0.164, 0.161, 0.009, 0.01, 0.01)
    const shoulder = joint(trunk, s * 0.282, 0.311, 0)
    oval(shoulder, brass, 0, 0.026, 0, 0.134, 0.032, 0.125)
    oval(shoulder, maroon, 0, 0.042, 0, 0.12, 0.027, 0.11)
    for (let i = 0; i < 18; i++) {
      const a = (i * PI) / 17
      const x = s * 0.124 * sin(a),
        z = 0.123 * cos(a)
      bend(shoulder, brass, 0.005, [
        [x, 0.031, z],
        [x * 1.05, 0, z * 1.02],
        [x * 1.13, -0.081 + jitter() * 0.016, z * 1.09],
      ])
    }
  }
  oval(trunk, fur, 0, 0.396, 0, 0.293, 0.076, 0.224)
  for (let i = 0; i < 116; i++) {
    const t = i * 2.4,
      r = 0.86 + 0.17 * jitter()
    const tuft = oval(
      trunk,
      i % 6 ? fur : iron,
      0.255 * sin(t) * r,
      0.393 + 0.04 * jitter(),
      0.201 * cos(t) * r,
      0.022,
      0.048 + jitter() * 0.034,
      0.023,
    )
    bend(trunk, i % 5 ? fur : leather, 0.0041, [
      [0.244 * sin(t), 0.418, 0.206 * cos(t)],
      [0.276 * sin(t), 0.389, 0.228 * cos(t)],
      [0.293 * sin(t), 0.328 + jitter() * 0.042, 0.244 * cos(t)],
    ])
    tuft.rotation.z = 0.24 * sin(t)
    tuft.rotation.x = -0.234 * cos(t)
  }
}

function leg(root, s) {
  const hip = joint(root, s * 0.13, 0.825, 0)
  profile(
    hip,
    leather,
    [
      [-0.449, 0.064],
      [-0.401, 0.092],
      [-0.326, 0.103],
      [-0.22, 0.114],
      [-0.064, 0.119],
      [0.032, 0.097],
    ],
    1.08,
  )
  const knee = joint(hip, 0, -0.395, 0)
  oval(knee, leather, 0, -0.013, 0.013, 0.097, 0.11, 0.108)
  profile(knee, leather, [
    [-0.426, 0.084],
    [-0.328, 0.081],
    [-0.249, 0.089],
    [-0.115, 0.109],
    [-0.088, 0.109],
    [-0.063, 0.089],
  ])
  for (const y of [-0.107, -0.263, -0.305]) {
    const r = y > -0.2 ? 0.116 : 0.096
    profile(knee, iron, [
      [y - 0.017, r],
      [y + 0.014, r],
    ])
    box(knee, brass, s * r, y, 0.028, 0.013, 0.034, 0.057)
  }
  const boot = joint(knee, 0, -0.395, 0)
  box(boot, leather, 0, -0.031, 0.04, 0.186, 0.136, 0.265)
  oval(boot, leather, 0, -0.037, 0.146, 0.1, 0.061, 0.095)
  box(boot, soot, 0, -0.086, 0.066, 0.199, 0.035, 0.336)
  for (let i = 0; i < 3; i++) {
    const z = 0.04 + i * 0.031
    box(boot, iron, 0, 0.034, z, 0.133, 0.01, 0.012).rotation.y = i % 2 ? 0.19 : -0.19
  }
  for (let i = 0; i < 7; i++) box(boot, iron, 0, -0.105, -0.077 + i * 0.047, 0.197, 0.019, 0.029)
  return (phase, speed, lift) => {
    const step = (phase / (PI * 2) + (s > 0 ? 0 : 0.5)) % 1
    const swing = Math.max(0, (step - 0.5) * 2)
    const arc = sin(PI * swing)
    const stride = step < 0.5 ? 1 - 4 * step : -cos(PI * swing)
    const z = 0.298 * stride * speed + s * 0.076 * lift
    const drop = 0.714 - 0.025 * cos(phase * 2) - 0.124 * arc * speed - 0.069 * lift
    const kneeAngle = 2 * Math.acos(Math.min(0.997, Math.hypot(drop, z) / 0.79))
    hip.position.y = 0.114 + drop + 0.124 * arc * speed
    hip.rotation.x = Math.atan2(-z, drop) - kneeAngle * 0.5
    knee.rotation.x = kneeAngle
    boot.rotation.x = -hip.rotation.x - kneeAngle + arc * 0.259 * speed
    boot.rotation.y = 0.124 * s
  }
}

function arm(trunk, s) {
  const upper = joint(trunk, s * 0.281, 0.283, 0)
  const lower = joint(trunk, 0, 0, 0)
  for (let i = 0; i < 12; i++) {
    const t = (i * PI) / 6
    const r = 0.093
    oval(lower, fur, r * sin(t), 0.253, r * cos(t), 0.018, 0.038 + 0.017 * jitter(), 0.017)
  }
  oval(upper, coat, 0, 0.049, 0, 0.112, 0.129, 0.117)
  profile(upper, coat, [
    [0, 0.105],
    [0.163, 0.112],
    [0.214, 0.099],
    [0.24, 0.103],
    [0.32, 0.091],
    [0.351, 0.087],
  ])
  oval(lower, coat, 0, 0, 0, 0.094, 0.093, 0.099)
  profile(lower, coat, [
    [0, 0.092],
    [0.043, 0.107],
    [0.083, 0.095],
    [0.161, 0.104],
    [0.234, 0.087],
    [0.268, 0.08],
  ])
  profile(lower, brass, [
    [0.177, 0.104],
    [0.191, 0.102],
  ])
  profile(lower, leather, [
    [0.192, 0.103],
    [0.25, 0.098],
  ])
  oval(lower, fur, 0, 0.256, 0, 0.102, 0.05, 0.1)
  const up = V(0, 1, 0)
  const grip = s < 0 ? V(-0.073, 0.055, -0.221) : V(0.083, 0.18, 0.04)
  const elbow = V(),
    dir = V(),
    pole = V(),
    target = V()
  const place = (part, start, end) => {
    dir.subVectors(end, start)
    part.scale.y = dir.length() / 0.346
    part.quaternion.setFromUnitVectors(up, dir.normalize())
  }
  return (tool) => {
    target.copy(grip).applyQuaternion(tool.quaternion).add(tool.position)
    dir.subVectors(target, upper.position)
    const reach = dir.length()
    dir.normalize()
    pole.set(s * 0.59, -1, -0.19)
    pole.addScaledVector(dir, -pole.dot(dir)).normalize()
    const bend = Math.sqrt(Math.max(0.001, 0.346 ** 2 - (reach / 2) ** 2))
    elbow.lerpVectors(upper.position, target, 0.5).addScaledVector(pole, bend)
    lower.position.copy(elbow)
    place(upper, upper.position, elbow)
    place(lower, elbow, target)
  }
}

export function woodsman() {
  const root = joint(scene, 0, 0, 0)
  root.visible = false
  const shadow = part(
    root,
    new T.PlaneGeometry(1.22, 1.22),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){gl_FragColor=vec4(.006,.002,.012,.72*(1.-smoothstep(.03,.48,length(v))));}',
    }),
    0,
    0.016,
    0,
  )
  shadow.rotation.x = -PI / 2
  const trunk = joint(root, 0, 1.16, 0)
  uniform(trunk)
  const head = joint(trunk, 0, 0.547, 0.075)
  mask(head)
  const saw = chainsaw(trunk)
  const legs = [leg(root, -1), leg(root, 1)]
  const arms = [arm(trunk, -1), arm(trunk, 1)]
  batch(root)
  let cycle = 0,
    pace = 0
  function animate(t, dt, speed, lift) {
    pace += (speed - pace) * (1 - Math.exp(-dt * 13))
    cycle += dt * pace * (5.64 + 0.62 * sin(t * 5.6))
    const breath = sin(2.67 * t + 0.23 * sin(t * 1.1))
    const tremor = Math.max(0, cos(t * 2.1)) ** 48
    trunk.position.y = 1.16 - 0.025 * cos(cycle * 2) * pace + 0.008 * breath - 0.059 * lift
    trunk.position.x = 0.026 * sin(cycle) * pace
    trunk.scale.z = 1 + 0.016 * breath
    trunk.rotation.set(
      0.051 + 0.077 * pace + 0.107 * lift,
      sin(cycle) * 0.091 * pace,
      0.041 * cos(cycle) * pace,
    )
    head.rotation.set(
      0.069 + 0.036 * cos(t * 0.88) - 0.088 * lift,
      -trunk.rotation.y + 0.083 * sin(t * 1.25),
      0.071 + 0.039 * sin(t * 1.13) - 0.19 * tremor - 0.16 * lift,
    )
    head.position.z = 0.078 + 0.014 * breath + 0.024 * lift
    const tool = saw(t, lift)
    for (const swing of legs) swing(cycle, pace, lift)
    for (const grip of arms) grip(tool)
  }
  return { root, animate }
}
