import { sparseGrid } from './detail.js'
import { estate } from './estate.js'
import * as T from 'three'
import { scene, ground, roadDistance, noise, box, rod, orb, snow, wood, gold, frost, block } from './world.js'
import { roadSlope, roadX } from './roadPath.js'
import { air } from './atmosphere.js'
import { mischief } from './spell.js'
import { tracks, remainingPrint } from './tracks.js'
import { accumulation } from './evening.js'

export { roadX }
export const headlamps = new T.Vector4(0, 0, 0, 0)

const { smoothstep } = T.MathUtils
const { cos, sin, PI } = Math
const shoulders = [-1, 1]

// Each road station is measured along the bend. This keeps the distance
// between tyre tracks, the width of the verge and the driving speed constant.
function station(z, offset) {
  const d = roadSlope(z)
  const step = offset / Math.hypot(1, d)
  return [roadX(z) + step, z - step * d]
}

export function pavement(x, z, offset = roadDistance(x, z)) {
  const distance = Math.abs(offset)
  const ridges = noise.noise(x * 1.4, z * 0.47, 71)
  const toe = 2.37 + 0.12 * ridges
  const bank = smoothstep(distance, toe, toe + 0.48) * (1 - smoothstep(distance, toe + 0.49, 4.18))
  const verge = bank * (0.39 + 0.2 * ridges + 0.13 * noise.noise(x * 6, z * 2.2, 34))
  const crown = 0.117 - 0.018 * Math.min(distance, 2) + 0.006 * ridges
  const rut = Math.abs(Math.abs(distance - 1.14) - 0.735)
  return (
    ground(x, z) +
    crown +
    verge -
    0.012 * (1 - smoothstep(rut, 0.075, 0.25)) -
    smoothstep(distance, 3.49, 4.24) * 0.19
  )
}

const crust = new T.MeshStandardMaterial({ color: 0xe2ecfb, roughness: 0.83 })
crust.onBeforeCompile = (shader) => {
  shader.uniforms.passing = { value: headlamps }
  shader.uniforms.roadNoise = { value: air }
  shader.uniforms.spell = mischief
  shader.uniforms.boots = { value: tracks }
  shader.uniforms.snowpack = accumulation
  shader.vertexShader =
    'varying vec2 road, metres;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      'road=position.xz; metres=uv;\n#include <project_vertex>',
    )
  shader.fragmentShader =
    `
    varying vec2 road, metres;
    uniform vec4 passing;
    uniform sampler2D roadNoise, boots;
    uniform float spell, snowpack;

    // Fluted reflector, slightly dipped beam and a glint of wet ice.
    float dipped(vec2 p, float ice){
      float s=max(.0,p.y);
      float cone=p.x/(.22+.31*s);
      float bloom=exp(-cone*cone*1.72);
      float streak=exp(-cone*cone*24.)*ice;
      return smoothstep(.03,2.55,s)*(bloom+.86*streak)*(1.-smoothstep(8.,21.,s))/(1.+.037*s*s);
    }
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float d=metres.x, s=metres.y;
    float clumps=texture2D(roadNoise,metres*vec2(.58,.38)).r;
    float grit=texture2D(roadNoise,metres*2.2).r;
    float scrape=texture2D(roadNoise,metres*vec2(1.19,.065)).r;
    float curve=sin(s*.226)*.033+.042*(scrape-.5);
    float width=abs(d+curve);
    float rut=abs(width-1.14)-.735;
    float rubber=1.-smoothstep(.087,.143,abs(rut));
    float slush=1.-smoothstep(.12,.52+clumps*.12,abs(rut));
    float tread=cos((s-.61*abs(rut))*118.);
    float ridge=1.-smoothstep(.009,.024,abs(abs(rut)-.116));
    float lane=1.-smoothstep(2.21,2.59,width+.16*clumps);
    float rime=.93+.26*(clumps-.5)+.33*(grit-.5);
    float compacted=.76+.26*(scrape-.5)-.39*slush-rubber*(.24+.072*tread)+ridge*.15;
    vec4 stamp=texture2D(boots,(road-vec2(0.,5.))/64.+.5);
    vec2 boot=stamp.rg*${remainingPrint};
    outgoingLight*=rime*mix(1.,max(.104,compacted),lane)*(1.-.42*boot.r+.12*boot.g);
    if(passing.w>0.){
      vec2 forward=vec2(sin(passing.z),cos(passing.z));
      vec2 delta=road-passing.xy;
      vec2 local=vec2(dot(delta,vec2(forward.y,-forward.x)),dot(delta,forward));
      vec2 under=max(abs(local)-vec2(.87,2.12),vec2(0.));
      float shadow=.9*exp(-dot(under,under)*5.);
      outgoingLight*=1.-shadow*passing.w;
      float ice=rubber*(.41+grit);
      float low=dipped(local-vec2(.583,2.29),ice)+dipped(local-vec2(-.583,2.29),ice);
      vec2 tail=(vec2(abs(local.x),local.y)-vec2(.706,-2.87))*vec2(1.18,.72);
      vec3 bulbs=mix(vec3(1.,.740,.421),vec3(.51,.69,.78),spell);
      vec3 bounce=low*bulbs*(.8+.48*grit)*(1.-.53*slush);
      outgoingLight+=passing.w*(bounce+vec3(.221,.003,.002)*exp(-dot(tail,tail)));
    }
    #include <opaque_fragment>
  `,
    )
}

function roadbed() {
  const points = [],
    uv = [],
    triangles = []
  const spacing = 0.25
  const columns = 69
  // Continue both ends into the forest visible during the high jump.
  let length = 0
  for (let z = -74; z <= 61; z += spacing) {
    length += spacing * Math.hypot(1, roadSlope(z - spacing / 2))
    for (let column = 0; column < columns; column++) {
      const d = column * 0.125 - 4.25
      const [x, worldZ] = station(z, d)
      const index = points.length / 3
      points.push(x, pavement(x, worldZ, d), worldZ)
      uv.push(d, length)
      if (column && index >= columns)
        triangles.push(index - columns - 1, index - 1, index, index - columns - 1, index, index - columns)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  sparseGrid(geometry, columns - 1, points.length / 3 / columns - 1, 2, 2)
  const surface = new T.Mesh(geometry, crust)
  surface.receiveShadow = true
  scene.add(surface)
}

roadbed()

// The passing vehicle casts no shadow-map updates and adds no light slots.
// The road receives the dipped beams above. These two thin veils scatter
// their light in the drifting snow, with a stronger lobe facing the viewer.
function mist() {
  const beam = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    uniforms: { passing: { value: headlamps }, spell: mischief },
    vertexShader: `
      varying vec2 ray;
      varying float facing;
      void main(){
        vec3 eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        float z=uv.y*12.;
        float s=uv.x*2.-1.;
        vec2 axis=normalize(eye.xy+vec2(0.,.001));
        vec2 crossRay=vec2(-axis.y,axis.x);
        vec2 span=vec2(.16+.37*z,.12+.128*z);
        float width=1./length(crossRay/span);
        vec3 center=vec3(0.,-.072*z,z);
        vec3 p=center+vec3(crossRay*s*width,0.);
        ray=vec2(s,z);
        facing=max(0.,normalize(eye-center).z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec2 ray;
      varying float facing;
      uniform vec4 passing;
      uniform float spell;
      void main(){
        float falloff=exp(-.341*ray.y)*(1.-smoothstep(8.,12.,ray.y));
        float intensity=(.107+.328*pow(facing,8.))*exp(-4.1*ray.x*ray.x)*falloff;
        vec3 light=mix(vec3(1.,.76,.48),vec3(.53,.73,.81),spell);
        gl_FragColor=vec4(light,intensity*passing.w);
      }
    `,
  })
  for (const side of shoulders) {
    const glow = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 24), beam)
    glow.position.set(0.58 * side, 0.683, 2.34)
    glow.frustumCulled = false
    wagon.body.add(glow)
  }
}

function lane(direction) {
  const points = []
  for (let z = -48; z <= 48; z++) {
    const [x, worldZ] = station(z, -direction * 1.14)
    points.push(new T.Vector3(x, ground(x, worldZ) + 0.085, worldZ))
  }
  const path = new T.CatmullRomCurve3(points)
  path.arcLengthDivisions = 512
  const origin = path.getLengths()[256]
  const length = path.getLength()
  return (distance, point) =>
    path.getPointAt(T.MathUtils.clamp((origin + direction * distance) / length, 0, 1), point)
}

// The warm rear lamps catch puffs of fine snow thrown by the back wheels.
function spray(body) {
  const clock = { value: 0 }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(96 * 3), 3))
  const powder = new T.Points(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock, passing: { value: headlamps } },
      vertexShader: `
      varying float alpha, distanceBehind;
      uniform float clock;
      void main(){
        float index=float(gl_VertexID);
        float side=mod(index,2.)*2.-1.;
        float size=fract(index*.77337);
        float t=fract(clock*1.87+index*.03195);
        float loft=.33+.4*fract(index*.431);
        float x=side*(.737+(.87*size-.27)*t);
        distanceBehind=(2.6+loft)*t;
        vec3 point=vec3(x,.044+loft*t*(1.-.57*t),-1.588-distanceBehind);
        vec4 view=modelViewMatrix*vec4(point,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((72.+246.*t)/-view.z,1.,112.);
        alpha=.122*(1.-t);
      }
    `,
      fragmentShader: `
      varying float alpha,distanceBehind;
      uniform vec4 passing;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float falloff=exp(-dot(uv,uv)*19.);
        vec3 tint=vec3(.22,.266,.327)+vec3(.39,.02,.01)*exp(-abs(1.31-distanceBehind));
        gl_FragColor=vec4(tint,alpha*falloff*passing.w);
      }
    `,
    }),
  )
  powder.frustumCulled = false
  body.add(powder)
  return clock
}
const wagon = estate()
const plume = spray(wagon.body)
scene.add(wagon.body)
wagon.body.visible = false
mist()
const south = lane(1),
  north = lane(-1)
const front = new T.Vector3(),
  rear = new T.Vector3(),
  next = new T.Vector3()

// The two roadside presets can bring the next distant pass forward.
// Leave a car that is already on the road alone.
let offset = 0
export function cueTraffic(time) {
  if (!wagon.body.visible) offset = 17.5 - time
}
export function traffic(time) {
  const t = time + offset
  const pass = Math.round((t - 22) / 58)
  const distance = (t - 22 - pass * 58) * 7.5
  const route = pass % 2 ? north : south
  const extent = (pass % 2 ? -distance : distance) > 0 ? 57 : 46
  const intensity = 1 - smoothstep(Math.abs(distance), extent - 9, extent)
  wagon.body.visible = intensity > 0
  if (!wagon.body.visible) {
    headlamps.w = 0
    return
  }
  route(distance + 1.356, front)
  route(distance - 1.364, rear)
  route(distance + 4.076, next)
  const center = wagon.body.position.lerpVectors(front, rear, 0.5)
  const yaw = Math.atan2(front.x - rear.x, front.z - rear.z)
  const pitch = -Math.atan2(front.y - rear.y, 2.72)
  const turn = Math.atan2(next.x - front.x, next.z - front.z) - yaw
  wagon.body.rotation.set(pitch, yaw, 0, 'YXZ')
  wagon.roll(distance, Math.sin(turn), intensity)
  plume.value = t
  headlamps.set(center.x, center.z, yaw, intensity)
}

// Thin red brøytestikker mark the buried edges for the snowplough.
// Individual bands catch the headlights shortly before a car goes by.
const reflector = new T.MeshBasicMaterial({ color: 0xa3b2ca })
reflector.onBeforeCompile = (shader) => {
  shader.uniforms.passing = { value: headlamps }
  shader.vertexShader =
    'uniform vec4 passing; varying float flash;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec2 delta=instanceMatrix[3].xz-passing.xy;
      vec2 aim=vec2(sin(passing.z),cos(passing.z));
      float range=dot(delta,aim);
      float side=abs(dot(delta,vec2(aim.y,-aim.x)));
      flash=passing.w*smoothstep(.5,4.,range)*(1.-smoothstep(13.,24.,range))*(1.-smoothstep(.8,2.+max(0.,range*.36),side));
      #include <project_vertex>`,
    )
  shader.fragmentShader =
    'varying float flash;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight=outgoingLight*.32+flash*vec3(3.1,2.6,1.82);\n#include <opaque_fragment>',
    )
}
function stakes() {
  for (const side of shoulders) {
    for (const stationZ of [-40, -30, -20, -9, 1, 11, 21, 29, 36, 42, 47]) {
      const [x, z] = station(stationZ + side * 0.51, 2.72 * side)
      const base = ground(x, z)
      const tilt = 0.068 * sin(z * 0.76)
      const mark = (y) => [x + tilt * y, base + y, z]
      rod(mark(-0.11), mark(1.58), 0.016, 0xdd3515)
      rod(mark(1.367), mark(1.472), 0.0167, 0xffffff, reflector)
      rod(mark(1.35), mark(1.367), 0.0167, 0x353848)
      rod(mark(1.472), mark(1.489), 0.0167, 0x353848)
    }
  }
}

// A single, unlit telephone line, with porcelain insulators and a shallow
// catenary between the poles along the wooded side of the road.
function lines() {
  let last
  for (const z of [-49, -29, -11, 9, 25, 36, 45]) {
    const [x, wz] = station(z, -3.51)
    const base = ground(x, wz)
    const top = base + 5.42
    const anchored = [x, top, wz]
    rod([x, base - 0.23, wz], anchored, 0.102, 0x543b2c, wood)
    box(x, top - 0.235, wz, 1.121, 0.107, 0.136, 0x534234, wood)
    box(x, top - 0.173, wz, 1.118, 0.035, 0.141, frost, snow)
    orb(x, top + 0.041, wz, 0.119, frost, snow, 0.067)
    for (const side of shoulders) {
      const end = x + side * 0.412
      rod([x, top - 0.639, wz], [end, top - 0.243, wz], 0.017, 0x36404a)
      rod([end, top - 0.18, wz], [end, top + 0.015, wz], 0.024, 0x36404a)
      for (const y of [-0.085, -0.053, -0.021])
        rod([end, top + y, wz], [end, top + y + 0.022, wz], 0.049, 0xaac1bd)
      if (!last) continue
      const point = (u) => [
        last[0] * (1 - u) + x * u + side * 0.412,
        last[1] * (1 - u) + top * u - (3.54 + side * 0.14) * u * (1 - u),
        last[2] * (1 - u) + wz * u,
      ]
      for (let i = 0; i < 15; i++) rod(point(i / 15), point((i + 1) / 15), 0.009, 0x171d29)
    }
    last = anchored
  }
}

function letterbox() {
  const [x, z] = station(5.74, 3.65)
  const y = ground(x, z)
  const paint = 0xbb1c28
  block(x, z, 0.296, 0.413)
  box(x, y + 0.616, z, 0.103, 1.54, 0.103, 0x896345, wood)
  box(x - 0.135, y + 1.277, z, 0.249, 0.474, 0.339, paint, gold)
  box(x - 0.267, y + 1.259, z, 0.016, 0.346, 0.296, 0x91151f, gold)
  box(x - 0.277, y + 1.261, z, 0.007, 0.325, 0.279, paint, gold)
  box(x - 0.14, y + 1.539, z, 0.291, 0.055, 0.379, 0x74222b, gold, [0, 0, 0.174])
  orb(x - 0.14, y + 1.578, z, 0.168, frost, snow, 0.074, 0.208)
  box(x - 0.285, y + 1.38, z, 0.03, 0.04, 0.239, 0x2c2331)
  box(x - 0.293, y + 1.243, z, 0.014, 0.082, 0.131, 0xf4e6b3, gold)
  for (const side of shoulders) {
    rod([x - 0.304, y + 1.28, z + 0.063 * side], [x - 0.304, y + 1.239, z], 0.004, 0x775a33)
    box(x - 0.131, y + 1.49, z + 0.181 * side, 0.313, 0.057, 0.02, paint, gold, [0, 0, 0.174])
  }
  rod([x - 0.282, y + 1.145, z], [x - 0.29, y + 1.145, z], 0.019, 0xe5be62, gold)
}
stakes()
lines()
letterbox()
