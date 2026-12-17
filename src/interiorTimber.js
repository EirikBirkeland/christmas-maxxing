import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { put, box, rod, wood, canvasMap, noise, sin, cos } from './world.js'

// One small sample of varnish for all the joinery. The three channels
// carry fine cuts, mottling in the old finish and broader patches of wax.
const finish = canvasMap(768, (ctx, n) => {
  const pixels = ctx.createImageData(n, n)
  let seed = 198040
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n
      const i = (y * n + x) * 4
      pixels.data[i] = random() ** 12 * 28
      pixels.data[i + 1] = 111 + 91 * noise.noise(41 * u, 105 * v, 8) + 29 * random()
      pixels.data[i + 2] = 124 + 145 * noise.noise(3 * u, 5 * v, 2) + 60 * noise.noise(12 * u, 21 * v, 6)
      pixels.data[i + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 1670; i++) {
    const x = n * random(),
      y = n * random()
    const a = (random() - 0.5) * (i % 4 ? 0.42 : 4.2)
    const length = 2 + 81 * random() ** 5
    ctx.strokeStyle = 'rgba(248,61,90,' + (0.13 + random() * 0.62) + ')'
    ctx.lineWidth = 0.4 + random() * 1.12
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + length * cos(a), y + length * sin(a))
    ctx.stroke()
  }
})
finish.wrapS = finish.wrapT = T.MirroredRepeatWrapping
finish.anisotropy = 4

// In the solid wood, the cut continues around a radius instead of starting
// afresh at every face. The upper edges lose stain first. The finish wears
// thin on the nosing of the stairs and darkens to a gloss on a handrail.
const timber = wood.clone()
timber.bumpScale = 0.00125
timber.onBeforeCompile = (shader) => {
  shader.uniforms.lacquer = { value: finish }
  const varying = 'varying vec3 corner, board, section; varying vec2 polishUV;\n'
  shader.vertexShader =
    varying +
    'attribute vec3 work;\n' +
    shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
    #include <uv_vertex>
    vec3 extents=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 point=position*extents;
    vec3 grain=extents.z>max(extents.x,extents.y)?point.zxy:(extents.y>extents.x?point.yxz:point.xzy);
    vec3 dir=instanceMatrix[3].xyz;
    vec2 shift=fract(vec2(dot(dir,vec3(.63,3.77,4.21)),dot(dir,vec3(2.16,5.62,.37))));
    vMapUv=vec2(grain.x*.54,grain.y*2.62+grain.z*1.34)+shift;
    vBumpMapUv=vMapUv;
    polishUV=vec2(grain.x,grain.y+.6*grain.z)*1.43+shift.yx;
    corner=point;
    board=extents;
    section=work;
  `,
    )
  shader.fragmentShader =
    varying +
    'uniform sampler2D lacquer;\n' +
    shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 g=texture2D(lacquer,polishUV).rgb;
      float fibre=texture2D(map,vMapUv*vec2(2.1,3.25)+.41).g;
      vec3 room=board*.5-abs(corner);
      float lip=max(min(room.x,room.y),min(max(room.x,room.y),room.z));
      vec3 local=corner/board;
      float upper=smoothstep(-.21,.41,local.y);
      float exposed=1.-smoothstep(.001,.014,lip);
      float polish=upper*section.x*(.44+.66*g.b);
      float stepped=section.y*(1.-smoothstep(-.5,-.21,local.x))*(1.-smoothstep(.31,.49,abs(local.z)));
      float scuff=clamp((g.g+.54*g.b-.42)*1.8,0.,1.);
      float worn=exposed*(.29+.36*upper+.42*stepped)*scuff;
      vec3 raw=vec3(.62,.316,.127);
      diffuseColor.rgb*=clamp(.16+1.02*fibre+.33*(g.g-.51)+.17*(g.b-.5),.39,1.24);
      diffuseColor.rgb*=1.-.13*polish-.055*(1.-upper);
      diffuseColor.rgb=mix(diffuseColor.rgb,raw, .13*stepped+.34*worn+.22*g.r);
      // Chips in a painted door show a line of bare pine at the arris.
      diffuseColor.rgb=mix(diffuseColor.rgb,raw,min(1.,abs(section.z))*exposed*.43*smoothstep(.37,.78,g.g*g.b*1.76));
      if(abs(section.z)>1.5 && local.z>.45){
        vec2 nearKnob=corner.xy-vec2(.186*sign(section.z),.18);
        float thumb=1.-smoothstep(.027,.106,length(nearKnob*vec2(.93,.81)));
        polish+=.87*thumb;
        float rubbed=smoothstep(.42,.77,g.g*.58+g.b*.49);
        diffuseColor.rgb=mix(diffuseColor.rgb,raw,.26*thumb*rubbed);
      }
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.61+.25*(.5-g.b)+.18*g.r-.235*polish-.19*stepped-.08*worn,.265,.84);
    `,
      )
}

// Keep the radii in metres, including on long, thin boards. Identical
// sizes share a mesh. A change of stair width just makes a new profile.
const profiles = new Map()
const finishByUse = {
  panel: [0.23, 0, 0],
  rail: [1, 0, 0],
  step: [0.51, 1, 0],
  paint: [0.41, 0, 1],
  leftKnob: [0.41, 0, -2],
  rightKnob: [0.41, 0, 2],
}
export function plank(x, y, z, w, h, d, tint, radius = 0.006, use = 'panel', rotation) {
  const key = [w, h, d, radius, use].join('/')
  if (!profiles.has(key)) {
    const shape = new RoundedBoxGeometry(w, h, d, 2, radius)
    shape.scale(1 / w, 1 / h, 1 / d)
    const count = shape.attributes.position.count
    const work = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) work.set(finishByUse[use], 3 * i)
    shape.setAttribute('work', new T.BufferAttribute(work, 3))
    profiles.set(key, shape)
  }
  put(profiles.get(key), timber, tint, [x, y, z], [w, h, d], rotation)
}

// Fitted boards above a recessed apron. Leave the upper plane fixed so
// the dinner service, runner and candle bases still sit on the same surface.
export function tableTop(x, top, z, width, depth, n) {
  const thickness = 0.056,
    span = depth / n
  // A tongue behind the hairline joins also closes the top in the box-only lamp shadow pass.
  box(x, top - 0.029, z, width - 0.026, 0.037, depth - 0.026, 0x552a1d, wood)
  const cuts = [0xa35e37, 0xae693e, 0xa15d36, 0xa5643b, 0xa86439, 0x995632]
  for (let i = 0; i < n; i++) {
    const at = z - depth * 0.5 + span * (i + 0.5)
    plank(x, top - thickness / 2, at, width, thickness, span - 0.00065, cuts[i % cuts.length], 0.003, 'rail')
  }
  const apron = top - 0.115
  for (const side of [-1, 1]) {
    const u = x + side * (width * 0.5 - 0.132),
      v = z + side * (depth * 0.5 - 0.093)
    plank(u, apron, z, 0.042, 0.119, depth - 0.16, 0x763d24, 0.005)
    plank(x, apron, v, width - 0.235, 0.119, 0.042, 0x803f24, 0.005)
    plank(x, apron - 0.034, v + side * 0.021, width - 0.273, 0.008, 0.008, 0xbb7846, 0.003)
    for (const end of [-1, 1]) {
      const joint = x + end * (width * 0.5 - 0.186)
      for (const h of [0.021, -0.012]) {
        const pin = v + side * 0.022
        rod([joint, apron + h, v], [joint, apron + h, pin], 0.0065, 0xc8844f, wood)
      }
    }
  }
}
