import * as T from 'three'
import {
  solids,
  canvasMap,
  scene,
  renderer,
  camera,
  snow,
  ground,
  range,
  random,
  noise,
  V,
  PI,
  sin,
  cos,
  box,
  rod,
  orb,
  wood,
  plain,
  block,
  put,
  frost,
} from './world.js'
scene.background = new T.Color(0x566f99)
scene.fog = new T.FogExp2(0x607da2, 0.021)
scene.add(new T.HemisphereLight(0x93bbff, 0x766f93, 0.63))
const moon = new T.DirectionalLight(0x8ab3ff, 1.02)
moon.position.set(-16, 23, 12)
moon.castShadow = true
moon.shadow.mapSize.set(4096, 4096)
Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 80 })
moon.shadow.normalBias = 0.018
moon.shadow.bias = -0.00015
scene.add(moon)
export function updateShadows() {
  renderer.shadowMap.needsUpdate = true
}
renderer.shadowMap.autoUpdate = false
updateShadows()
const sky = new T.Mesh(
  new T.SphereGeometry(210, 64, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 d;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){
    vec3 v=normalize(d);float h=max(0.,v.y);
    vec3 c=mix(vec3(.43,.53,.7),vec3(.025,.052,.146),1.-exp(-h*5.));
    float a=atan(v.x,v.z);
    float band=h-.34-.09*sin(a*5.)-.03*sin(14.*a);
    c+=vec3(.035,.27,.19)*smoothstep(-.045,.018,band)*exp(-9.*abs(band))*(.74+.18*sin(a*95.)+.08*sin(a*193.));
    vec2 p=v.xz/(.45+h)*370.;
    c+=smoothstep(.996,1.,hash(floor(p)))*max(0.,1.-length(fract(p)-.5)*3.)*smoothstep(.04,.3,h);
    float m=distance(v,normalize(vec3(-.68,.46,-.75)));
    c+=vec3(.94,.93,.78)*(1.-smoothstep(.028,.029,m))+.26*exp(-7.*m);
    gl_FragColor=vec4(c,1.);
  }`,
  }),
)
scene.add(sky)

// Real-time ray tracing on snow. Test visibility toward the warm lights
// against the building volumes so light stops at the corners of the house.
snow.onBeforeCompile = (shader) => {
  shader.uniforms.contact = { value: contact }
  shader.vertexShader =
    'varying vec3 snowPos;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec4 point=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      point=instanceMatrix*point;
    #endif
    snowPos=(modelMatrix*point).xyz;
    #include <project_vertex>`,
    )
  shader.fragmentShader =
    `
    varying vec3 snowPos;
    uniform sampler2D contact;
    float hashSnow(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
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
         hit(snowPos,inv,vec3(8.7,1.15,-4.4),vec3(1.49,1.15,1.99)))return 0.;
      return intensity*max(0.,1./(.55+r2)-1./36.)*clamp(ray.y+.55,0.,1.);
    }
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float warmth=spill(vec3(-2.36,1.75,3.6),4.)+spill(vec3(2.43,1.75,3.55),4.)+
      spill(vec3(4.85,2.,-4.45),8.)+spill(vec3(4.75,1.75,-1.1),3.)+
      spill(vec3(-6.,1.25,5.5),6.)+spill(vec3(6.8,1.75,-4.45),2.5)+
      spill(vec3(6.58,.65,1.7),1.5)+spill(vec3(3.8,.65,5.5),1.4);
    outgoingLight+=vec3(1.,.4,.086)*warmth;
    float ao=texture2D(contact,snowPos.xz/48.+.5).r;
    outgoingLight*=mix(ao,1.,smoothstep(.11,.38,snowPos.y));
    outgoingLight*=.78+.19*grainSnow(snowPos.xz*3.)+.11*grainSnow(snowPos.xz*29.);
    outgoingLight+=.13*step(.998,hashSnow(floor(snowPos.xz*200.)));
    #include <opaque_fragment>`,
    )
}
const land = new T.PlaneGeometry(128, 128, 420, 420)
land.rotateX(-PI / 2)
const pos = land.attributes.position
for (let i = 0; i < pos.count; i++) pos.setY(i, ground(pos.getX(i), pos.getZ(i)))
land.computeVertexNormals()
const field = new T.Mesh(land, snow)
field.receiveShadow = true
scene.add(field)

// An irregular skirt of drooping boughs, with a separate cap of snow.
function boughs(white) {
  const xyz = [],
    colors = []
  function vertex(a, r, y, tone) {
    xyz.push(r * cos(a), y, r * sin(a))
    colors.push(tone, tone, tone)
  }
  for (let tier = 0; tier < 15; tier++) {
    const y = 0.09 + tier * 0.059,
      radius = 0.245 * (1 - y) ** 0.74
    const sides = 27
    const points = []
    for (let i = 0; i < sides; i++) {
      const a = ((i + range(-0.24, 0.24)) * 2 * PI) / sides
      const length = radius * range(0.58, 1.19)
      points.push([a, length, y - 0.24 * length + range(-0.012, 0.012), range(0.65, 1)])
    }
    for (let i = 0; i < sides; i++) {
      const left = points[i],
        right = points[(i + 1) % sides]
      if (white && random() < 0.18) continue
      const tip = [(left[0] + right[0]) / 2, radius * 0.055, Math.min(1.02, y + radius * 0.65), 0.78]
      const edge = ([a, r, h, c]) => [a, r * (white ? 0.83 : 1), h + (white ? 0.029 : 0), c]
      vertex(...tip)
      vertex(...edge(right))
      vertex(...edge(left))
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}
const needles = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
const pine = boughs(false),
  cap = boughs(true)
// Separate tapered spines and snow-covered sprays give each tier broken edges.
function spruce() {
  const xyz = [],
    rgb = []
  function v(p, c) {
    xyz.push(...p)
    rgb.push(...c)
  }
  function strip(a, b, width, angle, c) {
    const x = cos(angle) * width,
      z = sin(angle) * width
    v([a[0] - x, a[1], a[2] - z], c)
    v(b, c)
    v([a[0] + x, a[1], a[2] + z], c)
    v([a[0], a[1] + width * 0.54, a[2]], c)
    v(b, c)
    v([a[0] - x, a[1], a[2] - z], c)
  }
  for (let i = 0; i < 19; i++) {
    const y = 0.105 + i * 0.0475,
      radius = 0.229 * (1.04 - y) ** 0.78
    const n = 14 - Math.floor(i * 0.33)
    for (let j = 0; j < n; j++) {
      const a = (j * PI * 2) / n + range(-0.15, 0.15) + i * 0.65
      const size = radius * range(0.67, 1.16)
      const lift = range(0.05, 0.31),
        shade = range(0.48, 1)
      const dark = [0.014, 0.057, 0.043].map((k) => k * shade)
      const white = [0.54, 0.73, 0.9].map((k) => k * shade)
      const point = (t, side, dy) => [
        size * (t * cos(a) - side * sin(a)),
        y + size * (lift - 0.47 * t + 0.17 * t * t + dy),
        size * (t * sin(a) + side * cos(a)),
      ]
      strip(point(0, 0, -0.08), point(1, 0, 0), size * 0.25, a + PI / 2, dark)
      for (let k = 0; k < 10; k++) {
        const t = k * 0.087
        const len = range(0.17, 0.34) * (1 - 0.49 * t)
        for (const sign of [-1, 1]) {
          const edge = sign * len * 0.67
          const end = t + len
          const drop = range(-0.22, -0.051)
          strip(point(t, 0, 0), point(end, edge, drop), size * 0.085, a + PI / 2 + sign * 0.34, dark)
          if (random() > 0.16)
            strip(
              point(t, 0, 0.042),
              point(end - 0.035, edge * 0.84, drop + 0.065),
              size * 0.082,
              a + PI / 2 + sign * 0.34,
              white,
            )
        }
      }
      strip(point(0, 0, 0.034), point(0.99, 0, 0.015), size * 0.145, a + PI / 2, white)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.computeVertexNormals()
  return geometry
}
const detailed = spruce()
export function tree(x, y, z, h, decorated = false) {
  const rot = [0, range(0, 6), 0]
  const width = h * (decorated ? 1.42 : range(0.83, 1.14))
  rod([x, y - 0.3, z], [x, y + h * 0.96, z], h * 0.034, 0x38231d, wood, true)
  if (!decorated && Math.hypot(x, z) < 29) {
    put(detailed, needles, 0xffffff, [x, y, z], [width, h, width], rot)
  } else put(pine, needles, decorated ? 0x155133 : 0x113932, [x, y, z], [width, h, width], rot)
  if (!decorated && Math.hypot(x, z) >= 29) put(cap, needles, 0xc6dbed, [x, y, z], [width, h, width], rot)
  block(x, z, h * 0.15, h * 0.15, y - 0.3, y + h)
}
for (let i = 0; i < 570; i++) {
  const a = random() * PI * 2,
    r = range(14, 55)
  const x = r * cos(a),
    z = r * sin(a)
  if (x > 9 && Math.abs(z) < 6) continue
  if (z > 9 && Math.abs(x) < 13 && r < 26) continue
  tree(x, ground(x, z) - 0.23, z, range(4, 14))
}
for (const [x, z, h] of [
  [-9, 2, 7],
  [-8, -6, 9],
  [-3, -9, 6],
  [4, -10, 9],
  [9, -9, 5],
  [11, 4, 5.5],
  [9, 7, 3.5],
  [-11, 8, 5],
  [-9, 10, 3],
  [1, 3.97, 2.35],
])
  tree(x, ground(x, z), z, h)
const rock = new T.DodecahedronGeometry(1, 1)
for (let i = 0; i < 110; i++) {
  const angle = random() * PI * 2,
    r = range(11, 23)
  const x = r * cos(angle),
    z = r * sin(angle)
  if ((Math.abs(z) < 4 && x > 0) || (z > 8 && Math.abs(x) < 12)) continue
  const y = ground(x, z),
    w = range(0.34, 1.6)
  put(rock, plain, 0x485369, [x, y - 0.06, z], [w, w * 0.58, w])
  put(rock, snow, frost, [x, y + w * 0.2, z], [w * 0.97, w * 0.46, w * 0.97])
  block(x, z, w * 1.48, w * 1.48)
}
const flakes = new T.BufferGeometry()
const coords = new Float32Array(6500 * 3)
for (let i = 0; i < coords.length; i++) coords[i] = range(-18, 18)
flakes.setAttribute('position', new T.BufferAttribute(coords, 3))
const time = { value: 0 }
export const snowfall = new T.Points(
  flakes,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time },
    vertexShader: `uniform float time;varying float alpha;
  void main(){
    vec3 p=position;p.y=mod(p.y-time*(.6+fract(p.x*11.)),16.)-1.;
    p.x+=.45*sin(time+p.z*17.);p.z+=.25*cos(time*.7+p.x);
    bool indoor=abs(p.x)<4.68&&abs(p.z)<3.64&&p.y<6.52-abs(p.z)*.85;
    bool annex=p.x>1.65&&p.x<4.7&&p.z< -3.2&&p.z> -5.8&&p.y<3.;
    vec4 view=modelViewMatrix*vec4(p,1.);
    alpha=indoor||annex?0.:.78*smoothstep(.25,2.,-view.z);
    gl_Position=projectionMatrix*view;gl_PointSize=clamp(21./max(.1,-view.z),1.,7.);
  }`,
    fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.89,.94,1.,alpha*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));}`,
  }),
)
snowfall.frustumCulled = false
scene.add(snowfall)
export function weather(t) {
  time.value = t
  sky.position.copy(camera.position)
}

let contact
export function contactMap() {
  contact = canvasMap(2048, (ctx, size) => {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, size, size)
    ctx.translate(size / 2, size / 2)
    ctx.scale(size / 48, -size / 48)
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
    // Two winding tracks in the snow lead to the steps.
    function steps(curve, count) {
      for (let i = 0; i < count; i++) {
        const p = curve.getPointAt(i / count),
          dir = curve.getTangentAt(i / count)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(Math.atan2(-dir.x, dir.y))
        ctx.translate(i % 2 ? 0.11 : -0.11, 0)
        ctx.rotate(range(-0.15, 0.15))
        ctx.fillStyle = '#ababab'
        ctx.beginPath()
        ctx.roundRect(-0.06, -0.14, 0.12, 0.27, 0.05)
        ctx.fill()
        ctx.fillStyle = '#ededed'
        ctx.fillRect(-0.06, -0.055, 0.12, 0.026)
        ctx.restore()
      }
    }
    steps(
      new T.CatmullRomCurve3(
        [
          [5, 12],
          [3.4, 8],
          [5.3, 4.2],
          [5.4, 0.4],
          [5.93, -3.6],
          [5.25, -4.5],
        ].map((p) => V(...p, 0)),
      ),
      32,
    )
    steps(
      new T.CatmullRomCurve3(
        [
          [4.1, 6.7],
          [1.7, 5.95],
          [0.24, 4.86],
          [-1, 4.8],
        ].map((p) => V(...p, 0)),
      ),
      11,
    )
  })
  contact.anisotropy = 8
}
