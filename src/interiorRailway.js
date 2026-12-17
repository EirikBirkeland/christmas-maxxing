import { mischief, clock } from './spell.js'
import * as T from 'three'
import { box, wood, gold, scene, PI, cos, sin, put, canvasMap } from './world.js'
import { rollingStock } from './interiorRollingStock.js'

const radius = 1.001
const sweep = 2 * PI
function track(x, z) {
  for (let i = 0; i < 104; i++) {
    const a = (i * sweep) / 104
    const at = (r) => [x + r * sin(a), z + r * cos(a)]
    const [u, v] = at(radius)
    box(u, 0.366, v, 0.026, 0.0118, 0.134, 0x67422e, wood, [0, a, 0])
    for (const s of [-1, 1]) {
      const [tx, tz] = at(radius + s * 0.039)
      box(tx, 0.372, tz, 0.019, 0.003, 0.023, 0x49352c, gold, [0, a, 0])
      const [px, pz] = at(radius + s * 0.048)
      box(px, 0.375, pz, 0.005, 0.004, 0.005, 0xb98b57, gold, [0, a, 0])
    }
  }
  // Each continuous brass rail has a foot, web and polished running surface.
  for (const s of [-1, 1]) {
    const r = radius + s * 0.039
    const rail = new T.LatheGeometry(
      [
        [r - 0.006, 0],
        [r + 0.006, 0],
        [r + 0.006, 0.002],
        [r + 0.001, 0.003],
        [r + 0.001, 0.007],
        [r + 0.003, 0.008],
        [r + 0.003, 0.01],
        [r - 0.003, 0.01],
        [r - 0.003, 0.008],
        [r - 0.001, 0.007],
        [r - 0.001, 0.003],
        [r - 0.006, 0.002],
        [r - 0.006, 0],
      ].map((p) => new T.Vector2(...p)),
      200,
    )
    put(rail, gold, 0xffd182, [x, 0.372, z], [1, 1, 1])
  }
}

function steam(root) {
  // Staggered billboards trace the path of the chimney as each puff rises.
  // When the train reverses, the stream gradually changes direction too.
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, mischief },
    vertexShader: `
      uniform float clock, mischief;
      varying vec2 st;
      varying float age;
      varying float seed;
      void main(){
        seed=float(gl_InstanceID);
        age=fract(clock*1.28+seed/20.);
        float arc=-age*.414*(1.-2.45*mischief);
        float phase=seed*.94248+clock*.72;
        float billow=sin(phase*1.667+age*8.);
        arc+=age*(.036*billow+.032*sin(phase*4.+age*3.));
        float x=.104*cos(arc)+.994*sin(arc);
        float z=.994*cos(arc)-.104*sin(arc);
        z+=age*(.051*sin(phase+age*4.)+.012*billow);
        vec4 p=modelViewMatrix*vec4(x,.226+age*(.347+.049*billow),z,1.);
        p.xy+=position.xy*(.028+age*.253)*(1.+.34*sin(phase*3.+age*10.));
        st=uv*2.-1.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float seed,age;
      uniform float mischief;
      void main(){
        float swirl=.14*sin(st.x*7.+age*9.+seed)*cos(st.y*11.-seed);
        float r=dot(st,st)+swirl;
        float density=.26+.16*cos(seed*1.257);
        float alpha=density*(1.-smoothstep(.0,.93,r))*pow(1.-age,1.67);
        gl_FragColor=vec4(mix(vec3(.67,.63,.59),vec3(.44,.55,.61),mischief),alpha);
      }`,
  })
  const puffs = new T.InstancedMesh(new T.PlaneGeometry(), shader, 20)
  puffs.frustumCulled = false
  root.add(puffs)
}

function headlamp(root) {
  const pool = canvasMap(128, (ctx, n) => {
    const glow = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2)
    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(0.31, '#ffffff88')
    glow.addColorStop(0.76, '#ffffff21')
    glow.addColorStop(1, '#ffffff00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, n, n)
  })
  const glow = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.43,
    color: 0xffb667,
  })
  const shadow = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    color: 0x110c08,
    opacity: 0.72,
  })
  for (const a of [0, -0.298, -0.585, -0.921]) {
    const shade = new T.Mesh(new T.PlaneGeometry(0.428, 0.224), shadow)
    shade.rotation.set(-PI / 2, a, 0, 'YXZ')
    shade.position.set(0.995 * sin(a), 0.001, 0.995 * cos(a))
    root.add(shade)
  }
  const light = new T.Mesh(new T.PlaneGeometry(0.578, 0.27), glow)
  light.rotation.set(-PI / 2, 0.291, 0, 'YXZ')
  light.position.set(0.334, 0.002, 0.958)
  root.add(light)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: pool,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.51,
      color: 0xffc66b,
    }),
  )
  halo.position.set(0.166, 0.178, 0.994)
  halo.scale.setScalar(0.134)
  root.add(halo)
}

export function railway(x, z) {
  track(x, z)
  const center = new T.Group()
  center.position.set(x, 0.36, z)
  scene.add(center)
  const drive = rollingStock(center)
  steam(center)
  headlamp(center)
  let last = 0,
    heading = -1.45
  return (t) => {
    if (t < last) heading = t * 0.53 - 1.45
    else heading += (t - last) * 0.53 * (1 - 2.45 * mischief.value)
    last = t
    center.rotation.y = heading
    drive(heading)
  }
}
