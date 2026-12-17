import * as T from 'three'
import { Carving } from './carving.js'
import { mischief } from './spell.js'
import { air } from './atmosphere.js'
import { PI, sin } from './world.js'

const fir = 0x185049,
  cherry = 0x9b3424,
  walnut = 0x622f1e,
  ebony = 0x23141a
const honey = 0xcc8141,
  brass = 0xf3b557,
  cream = 0xffebc2

function crown(position) {
  const casework = new Carving()
  const gilt = new Carving()
  // A dark recess behind the doors and a little projecting landing stage.
  casework.block(0, 307, 127, 258, 199, 22, ebony)
  casework.block(0, 394, 76, 190, 58, 118, walnut)
  casework.block(0, 213, 168, 239, 19, 131, walnut, 3)
  gilt.block(0, 216, 234, 227, 4, 3, brass)
  for (const side of [-1, 1]) {
    const x = side * 95
    casework.block(x, 307, 162, 52, 176, 57, fir)
    casework.block(side * 73, 303, 185, 9, 168, 19, honey)
    casework.block(side * 118, 299, 164, 12, 161, 71, walnut)
    // Alpine gable with a scalloped edge and gilt pinstripe.
    casework.rail([0, 491, 112], [side * 274, 286, 112], 34, 235, walnut, 3)
    casework.rail([0, 473, 226], [side * 254, 282, 226], 38, 19, fir)
    gilt.rail([0, 493, 240], [side * 266, 293, 240], 6, 5, brass)
    casework.rail([side * 117, 228, 109], [side * 231, 314, 109], 22, 74, honey)
    for (let $_ = 0; $_ < 11; $_++) {
      const offset = $_ * 24
      const height = 504 - offset * 0.75
      casework.block(side * offset, height, 112, 37, 10, 242, cherry, 2, [0, 0, -side * 0.644])
      casework.oval(side * offset, height - 46, 226, 15, 15, 7, fir, [], 10)
      gilt.oval(side * offset, height - 46, 234, 3.6, 3.6, 2, cream, [], 8)
    }
    for (let $_ = 0; $_ < 7; $_++) {
      const y = 240 + $_ * 19
      casework.oval(
        x,
        y,
        193,
        6,
        13,
        4,
        $_ % 2 ? 0xbd5836 : 0x85ab77,
        [0, 0, side * ($_ % 2 ? -0.67 : 0.67)],
        10,
      )
    }
    gilt.stroke(
      [
        [x, 234, 197],
        [x - side * 7, 278, 197],
        [x, 328, 197],
        [x + side * 3, 362, 197],
      ],
      1.2,
      brass,
    )
    // Two pinecone weights on fine double chains, at different heights.
    const bottom = side === 1 ? -497 : -385
    const chainX = side * 178
    for (const offset of [-5, 5]) {
      gilt.rail([chainX + offset, -148, 87], [chainX + offset, bottom, 87], 2.4, 2.4, brass, 0)
      for (let y = -156; y > bottom; y -= 13) gilt.oval(chainX + offset, y, 87, 2.4, 4.7, 2.2, brass, [], 6)
    }
    const cone = casework.at(chainX, bottom, 87)
    cone.oval(0, -61, 0, 31, 66, 31, walnut)
    for (let row = 0; row < 9; row++) {
      const radius = 30 * sin(0.42 + 0.29 * row)
      for (let $_ = 0; $_ < 8; $_++) {
        const angle = (($_ + row * 0.5) * PI) / 4
        cone
          .at(0, -16 - row * 12, 0, [0, angle, 0])
          .oval(0, 0, radius, 11, 15, 7, row % 2 ? 0xb16a2e : 0x8f4a21, [0.38, 0, 0], 8)
      }
    }
  }
  casework.block(0, 401, 165, 143, 34, 64, fir)
  gilt.block(0, 387, 195, 147, 5, 7, brass)
  for (let $_ = 0; $_ < 8; $_++) gilt.at(0, 423, 237, [0, 0, ($_ * PI) / 4]).oval(0, 13, 0, 5, 14, 4, brass)
  casework.oval(0, 423, 240, 8, 8, 5, cherry)
  casework.mount(position, PI / 2)
  gilt.mount(position, PI / 2, true)
}

function shutter(perch, side) {
  const panel = new Carving()
  const face = panel.at(-side * 33, 0, 0)
  face.block(0, 0, 0, 65, 157, 11, walnut)
  for (const offset of [-1, 0, 1])
    face.block(offset * 20, 0, 6, 19, 146, 5, offset === 0 ? 0x9c432b : 0xb35436)
  for (const y of [-59, 59]) {
    face.block(0, y, 10, 63, 9, 5, honey)
    face.block(side * 14, y, 14, 39, 6, 4, ebony)
    face.oval(0, y, 17, 3, 3, 2, brass)
  }
  for (const direction of [-1, 1]) {
    face.oval(direction * 7, 5, 11, 10, 19, 3, brass, [0, 0, -direction * 0.6])
    face.oval(direction * 6, 5, 14, 8, 16, 2, cherry, [0, 0, -direction * 0.6])
  }
  face.oval(-side * 21, -27, 15, 5, 5, 6, brass)
  return panel.movable(perch, 66 * side, 303, 193)
}

function bird(perch) {
  const slide = new T.Group()
  slide.position.y = 225
  perch.add(slide)
  const plumage = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.44 })
  const body = new Carving()
  const grey = 0x435971
  body.block(0, 0, -40, 51, 6, 126, honey)
  body.oval(0, 56, -4, 35, 42, 46, grey, [0.36, 0, 0], 24)
  body.oval(0, 53, 13, 32, 36, 33, cream, [0.36, 0, 0], 22)
  body.oval(0, 65, 18, 31, 25, 27, 0xd38648)
  for (let row = 0; row < 3; row++) {
    const y = 35 + row * 8
    body.stroke(
      [
        [-19, y, 33],
        [-11, y + 3, 40],
        [0, y, 43 + row * 2],
        [11, y + 3, 40],
        [19, y, 33],
      ],
      1.9,
      0x6e5244,
    )
  }
  for (const side of [-1, 1]) {
    body.rail([side * 11, 7, 0], [side * 13, 23, 3], 6, 5, honey)
    for (const dx of [-5, 0, 5]) body.rail([side * 11, 9, 2], [side * 11 + dx, 6, 18], 3.5, 3.5, brass)
    for (let $_ = 0; $_ < 3; $_++) body.oval(side * ($_ * 6), 49, -55, 7, 6, 39, grey, [0.23, 0.19 * side, 0])
  }
  body.movable(slide, 0, 0, 0, plumage)
  const wings = [-1, 1].map((side) => {
    const wing = new Carving()
    wing.oval(0, -11, -14, 12, 23, 37, grey, [-0.18, 0, 0])
    for (let $_ = 0; $_ < 5; $_++) {
      const feather = wing.at(side * 6, -5 - $_ * 6, -16, [0.33 - $_ * 0.14, 0, 0])
      feather.oval(0, 0, -6, 5, 7, 34, $_ % 2 ? 0x1d334b : 0x314661)
      feather.oval(0, 0, -34, 4, 4, 6, cream)
    }
    return wing.movable(slide, side * 28, 78, 5, plumage)
  })
  const skull = new Carving()
  skull.oval(0, 0, 0, 35, 33, 35, grey, [], 26)
  skull.oval(0, -10, 8, 32, 23, 29, 0xe0d1b3)
  const head = skull.movable(slide, 0, 103, 34, plumage)
  const eyes = new T.MeshStandardMaterial({ color: brass, roughness: 0.27 })
  const cleanBrass = eyes.color.clone(),
    tarnished = new T.Color(0x4f3e34)
  const pupils = new Carving()
  for (const side of [-1, 1]) {
    const eye = new T.Mesh(new T.SphereGeometry(10, 18, 12), eyes)
    eye.position.set(20 * side, 1, 24)
    head.add(eye)
    pupils.oval(22 * side, 1, 29, 6, 7, 6, 0x110f16)
    pupils.oval(22 * side - 1, 4, 34, 2.2, 2.2, 2, cream)
  }
  pupils.movable(head, 0, 0, 0)
  function beak(upper) {
    const beak = new Carving()
    beak.add(
      new T.ConeGeometry(13, 34, 9)
        .rotateX(PI / 2)
        .scale(1, 0.61, 1)
        .translate(0, 0, 14),
      upper ? 0xffb436 : 0xe27324,
    )
    return beak.movable(head, 0, upper ? -1 : -12, 32)
  }
  beak(true)
  const jaw = beak(false)
  return (out, beat, evil, t) => {
    slide.visible = out > 0
    if (!slide.visible) return
    slide.position.z = 148 + out * 128
    slide.scale.z = 0.35 + 0.65 * out
    // In the other world the little wooden bird holds its head dead still.
    head.rotation.set(0.24 + 0.1 * beat * (1 - evil), 0.31 * sin(4 * t) * (1 - evil), evil * 0.24)
    jaw.rotation.x = 0.13 + beat * 0.67
    const spread = beat * (1.28 - evil * 1.04)
    wings[0].rotation.z = -spread
    wings[1].rotation.z = spread
    plumage.color.setRGB(1 - 0.78 * evil, 1 - 0.94 * evil, 1 - 0.87 * evil)
    eyes.emissive.setRGB(0.15 * (1 - evil), 0.05 * (1 - evil), 0)
    eyes.color.lerpColors(cleanBrass, tarnished, evil)
    plumage.emissive.setRGB(0.021 * evil, 0.003, 0.005 + 0.013 * evil)
  }
}

// The brass darkens where fingers would never have polished it. Map the
// patina in the bob's own coordinates so it swings with the engraving.
function tarnish(pendulum) {
  pendulum.material.onBeforeCompile = (shader) => {
    shader.uniforms.oxidation = { value: air }
    shader.uniforms.spell = mischief
    shader.vertexShader =
      'varying vec3 bob;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      bob=vec3((position.xy+vec2(0.,.25))/.061,position.z);`,
      )
    shader.fragmentShader =
      'varying vec3 bob; uniform sampler2D oxidation; uniform float spell;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float scale=texture2D(oxidation,bob.xy*.27).r;
        float pits=texture2D(oxidation,bob.xy*1.53).r;
        float radius=length(bob.xy);
        float relief=bob.z-.0165*sqrt(max(0.,1.-radius*radius));
        float polished=smoothstep(.0004,.0017,relief);
        float brassWear=smoothstep(.29,.81,scale*.57+pits*.28+.24*radius);
        vec3 oxide=mix(vec3(.36,.145,.045),vec3(.018,.043,.038),brassWear);
        float age=spell*(1.-.86*polished);
        diffuseColor.rgb=mix(diffuseColor.rgb,oxide,age);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor+=.52*brassWear*age;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        totalEmissiveRadiance*=mix(.17*(1.-brassWear),.39,polished);`,
        )
  }
}

export function cuckoo(movement, pendulum) {
  crown(movement.position.toArray())
  const perch = new T.Group()
  perch.scale.setScalar(0.001)
  movement.add(perch)
  const left = shutter(perch, -1),
    right = shutter(perch, 1)
  const sing = bird(perch)
  tarnish(pendulum)
  const smooth = T.MathUtils.smoothstep
  return (t, phase) => {
    const open = smooth(phase, -1.8, -0.95) * (1 - smooth(phase, 2.7, 3.52))
    const out = smooth(phase, -1.8, -0.22) * (1 - smooth(phase, 1.84, 3.52))
    const angle = open * 1.99
    left.rotation.y = -angle
    right.rotation.y = angle
    if (!open && !out) {
      sing(0, 0, 0, t)
      return
    }
    const note = (on, duration) =>
      smooth(phase, on - 0.04, on + 0.07) * (1 - smooth(phase, on + duration - 0.11, on + duration))
    const beat = note(0, 0.34) + note(0.44, 0.52)
    sing(out, beat, mischief.value, t)
  }
}
