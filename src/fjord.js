import { sparseGrid } from './detail.js'
import * as T from 'three'
import { scene, camera, renderer, noise, sin, cos, PI } from './world.js'
import { air } from './atmosphere.js'
import { light, sun } from './evening.js'
import { clock, mischief } from './spell.js'

const level = -5.25
const uniforms = {
  sky: { value: light },
  sunRay: { value: sun },
  wind: { value: air },
  midnight: mischief,
  waterLevel: { value: level },
  seconds: clock,
}
const bank = new T.Scene()
const shoreline = (x) => 85 + 6 * sin(x * 0.112) + 2.4 * cos(x * 0.305) + 10 * Math.cos(x * 0.041)
const ridge = (x, z) => {
  const u = x * 0.042,
    v = z * 0.049
  const fjell = noise.noise(u * 0.32, v * 0.46, 1.3)
  const snow = noise.noise(u * 2.1, v * 1.51, 3.6)
  const fold = noise.noise(u, v, 7.7)
  const crags = Math.abs(noise.noise(u * 3, v * 1.86, 6.2))
  const gully = noise.noise(u * 6, v * 4.8, 2.04)
  return 24 * fjell + 8.2 * fold + 2.85 * snow - 2.28 * crags + 1.19 * gully
}
function altitude(x, z) {
  const hill = ridge(x, z)
  const inland = z - shoreline(x)
  const slip = T.MathUtils.smoothstep(inland, -2, 4)
  const face = T.MathUtils.smoothstep(inland, 8, 39)
  const back = T.MathUtils.smoothstep(z, 115, 177)
  const valley = 0.51 + 0.49 * T.MathUtils.smoothstep(Math.abs(x - 11 - 0.42 * (z - 104)), 0, 37)
  const peak = Math.max(4, 18 + hill) * face + back * (19 + 0.67 * hill + 6 * cos(0.07 * x))
  return level - 2 + slip * (3.3 + 0.058 * hill) + Math.max(0, inland) * 0.136 + peak * valley
}

const hills = new T.PlaneGeometry(1, 1, 568, 168)
const vertices = hills.attributes.position
for (let index = 0; index < vertices.count; index++) {
  const station = vertices.getX(index) * 306
  const x = station + Math.sign(station) * Math.max(0, Math.abs(station) - 127) ** 2 * 0.42
  const distance = vertices.getY(index) + 0.5
  const z = shoreline(x) - 4 + 118 * distance + 260 * Math.max(0, (distance - 0.82) / 0.18) ** 2
  vertices.setXYZ(index, x, altitude(x, z), z)
}
hills.computeVertexNormals()
sparseGrid(hills, 568, 168, 2, 2)

const atmosphere = `
  uniform vec4 sky;
  uniform vec3 sunRay;
  uniform sampler2D wind;
  uniform float midnight,waterLevel;
  vec3 fogColor(){
    vec3 c=mix(vec3(.107,.177,.301),vec3(.78,1.06,1.46),sky.x);
    return mix(mix(c,vec3(.56,.267,.31),sky.y*.95),vec3(.053,.075,.095),midnight);
  }
  vec3 mist(vec3 c,vec3 p){
    float low = exp(-.16*max(p.y-waterLevel,0.));
    float depth = smoothstep(74.,217.,length(p.xz));
    return mix(c,fogColor(),.044+.11*low+.52*depth);
  }
`
const relief = new T.ShaderMaterial({
  uniforms,
  side: T.DoubleSide,
  vertexShader: `
    varying vec3 point,n;
    void main(){ point=position; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.); }
  `,
  fragmentShader: `
    varying vec3 point,n;
    ${atmosphere}
    void main(){
      if(point.y<waterLevel)discard;
      vec2 p=vec2(point.x+point.z*.43, point.y);
      vec2 q=point.xz*.061;
      float rock=texture2D(wind, p*vec2(.24,.088)).r;
      float vein=texture2D(wind, p*vec2(.065,.135)).r;
      float crust=texture2D(wind,q*4.41).r;
      float height=point.y-waterLevel;
      vec3 norm=normalize(n);
      if(norm.y<0.) norm*=-1.;
      float snowLine=smoothstep(1.,26.,height);
      float t=norm.y+.54*(vein-.5)+.43*(rock-.5)+.19*(crust-.5);
      float snow=smoothstep(.86,1.,t+.44*snowLine);
      float shade=.41+.65*max(dot(norm,normalize(vec3(-.8,.48,-.21))),0.);
      float mica=.66+.61*rock+.24*vein;
      vec3 blue=mix(vec3(.014,.029,.059)*mica,vec3(.207,.317,.512),snow);
      vec3 day=mix(vec3(.076,.126,.212)*mica,vec3(.76,.88,1.14),snow);
      vec3 c=mix(blue,day,sky.x)*shade;
      c=mix(c,c*vec3(.87,.54,.68)+vec3(.74,.25,.12)*snow*smoothstep(16.,38.,height)*shade,sky.y);
      c=mix(c,c*vec3(.71,.72,.61),midnight);
      gl_FragColor=vec4(mist(c,point),1.);
    }`,
})
bank.add(new T.Mesh(hills, relief))

// Group the distant stave church, crofts and runs of forest into a single
// coloured mesh. The small windows light in waves across the inlet.
let positions = [],
  tones = [],
  indices = []
const matrix = new T.Matrix4(),
  placement = new T.Object3D(),
  vertex = new T.Vector3(),
  shade = new T.Color()
const box = new T.BoxGeometry(),
  spire = new T.ConeGeometry(1, 1, 4)
let seed = 5743
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function add(shape, x, y, z, w, h, d, colour, angle = 0, turn = 0) {
  placement.scale.set(w, h, d)
  placement.rotation.set(angle, turn, 0, 'YXZ')
  placement.position.set(x, y, z)
  placement.updateMatrix()
  matrix.copy(placement.matrix)
  shade.setHex(colour)
  const first = positions.length / 3
  const p = shape.attributes.position
  for (let index = 0; index < p.count; index++) {
    vertex.fromBufferAttribute(p, index).applyMatrix4(matrix)
    positions.push(vertex.x, vertex.y, vertex.z)
    tones.push(shade.r, shade.g, shade.b)
  }
  for (const index of shape.index.array) indices.push(first + index)
}
const hamlets = [
  [-32, 4],
  [-27, 10],
  [-19, 4],
  [-12, 7],
  [-7.4, 3.4],
  [-2, 6],
  [9, 4],
  [16, 5],
  [23, 4.5],
  [28, 8],
  [33, 3.8],
  [39, 6],
  [51, 5.7],
  [54, 10],
  [-52, 2],
  [-47, 7],
]
for (const [x, inland] of hamlets) {
  const z = shoreline(x) + inland,
    y = altitude(x, z) - 0.12
  const church = x === -12
  const w = church ? 4.9 : 2.2 + random() * 1.8
  const h = church ? 2.61 : 1.35 + random() * 0.72
  const d = church ? 2.48 : 1.78
  const tint = church || random() < 0.25 ? 0xe2d2b4 : random() < 0.6 ? 0x9b382d : 0x966134
  add(box, x, y + h / 2 - 0.5, z, w, h + 1, d, tint)
  for (const sign of [-1, 1]) {
    add(box, x, y + h + d * 0.158, z + sign * d * 0.263, w + 0.37, 0.23, d * 0.693, 0xd7e3ef, sign * 0.64)
    for (let row = 0; row < 2; row++) {
      const px = x + sign * w * (0.152 + 0.18 * row)
      add(box, px, y + h * 0.59, z - d * 0.5, 0.232, h * 0.35, 0.054, 0xffbb2a)
    }
    add(box, x + sign * w * 0.5, y + h * 0.57, z, 0.035, h * 0.31, 0.31, 0xffbb2a)
  }
  add(box, x + w * 0.28, y + h + 0.54, z - 0.27, 0.26, 1.14, 0.27, 0x4a3936)
  if (church) {
    const steeple = x - 1.27
    add(box, steeple, y + 3.8, z, 1.35, 2.66, 1.35, 0xe7dcca)
    add(box, steeple, y + 4.47, z - 0.688, 0.49, 0.68, 0.072, 0xffbb2a)
    add(spire, steeple, y + 6.49, z, 1.31, 3.1, 1.31, 0x374556, 0, PI * 0.25)
    add(box, steeple, y + 8.21, z, 0.073, 0.92, 0.073, 0xcda572)
    add(box, steeple, y + 8.38, z, 0.59, 0.081, 0.082, 0xcda572)
  }
}
// Broken boughs give the tree line an irregular outline against the snow.
function pine(x, y, z, r, h) {
  const tone = 0.67 + random() * 0.6
  const rings = 6
  for (let ring = 0; ring < rings; ring++) {
    const t = ring / rings
    const width = r * (1 - t * 0.78)
    const base = y + h * (t * 0.84 - 0.12)
    const tx = x + (0.5 - random()) * 0.13 * r
    const seedAngle = random() * PI
    const tip = positions.length / 3
    positions.push(tx, Math.min(y + h, base + 0.41 * h), z)
    tones.push(0.05 * tone, 0.092 * tone, 0.15 * tone)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4 + seedAngle
      const branch = width * (0.74 + random() * 0.41)
      positions.push(x + cos(a) * branch, base + (random() - 0.45) * 0.134 * h, z + sin(a) * branch)
      const frost = random() < 0.67 ? 0.23 : 1
      tones.push(0.066 * frost * tone, 0.092 * frost * tone, 0.15 * frost * tone)
      indices.push(tip, tip + 1 + j, tip + 1 + ((j + 1) % 8))
    }
  }
}
for (let index = 0; index < 2440; index++) {
  const x = 220 * (random() - 0.5)
  const inland = 2 + random() * 25
  if (
    inland < 11 &&
    Math.abs(x) < 58 &&
    (random() < 0.8 || hamlets.some(([u, v]) => Math.abs(u - x) < 2 && inland < v + 1))
  )
    continue
  const z = shoreline(x) + inland,
    y = altitude(x, z)
  const h = 1.1 + 3.74 * random()
  const r = h * (0.099 + 0.082 * random())
  pine(x, y - 0.056, z, r, h)
}
const settlement = new T.BufferGeometry()
settlement.setIndex(indices)
settlement.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
settlement.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
positions = tones = indices = null
const roofs = new T.ShaderMaterial({
  uniforms,
  vertexColors: true,
  side: T.DoubleSide,
  vertexShader: `
    varying vec3 point,shade;
    void main(){
      point=position; shade=color;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,
  fragmentShader: `
    varying vec3 point,shade;
    ${atmosphere}
    void main(){
      vec3 n=normalize(cross(dFdx(point),dFdy(point)));
      float light=.5+.6*max(dot(n,normalize(vec3(-.58,.63,-.33))),0.);
      vec3 c=shade*light*mix(vec3(.157,.26,.42),vec3(.94,1.1,1.27),sky.x);
      c=mix(c,c*vec3(1.24,.61,.61),sky.y);
      if(shade.r>.99){
        float lit=smoothstep(0.,.32,sky.z-.55*fract(sin(floor(point.x*.51))*744.));
        c=mix(vec3(.096,.16,.25),mix(vec3(5.8,2.36,.55),vec3(1.86,.48,.11),midnight),lit);
      }
      gl_FragColor=vec4(mist(c,point),1.);
    }
  `,
})
bank.add(new T.Mesh(settlement, roofs))
scene.add(bank)

// Reflect just the far bank in a small HDR buffer. The reflected view shares
// the main camera's projection, including anti-aliasing jitter.
const reflected = new T.WebGLRenderTarget(960, 540, { type: T.HalfFloatType })
const mirror = new T.PerspectiveCamera()
mirror.matrixAutoUpdate = false
const flip = new T.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * level, 0)
export function reflectBank() {
  // The huge bounding sphere of the distant hills encloses the player.
  // Skip the whole shore when even the furthest corner ray faces inland.
  camera.updateWorldMatrix(true, false)
  const world = camera.matrixWorld.elements
  const lens = camera.projectionMatrix.elements
  const forward = -world[10] + Math.abs(world[2] / lens[0]) + Math.abs(world[6] / lens[5])
  bank.visible = forward > -0.01
  if (!bank.visible || camera.position.y < level) return
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.matrix.multiplyMatrices(flip, camera.matrixWorld)
  mirror.matrixWorldNeedsUpdate = true
  renderer.setRenderTarget(reflected)
  renderer.render(bank, mirror)
  renderer.setRenderTarget(null)
}
const surface = new T.PlaneGeometry(900, 128)
surface.rotateX(-Math.PI / 2)
surface.translate(0, level, 92)
const water = new T.ShaderMaterial({
  uniforms: { ...uniforms, reflectionMap: { value: reflected.texture } },
  vertexShader: `
    varying vec3 point;
    varying vec4 screen;
    void main(){point=position;screen=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=screen;}
  `,
  fragmentShader: `
    varying vec3 point;
    varying vec4 screen;
    uniform float seconds;
    uniform sampler2D reflectionMap;
    ${atmosphere}
    void main(){
      vec3 ray=normalize(point-cameraPosition);
      vec2 p=point.xz*vec2(.08,.31);
      float wave=texture2D(wind,p+vec2(.02,.062)*seconds).r;
      float grain=texture2D(wind,p*2.53-vec2(.018,.051)*seconds).r;
      float ripple=wave+.48*grain-.74;
      vec2 uv=screen.xy/screen.w*.5+.5;
      vec4 mountains=texture2D(reflectionMap,uv+vec2((grain-.5)*.009,ripple*.064));
      vec3 c=mix(fogColor(),mountains.rgb,mountains.a);
      float sunpath=exp(-82.*abs(ray.x-sunRay.x));
      float glint=pow(max(0.,1.-abs(ripple)*3.),8.);
      c=mix(c*vec3(.54,.71,.86),fogColor(),.17+.14*wave);
      c+=vec3(1.,.54,.23)*sky.x*sunpath*(.48+2.7*glint);
      // Wind scatters the steeple and croft lights into streaks.
      vec2 axis=normalize(ray.xz);
      float glimmer=0.;
      for(int i=0;i<7;i++){
        vec2 windowPos=vec2(-29.+float(i)*10.2+sin(float(i)*3.8)*2.,89.);
        if(i==2)windowPos=vec2(-13.2,93.);
        float offset=axis.x-normalize(windowPos-cameraPosition.xz).x;
        glimmer+=exp(-abs(offset+ripple*.028)*185.)*(i==2?1.:.39);
      }
      c+=vec3(.59,.23,.075)*sky.z*glimmer*(.13+1.42*glint)*smoothstep(42.,84.,point.z)*(1.-smoothstep(8.,55.,cameraPosition.y));
      c*=.88+.27*grain;
      gl_FragColor=vec4(c,1.);
    }
  `,
})
scene.add(new T.Mesh(surface, water))
