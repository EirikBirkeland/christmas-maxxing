import { mischief } from './spell.js'
import { warm } from './illumination.js'
import * as T from 'three'
import { scene, rod, orb, range, box, gold } from './world.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const clock = { value: 0 }
const draft = { value: 1 }
let seed = 75829
function pick() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const turbulent = new T.Data3DTexture(
  Uint8Array.from({ length: 32 ** 3 * 4 }, () => pick() * 255),
  32,
  32,
  32,
)
turbulent.minFilter = turbulent.magFilter = T.LinearFilter
turbulent.wrapS = turbulent.wrapT = turbulent.wrapR = T.RepeatWrapping
turbulent.needsUpdate = true
const uniforms = { clock, draft, mischief, turbulent: { value: turbulent } }
const combustion = `
  uniform float clock,draft,mischief;
  uniform highp sampler3D turbulent;
  vec4 swirl(vec3 p){return texture(turbulent,p/32.);}
  vec3 embers(float t) {
    vec3 color=mix(vec3(.24,.009,.001),vec3(2.3,.23,.009),smoothstep(.08,.59,t));
    color+=vec3(1.63,1.37,.12)*smoothstep(.59,1.12,t);
    color+=vec3(.3,.49,.54)*smoothstep(.93,1.39,t);
    return mix(color,color*vec3(.57,.35,.24)+vec3(.027,.054,.079)*smoothstep(.34,.82,t),mischief);
  }
`

// Sample a column of turbulent gas in the space between the grate and the
// back wall. Each slice depth-tests against the actual logs and the ironwork.
const flame = new T.ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  blending: T.AdditiveBlending,
  vertexShader: `
    varying vec3 local;
    void main(){
      local=(instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
    }
  `,
  fragmentShader:
    combustion +
    `
    varying vec3 local;
    void main(){
      vec3 f=local;
      float h=f.y*1.27;
      float x=f.x;
      float time=clock;
      vec3 p=vec3(x*6.,h*5.3-time*4.55,f.z*9.);
      vec3 bend=swirl(p*vec3(.71,.62,.41)+vec3(0.,time*.55,1.)).rgb-.5;
      f.xz+=bend.xz*(.046+h*.26);
      p+=bend*(1.4+1.5*h);
      vec4 eddy=swirl(p);
      vec4 tongue=swirl(2.08*p+1.35*eddy.rgb);
      vec4 wisps=swirl(3.75*p+1.7*tongue.rgb);
      float fuel=dot(eddy.rg,vec2(.73,.27))*.62+.25*tongue.r+.13*wisps.g;
      float plume=1.63*abs(f.z)+.89*abs(f.x)+max(0.,-f.x)*(.95+2.6*(1.-smoothstep(.13,.48,h)));
      float fade=1.-smoothstep(.53,.96,h);
      float source=.5+.21*cos(f.z*25.+1.2*sin(time*2.16))+.21*sin(32.*f.x+1.3);
      float heat=.28*(draft-1.)+1.95*fuel+.47*source-.355-1.03*h-.33*plume-.079*abs(f.x*6.);
      float sheet=1.-smoothstep(.018,.205,abs(heat-.258));
      float gas=smoothstep(.13,.47,heat)*(.65+.55*eddy.b)+.53*sheet;
      float edge=(1.-smoothstep(.154,.27,abs(x)))*(1.-smoothstep(.32,.555,abs(local.z)));
      float foot=smoothstep(.12,.33,h);
      vec3 color=embers(.045+heat*1.21+.084*sheet+.18*wisps.b);
      color+=vec3(.002,.07,.31)*(1.-smoothstep(.0,.22,h))*sheet;
      gl_FragColor=vec4(color,.112*foot*gas*edge*fade*draft);
    }
  `,
})
const sheet = new T.PlaneGeometry(1.12, 0.77)
sheet.rotateY(-Math.PI / 2)
const gas = new T.InstancedMesh(sheet, flame, 15)
for (let i = 0; i < gas.count; i++) {
  gas.setMatrixAt(i, new T.Matrix4().makeTranslation((i - 7) * 0.034, 0.385, 0))
}
gas.position.set(3.897, 0.575, 1.501)
scene.add(gas)

// Bark splits transversely into blocks while the fibres burn along the log.
// Thin bright fissures follow the edge of the remaining charred shell.
const cinder = new T.ShaderMaterial({
  uniforms,
  vertexShader: `
    varying vec3 point,face;
    void main(){
      point=position;
      face=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:
    combustion +
    `
    varying vec3 point,face;
    void main(){
      vec3 p=point-vec3(3.9,.53,1.5);
      vec4 fleck=swirl(p*240.);
      vec4 ash=swirl(p*62.);
      vec4 bark=swirl(p*vec3(18.,27.,11.));
      vec3 fracture=p*vec3(44.,51.,20.)+.55*(ash.xyz-.5)+.12*(fleck.xyz-.5)+.7*bark.xzy;
      vec3 edges=abs(fract(fracture)-.5);
      vec3 n=normalize(face);
      float grain=swirl(p*vec3(140.,140.,11.)+.3*ash.xyz).x;
      float fissure=max(edges.z,max(edges.x*abs(n.y),edges.y*abs(n.x)));
      float splits=smoothstep(.425,.5,fissure)*(.3+grain);
      float fire=.5+.5*sin(clock*5.6+22.*p.z+bark.x*3.1);
      float glow=.03+.205*fire+.79*bark.z-.87*p.y-.48*abs(p.z)+.29*ash.x;
      float sparks=.27*grain+.22*ash.y+.48*bark.w;
      float hot=smoothstep(.63,1.04,glow*.63+sparks*.78)+splits*smoothstep(.05,.54,glow);
      float flake=smoothstep(.73,.87,ash.z*.52+bark.y*.27+fleck.y*.34)*smoothstep(.25,1.,n.y);
      vec3 shade=(.44+grain)*vec3(.042,.024,.018)+vec3(.36,.27,.22)*flake;
      shade*=.37+.69*max(0.,dot(n,vec3(-.51,.9,.24)));
      vec3 c=shade+embers(glow)*(.013+.68*hot);
      gl_FragColor=vec4(c,1.);
    }`,
})
const coal = []
function charredLog(a, b, radius) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const axis = end.clone().sub(start)
  const log = new T.CylinderGeometry(radius * 0.92, radius, axis.length(), 15, 30)
  const vertices = log.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i)
    const angle = Math.atan2(z, x)
    const scale =
      1 +
      0.099 * Math.sin(angle * 4 + y) +
      0.065 * Math.cos(y * 22 + angle * 3) +
      0.038 * Math.sin(y * 86 + angle)
    vertices.setXYZ(i, x * scale, y + Math.sin(4 * angle + y * 17) * 0.011, z * scale)
  }
  log.computeVertexNormals()
  log.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()))
  const center = start.lerp(end, 0.5)
  log.translate(center.x, center.y, center.z)
  coal.push(log.toNonIndexed())
}
charredLog([3.776, 0.678, 1.074], [3.754, 0.69, 1.87], 0.072)
charredLog([4.034, 0.675, 1.02], [3.97, 0.694, 1.99], 0.065)
charredLog([3.716, 0.78, 1.072], [3.991, 0.824, 1.64], 0.056)
charredLog([3.854, 0.775, 1.93], [3.93, 0.93, 1.43], 0.051)
for (let i = 0; i < 105; i++) {
  const x = range(3.62, 4.1),
    z = range(0.98, 2.02)
  const r = range(0.018, 0.046)
  const lump = new T.DodecahedronGeometry(r, 0)
  lump.scale(0.6 + pick(), 0.55 + pick() * 0.35, 0.62 + pick())
  lump.rotateY(pick() * 4)
  lump.translate(x, 0.546, z)
  coal.push(lump)
}
scene.add(new T.Mesh(mergeGeometries(coal), cinder))
const iron = 0x241b18
for (let i = 0; i < 11; i++) {
  const z = 1.01 + i * 0.098
  rod([3.68, 0.6, z], [4.17, 0.6, z], 0.016, iron)
  rod([3.68, 0.59, z], [3.61, 0.77, z], 0.014, iron)
}
for (const z of [1.02, 1.98]) {
  rod([3.57, 0.53, z], [3.57, 0.89, z], 0.023, iron)
  orb(3.57, 0.89, z, 0.043, 0xcd8f39, gold)
}
box(3.57, 0.67, 1.5, 0.036, 0.039, 0.97, iron)
warm(3.56, 0.84, 1.5, 0.78, 0.74)
const sparks = new T.InstancedMesh(
  new T.SphereGeometry(1, 6, 4),
  new T.MeshBasicMaterial({ color: 0xffbc4c }),
  36,
)
sparks.frustumCulled = false
scene.add(sparks)
const stamp = new T.Object3D()
export function dance(t) {
  clock.value = t
  // The same gust feeds the flame, its direct light and the room's reflected glow.
  draft.value =
    1 +
    0.073 * Math.sin(8.37 * t + 1.23 * Math.sin(1.86 * t)) +
    0.071 * Math.sin(4.81 * t) +
    0.033 * Math.sin(15 * t + 0.8 * Math.sin(11 * t))
  for (let i = 0; i < sparks.count; i++) {
    const rise = (i * 0.61 + t * (0.6 + 0.14 * (i % 6))) % 1
    const r = 0.006 * (1 - rise)
    stamp.position.set(
      3.67 - 0.067 * Math.sin(i * 17 + t * 3),
      0.65 + rise * 0.72,
      1.5 + 0.41 * Math.sin(i * 8) + 0.05 * Math.sin(t * 6 + i),
    )
    stamp.scale.set(r, r * 2, r)
    stamp.updateMatrix()
    sparks.setMatrixAt(i, stamp.matrix)
  }
  sparks.instanceMatrix.needsUpdate = true
  return draft.value
}
