import { light, sun, accumulation } from './evening.js'
import { margins, rock } from './landscape.js'
import { highlands } from './highlands.js'
import { trampoline } from './jump.js'
import { air, aurora, twilight, otherWorld } from './atmosphere.js'
import { tracks, powderVertex, powderNormal } from './tracks.js'
import { tree } from './forest.js'
import { mischief } from './spell.js'
import { reindex } from './detail.js'
import * as T from 'three'
import {
  solids,
  clearing,
  roadDistance,
  canvasMap,
  scene,
  renderer,
  camera,
  snow,
  ground,
  half,
  range,
  random,
  noise,
  PI,
  sin,
  cos,
  block,
} from './world.js'
scene.background = new T.Color(0x566f99)
scene.fog = new T.FogExp2(0x607da2, 0.021)
scene.add(new T.HemisphereLight(0x93bbff, 0x766f93, 0.63))
const moon = new T.DirectionalLight(0x8ab3ff, 1.02)
moon.position.set(-16, 23, 12)
moon.castShadow = true
const shadowSize = matchMedia('(pointer: coarse)').matches ? 2048 : 4096
moon.shadow.mapSize.set(shadowSize, shadowSize)
Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 80 })
moon.shadow.normalBias = 0.018
moon.shadow.bias = -0.00015
scene.add(moon)
export function updateShadows() {
  renderer.shadowMap.needsUpdate = true
}
renderer.shadowMap.autoUpdate = false
updateShadows()
const time = { value: 0 }
const sky = new T.Mesh(
  new T.SphereGeometry(260, 64, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { time, mischief, eveningLight: { value: light }, sunRay: { value: sun }, air: { value: air } },
    depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 d; uniform float time,mischief;
  uniform sampler2D air;
  ${aurora}
  ${twilight}
  ${otherWorld}
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cloud(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec3 v=normalize(d);float h=max(0.,v.y);
    vec3 c=mix(vec3(.122,.177,.28),vec3(.004,.009,.038),1.-exp(-h*6.2));
    float a=atan(v.x,v.z);
    float t=time*.048;
    vec3 curtains=borealis(v,a,t);
    c+=curtains*eveningLight.w;
    vec2 wisps=v.xz/(.1+h)*.13-vec2(time*.00091,0.);
    float cirrus=texture2D(air,wisps).r+.24*texture2D(air,wisps*2.1).r;
    c+=vec3(.052,.066,.108)*smoothstep(.46,1.1,cirrus)*smoothstep(.04,.18,h);
    vec2 p=v.xz/(.45+h)*265.;
    float stars=hash(floor(p));
    c+=smoothstep(.992,1.,stars)*max(0.,1.-length(fract(p)-.5)*3.)*smoothstep(.04,.3,h)*(.8+.2*cos(time+stars*4800.));
    vec3 moon=normalize(vec3(-.68,.46,-.75));
    float m=distance(v,moon);
    c+=vec3(.07,.09,.133)*exp(-abs(m-.195)*55.)*smoothstep(.54,.86,cirrus);
    c+=vec3(.28,.39,.53)*(.46*exp(-9.*m)+.8*exp(-47.*m));
    if(m<.03){
      vec2 uv=(v.xy-moon.xy)*160.;
      float maria=cloud(uv)+.53*cloud(uv*2.8)+.21*cloud(uv*12.);
      c+=vec3(1.58,1.62,1.41)*(1.-smoothstep(.0275,.0285,m))*(1.42-.94*maria);
    }
    c=daylightSky(v,c);
    if(mischief>0.){
      float fog=cloud(v.xz*5.+time*.018)+.55*cloud(v.xz*14.);
      vec3 night=vec3(.004,.012,.026)+vec3(.154,.09,.086)*exp(-4.5*h)*fog;
      night+=vec3(1.,.46,.39)*smoothstep(.994,1.,stars)*max(0.,1.-length(fract(p)-.5)*3.);
      night=planet(night,v,moon,m);
      // Thin high cloud and the aurora pass in front of the limb.
      float veil=smoothstep(.48,.94,cirrus)*smoothstep(.08,.24,h);
      night=mix(night,vec3(.092,.057,.069),veil*.3);
      vec3 glow=vec3(.63,.11,.072)*curtains.g+vec3(.19,.23,.31)*curtains.b;
      night+=glow*mix(.11,1.,smoothstep(.04,.28,m))*(1.-.48*veil);
      c=mix(c,night,mischief);
    }
    gl_FragColor=vec4(c,1.);
  }`,
  }),
)
scene.add(sky)
const ridges = highlands()
scene.add(ridges)

// Real-time ray tracing on snow. Test visibility toward the warm lights
// against the building volumes so light stops at the corners of the house.
snow.onBeforeCompile = (shader) => {
  shader.uniforms.snowpack = accumulation
  shader.uniforms.contact = { value: contact }
  shader.uniforms.trackMap = { value: tracks }
  shader.vertexShader =
    'uniform float snowpack; uniform sampler2D trackMap; varying vec3 snowPos;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec4 point=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      transformed.y+=snowpack*.047*max(0.,normal.y)/max(.1,length(instanceMatrix[1].xyz));
      point=instanceMatrix*point;
    #endif
    ${powderVertex}
    snowPos=(modelMatrix*point).xyz;
    #include <project_vertex>`,
    )
  shader.fragmentShader =
    `
    varying vec3 snowPos;
    uniform float snowpack; uniform sampler2D contact,trackMap;
    float hashSnow(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float grainSnow(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hashSnow(i),hashSnow(i+vec2(1,0)),f.x),mix(hashSnow(i+vec2(0,1)),hashSnow(i+1.),f.x),f.y);
    }
    bool hit(vec3 p,vec3 inv,vec3 center,vec3 extent){
      vec3 a=(center-extent-p)*inv,b=(center+extent-p)*inv;
      vec3 lo=min(a,b),hi=max(a,b);
      float enter=max(max(lo.x,lo.y),lo.z),leave=min(min(hi.x,hi.y),hi.z);
      return max(.002,enter)<min(.998,leave);
    }
    float spill(vec3 light,float intensity){
      vec3 ray=light-snowPos;
      float r2=dot(ray,ray);
      if(r2>36.)return 0.;
      vec3 inv=1./(ray+vec3(.00001));
      if(hit(snowPos,inv,vec3(0,1.7,0),vec3(4.49,1.7,3.32))||
         hit(snowPos,inv,vec3(3.15,1.36,-4.48),vec3(1.34,1.36,1.14))||
         hit(snowPos,inv,vec3(8.7,1.15,-6.4),vec3(1.49,1.15,1.99)))return 0.;
      return intensity*max(0.,1./(.55+r2)-1./36.)*clamp(ray.y+.55,0.,1.);
    }
  ` +
    shader.fragmentShader
      .replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    ${powderNormal}
    vec2 surfaceUV=snowPos.xz+snowPos.y*vec2(.73,-.94);
    vec2 slopeNoise=vec2(grainSnow(surfaceUV*76.),grainSnow(surfaceUV*81.+13.))-.5;
    normal=normalize(normal+mat3(viewMatrix)*vec3(slopeNoise.x,0.,slopeNoise.y)*.145);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    float warmth=spill(vec3(-2.36,1.75,3.6),4.)+spill(vec3(2.43,1.75,3.55),4.)+
      spill(vec3(4.85,2.,-4.45),8.)+spill(vec3(4.75,1.75,-1.1),3.)+
      spill(vec3(-6.,1.25,5.5),6.)+
      spill(vec3(6.58,.65,1.7),1.5)+spill(vec3(3.8,.65,5.5),1.4);
    // The lights on the trampoline cast a continuous band of warm light on the snow.
    float rim=length(snowPos.xz-vec2(${trampoline.x},${trampoline.z}))-${trampoline.rim};
    warmth+=.31*(1.-smoothstep(.0,1.,abs(rim)));
    outgoingLight+=mix(vec3(.57,.255,.085),vec3(.256,.062,.024),mischief)*warmth*(.08+.92*eveningLight.z);
    float ao=texture2D(contact,(snowPos.xz-vec2(0.,5.))/64.+.5).r;
    outgoingLight*=mix(ao,1.,smoothstep(.11,.38,snowPos.y));
    outgoingLight*=.825+.21*grainSnow(surfaceUV*3.)+.13*grainSnow(surfaceUV*29.);
    outgoingLight*=1.-vec3(.53,.444,.325)*boot.x+.04*boot.y+.092*boot.z;
    vec2 crystal=floor(surfaceUV*195.);
    float glint=hashSnow(crystal);
    float facing=dot(normalize(cameraPosition-snowPos),vec3(.44,.55,.71));
    outgoingLight+=.88*step(.995,glint)*exp(-length(cameraPosition-snowPos)*.15)*pow(max(0.,cos(glint*5700.+facing*21.)),14.);
    outgoingLight*=.935+.105*grainSnow(snowPos.xz*102.);
    #include <opaque_fragment>`,
      )
}
// Most of the mesh resolution belongs to the paths around the house.
const divisions = 816
const land = new T.PlaneGeometry(divisions, divisions, divisions, divisions)
land.rotateX(-PI / 2)
const pos = land.attributes.position
// Fit the nearest rows to the foundation and remove the snow under the house.
function distance(index) {
  const n = Math.abs(index)
  const metres = n <= 288 ? n / 18 : n <= 387 ? 16 + (n - 288) / 5 : 35.8 + 28.2 * ((n - 387) / 21) ** 1.56
  return Math.sign(index) * metres
}
for (let i = 0; i < pos.count; i++) {
  const x = distance(pos.getX(i)),
    z = distance(pos.getZ(i))
  const edge = Math.max(Math.abs(x) - 4.5, Math.abs(z) - half)
  const bank = Math.min(1, Math.max(0, edge * 0.38))
  const powder =
    T.MathUtils.smoothstep(roadDistance(x, z), 1.8, 3.28) *
    ((0.026 + 0.065 * bank) * noise.noise(x * 0.74, z * 0.96, 1) + 0.016 * noise.noise(x * 2.1, z * 3.7, 7))
  const drift = 0.059 * Math.exp(-Math.abs(edge) * 2.1) * Math.max(0, Math.min(1, (z + 3.3) * 0.5))
  pos.setXYZ(i, x, ground(x, z) + powder + drift, z)
}
const triangles = land.index.array
let used = 0
for (let i = 0; i < triangles.length; i += 3) {
  const a = triangles[i],
    b = triangles[i + 1],
    c = triangles[i + 2]
  const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3
  const z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3
  if (Math.abs(x) < 4.5 && Math.abs(z) < half) continue
  triangles[used++] = a
  triangles[used++] = b
  triangles[used++] = c
}
land.setIndex(new T.BufferAttribute(triangles.subarray(0, used), 1))
land.computeVertexNormals()
// Every third row still lands exactly on the four edges of the house.
const stride = 3
const sparse = new Uint32Array((divisions / stride) ** 2 * 6)
let count = 0
for (let row = 0; row < divisions; row += stride) {
  for (let col = 0; col < divisions; col += stride) {
    const a = row * (divisions + 1) + col
    const b = a + (divisions + 1) * stride
    const c = b + stride
    const d = a + stride
    if (Math.abs(pos.getX(a) + pos.getX(d)) < 9 && Math.abs(pos.getZ(a) + pos.getZ(b)) < 2 * half) continue
    sparse[count++] = a
    sparse[count++] = b
    sparse[count++] = d
    sparse[count++] = b
    sparse[count++] = c
    sparse[count++] = d
  }
}
reindex(land, new T.BufferAttribute(sparse.subarray(0, count), 1))
const field = new T.Mesh(land, snow)
field.receiveShadow = true
scene.add(field)

for (let i = 0; i < 570; i++) {
  const a = random() * PI * 2,
    r = range(14, 55)
  const x = r * cos(a),
    z = r * sin(a)
  if (x > 9 && Math.abs(z) < 6) continue
  if (z > 9 && Math.abs(x) < 13 && r < 26) continue
  if (Math.abs(x - 8.7) < 3.4 && Math.abs(z + 6.4) < 3.8) continue
  tree(x, ground(x, z) - 0.23, z, range(4, 14))
}
for (const [x, z, h] of [
  [-9, 2, 7],
  [-8, -6, 9],
  [-3, -9, 6],
  [4, -10, 9],
  [9, -10.8, 5],
  [11, 4, 5.5],
  [9, 7, 3.5],
  [-11, 8, 5],
  [-9, 10, 3],
  [1, 3.97, 2.35],
])
  tree(x, ground(x, z), z, h)

for (let i = 0; i < 110; i++) {
  const angle = random() * PI * 2,
    r = range(11, 23)
  const x = r * cos(angle),
    z = r * sin(angle)
  if ((Math.abs(z) < 4 && x > 0) || (z > 8 && Math.abs(x) < 12)) continue
  const y = ground(x, z),
    w = range(0.34, 1.6)
  if (Math.abs(x - 8.7) < 1.6 + w && Math.abs(z + 6.4) < 2.1 + w) continue
  if (clearing(x, z)) continue
  rock(x, y, z, w)
  block(x, z, w * 1.48, w * 1.48)
}
margins()
for (const [x, z, h] of [
  [12.2, 14.8, 6.6],
  [10.25, 17.61, 7.5],
  [13.2, 19, 9.4],
  [12.6, 22, 8.7],
  [10.0, 21.6, 5.1],
  [13.1, 24.4, 7.5],
  [14, 28.4, 9],
  [15, 31.2, 10],
  [12, 37, 7],
  [13.7, 38.9, 11],
  [14.6, 41.4, 12],
  [17.7, 42.3, 10],
  [20, 44, 13],
  [18.3, 45, 11],
  [18.7, 40.3, 6],
  [-15, 27, 9],
  [-11, 29, 9],
  [-9, 32, 6],
  [-14, 33, 11],
  [-17, 26, 12],
  [-17, 30, 9],
  [-19, 34, 6],
  [-15, 34, 8],
  [-13, 30, 6],
  [-24, 31, 9],
  [-21, 32, 12],
  [-23, 34, 6],
  [-25, 36, 8],
  [-22, 35, 6],
  [-19, 37, 9],
  [-22, 37, 7],
  [-17, 36, 6],
  [-14, 37, 4],
  [-11, 37, 5],
  [-18, 33, 10],
  [-29, 33, 12],
  [17, 31, 9],
  [14, 34, 6],
  [19, 39, 10],
  [16, 42, 8],
  [13, 42, 6],
]) {
  tree(x, ground(x, z) - 0.2, z, h, true)
}
const flakes = new T.BufferGeometry()
const coords = new Float32Array(16500 * 3)
for (let i = 0; i < coords.length; i++) coords[i] = range(-18, 18)
flakes.setAttribute('position', new T.BufferAttribute(coords, 3))
const snowfall = new T.Points(
  flakes,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, mischief, pointScale: { value: 1 } },
    vertexShader: `uniform float time,pointScale;varying float alpha,blur,shine;
  void main(){
    vec3 p=position;p.y=mod(p.y-time*(.6+fract(p.x*11.)),18.)-3.;
    p.x+=.24*sin(time+p.z*17.)+.39*sin(time*.54+p.y*.61)+1.33*sin(time*.24+p.z*.31);
    p.z+=.17*cos(time*.7+p.x)+.22*sin(time*.56+p.y*.89);
    p.xz=cameraPosition.xz+mod(p.xz-cameraPosition.xz+18.,36.)-18.;
    bool indoor=abs(p.x)<4.68&&abs(p.z)<3.64&&p.y<6.52-abs(p.z)*.85;
    bool annex=p.x>1.65&&p.x<4.7&&p.z< -3.2&&p.z> -5.8&&p.y<3. || (abs(p.x-9.)<1.24&&abs(p.z-.8)<1.28&&p.y<2.);
    vec4 view=modelViewMatrix*vec4(p,1.);
    float phase=position.x*24.+position.z*3.+time*(1.22+fract(position.y));
    blur=1.-smoothstep(.57,2.4,-view.z);
    shine=.65+.35*sin(phase);
    alpha=indoor||annex?0.:(.24+.39*shine)*smoothstep(.23,1.63,-view.z)*(1.-smoothstep(12.,28.,-view.z));
    gl_Position=projectionMatrix*view;gl_PointSize=clamp(pointScale*(13.+22.*fract(position.z*21.)+blur*11.)/max(.1,-view.z),1.,34.*pointScale);
  }`,
    fragmentShader: `uniform float mischief; varying float alpha,blur,shine;
    void main(){
      vec2 p=gl_PointCoord-.5;
      p.x+=.17*p.y;
      p.x*=1.+.37*shine;
      float r=length(p);
      float star=.5+.5*cos(6.*atan(p.y,p.x));
      float coverage=1.-smoothstep(.105+.128*star*(1.-blur),.48,r);
      vec3 white=mix(vec3(.59,.73,1.),vec3(1.19,1.18,1.15),shine);
      gl_FragColor=vec4(mix(white,vec3(.63,.76,.81),mischief),coverage*alpha);
    }`,
  }),
)
snowfall.frustumCulled = false
scene.add(snowfall)
export function snowDetail(detail, scale) {
  snowfall.material.uniforms.pointScale.value = scale
  flakes.setDrawRange(0, [16500, 12000, 6500][detail])
}
export function weather(t, altitude = 0) {
  time.value = t
  sky.position.copy(camera.position)
  sky.scale.setScalar((camera.far - 10) / 260)
  ridges.visible = altitude > 0
}

let contact
export function contactMap() {
  contact = canvasMap(2048, (ctx, size) => {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, size, size)
    ctx.translate(size / 2, size / 2)
    ctx.scale(size / 64, -size / 64)
    ctx.translate(0, -5)
    const { x, z, mat, rim } = trampoline
    const shade = ctx.createRadialGradient(x, z, mat, x, z, rim + 0.28)
    shade.addColorStop(0, 'rgba(0,0,0,.65)')
    shade.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = shade
    ctx.fillRect(x - 3, z - 3, 6, 6)
    for (const { x, z, w, d, min } of solids) {
      if (min > 1) continue
      for (let i = 0; i < 14; i++) {
        const pad = i * i * 0.004
        ctx.fillStyle = 'rgba(0,0,0,.077)'
        ctx.beginPath()
        ctx.roundRect(x - w - pad, z - d - pad, 2 * (w + pad), 2 * (d + pad), pad)
        ctx.fill()
      }
    }
  })
  contact.anisotropy = 8
}
