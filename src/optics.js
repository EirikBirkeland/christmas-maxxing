import { headlamps } from './road.js'
import { light, sun } from './evening.js'
import { windowLight } from './windowLight.js'
import { reflectBank } from './fjord.js'
import { air, airLight, passingLight } from './atmosphere.js'
import { dread, peril } from './chase.js'
import { mischief, clock } from './spell.js'
import { masks } from './masks.js'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { floor } from './world.js'
import { temporal } from './temporal.js'
import { simpleShadows } from './lamplight.js'
import { scene, renderer, camera, doors } from './world.js'

// Keep the lights in linear HDR until the final grade. Sample the same depth
// buffer for nearby contact shadows and for edge-aware upsampling.
const target = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
const frame = target()
frame.depthBuffer = true
frame.depthTexture = new T.DepthTexture(1, 1)
const occlusion = target()
const haze = Array.from({ length: 6 }, target)
const graded = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
const quad = new FullScreenQuad()
const pixel = new T.Vector2()
function pass(uniforms, fragmentShader) {
  return new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 v;\n' + fragmentShader,
  })
}
const contact = pass(
  {
    zMap: frame.depthTexture,
    projection: camera.projectionMatrix,
    air,
    car: headlamps,
    eyeToWorld: camera.matrixWorld,
    seconds: 0,
  },
  `
  uniform sampler2D zMap;
  uniform mat4 projection;
  ${passingLight}
  ${airLight}
  vec3 positionAt(vec2 p){
    float z = projection[3][2]/(texture2D(zMap,p).x*2.-1.+projection[2][2]);
    return vec3((2.*p-1.+projection[2].xy)*z/vec2(projection[0][0],projection[1][1]),-z);
  }
  void main(){
    vec3 p=positionAt(v);
    vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
    float shade=0.;
    if(p.z > -32.){
      float spin=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec2 dir=vec2(cos(spin),sin(spin));
      vec2 radius=vec2(projection[0][0],projection[1][1])*.215/max(.95,-p.z);
      for(int i=0;i<16;i++){
        float t=(float(i)+.8)/16.;
        vec3 delta=positionAt(v+dir*radius*t*t)-p;
        float len=length(delta);
        shade+=max(0.,dot(delta,normal)-.003-len*.075)/(len+.006)*(1.-smoothstep(.06,.48,len));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
    }
    gl_FragColor=vec4(exp(-.168*shade),-p.z,scatteredLight(p));
  }
`,
)
const reduce = pass(
  { image: null, texel: new T.Vector2(), first: false },
  `
  uniform sampler2D image;
  uniform vec2 texel;
  uniform bool first;
  vec3 tap(vec2 d){
    vec3 c=texture2D(image,v+d*texel).rgb;
    if(!first)return c;
    float intensity=dot(c,vec3(.45,.45,.1));
    return min(c,vec3(5.))*smoothstep(.87,1.78,intensity);
  }
  void main(){
    vec3 c=tap(vec2(0.))*4.;
    c+=tap(vec2(-1,-1))+tap(vec2(1,1))+tap(vec2(-1,1))+tap(vec2(1,-1));
    gl_FragColor=vec4(c*.125,1.);
  }
`,
)
const grade = pass(
  {
    car: headlamps,
    skyLight: light,
    exteriorSun: sun,
    heartLocal: new T.Matrix4(),
    night: 0,
    dread: 0,
    peril: 0,
    cameraWorld: camera.matrixWorld,
    clouds: air,
    spellTime: 0,
    image: frame.texture,
    mist: haze.map((t) => t.texture),
    ao: occlusion.texture,
    aoPixel: new T.Vector2(),
    reflectFloor: true,
    zMap: frame.depthTexture,
    projection: camera.projectionMatrix,
  },
  `
  ${masks}
  ${passingLight}
  uniform vec4 skyLight;
  uniform vec3 exteriorSun;
  uniform float night,dread,peril;
  uniform sampler2D image, mist[6], ao, zMap;
  uniform sampler2D clouds;
  uniform mat4 projection;
  uniform vec2 aoPixel;
  uniform bool reflectFloor;
  #include <common>
  #include <tonemapping_pars_fragment>
  ${windowLight}
  // Short screen-space rays give waxed pine a soft reflection of moving
  // lights. Fade it out at the edge of the screen and on steep view angles.
  vec3 reflection(vec3 origin,vec3 world){
    if(abs(world.y-${floor})>.002 || abs(world.x)>4.4 || abs(world.z)>3.23)return vec3(0.);
    vec3 dir=normalize(world-cameraWorld[3].xyz);
    float response=.019+.082*pow(1.-abs(dir.y),2.);
    vec3 viewRay=reflect(dir,vec3(0.,1.,0.))*mat3(cameraWorld);
    float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec2 q=vec2(0.);
    float limit=.032;
    for(int step=0;step<28;step++){
      float t=(float(step)+offset)*.035;
      vec3 p=origin+viewRay*(.022+5.6*t*t);
      if(p.z>-.04)break;
      q=.5-.5*(p.xy*vec2(projection[0][0],projection[1][1])/p.z+projection[2].xy);
      float border=max(abs(q.x-.5),abs(q.y-.5));
      if(border>.497)break;
      float depth=projection[3][2]/(texture2D(zMap,q).r*2.-1.+projection[2][2]);
      float gap=-p.z-depth;
      if(gap>0.){
        if(gap>limit)break;
        vec2 blur=(.001+.016*t)*vec2(.62,1.);
        vec3 hit=texture2D(image,q).rgb*.36;
        hit+=.16*(texture2D(image,q+blur).rgb+texture2D(image,q-blur).rgb);
        blur.y=-blur.y;
        hit+=.16*(texture2D(image,q+blur).rgb+texture2D(image,q-blur).rgb);
        return min(hit,vec3(1.6))*response*(1.-smoothstep(.35,.49,border));
      }
      limit=.043+.41*t;
    }
    return vec3(0.);
  }
  void main(){
    float z=projection[3][2]/(texture2D(zMap,v).x*2.-1.+projection[2][2]);
    vec4 shade=vec4(.005,.005,0.,0.);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      vec4 sampleAO=texture2D(ao,v+vec2(x,y)*aoPixel);
      float w=1./(1.+abs(sampleAO.y-z)*26./max(1.,z*.22));
      shade+=vec4(sampleAO.x,1.,sampleAO.zw)*w;
    }
    vec3 light=.22*texture2D(mist[0],v).rgb+.22*texture2D(mist[1],v).rgb
      +.18*texture2D(mist[2],v).rgb+.14*texture2D(mist[3],v).rgb
      +.10*texture2D(mist[4],v).rgb+.085*texture2D(mist[5],v).rgb;
    vec3 c=texture2D(image,v).rgb*(shade.x/shade.y)+.32*light;
    vec2 scatter=shade.zw/shade.y;
    c+=scatter.x*mix(vec3(.29,.46,.72),vec3(.222,.305,.361),night);
    c+=scatter.y*(.28+.72*skyLight.z)*mix(vec3(1.,.434,.121),vec3(.53,.142,.047),night);
    vec2 d=v-.5;
    vec3 viewPos=vec3((2.*d+projection[2].xy)*z/vec2(projection[0][0],projection[1][1]),-z);
    vec3 world=(cameraWorld*vec4(viewPos,1.)).xyz;
    vec3 worldNormal=normalize(cross(dFdx(world),dFdy(world)));
    c+=windowBounce(world,worldNormal,c,skyLight,exteriorSun);
    if(car.w>0. && z<23.) {
      float crossing=sweep(world)*(.22+skyLight.z);
      c+=crossing*(sqrt(max(c,vec3(0.)))*1.19+.105)*vec3(.67,.83,1.);
    }
    if(reflectFloor)c+=reflection(viewPos,world);
    if(night>0. && z<35.){
      vec3 transformed=c;
      midnight(transformed,world);
      c=mix(c,transformed,night*(1.-dread));
    }
    // Valley mist thickens toward the horizon when seen from above.
    vec3 eye=cameraWorld[3].xyz;
    if(eye.y>10.){
      vec3 ray=normalize(world-eye);
      float drop=max(0.,-ray.y);
      vec2 valley=eye.xz+ray.xz*eye.y/max(.02,drop);
      float range=length(valley);
      vec2 p=valley*.004+vec2(.0014,.0006)*spellTime;
      float cloud=texture2D(clouds,p).r*.63+texture2D(clouds,p*3.2).r*.26+texture2D(clouds,p*11.).r*.11;
      float veil=smoothstep(48.,310.,range+(cloud-.5)*95.);
      vec3 tint=mix(vec3(.084,.134,.226),vec3(.82,1.03,1.28),skyLight.x);
      tint=mix(tint,vec3(.48,.242,.263),skyLight.y);
      tint=mix(tint,vec3(.059,.052,.086),night);
      c=mix(c,tint*(.56+.84*cloud),veil*smoothstep(10.,50.,eye.y)*smoothstep(0.,.14,drop));
    }
    c*=1.-night*.46*dot(d,d);
    c*=1.-.53*sin(night*3.14159265);
    c*=1.-.72*dot(d,d);
    if(dread>0.){
      float luma=dot(c,vec3(.25,.65,.1));
      vec3 cold=mix(vec3(luma)*vec3(.54,.76,.95),c,.31);
      float beat=pow(.5+.5*sin(spellTime*9.),7.);
      cold*=.71-.16*peril*beat;
      cold*=1.-smoothstep(.058,.53,dot(d,d))*.87;
      cold.r+=peril*(.19+.18*beat)*dot(d,d);
      c=mix(c,cold,dread);
    }
    c=ACESFilmicToneMapping(c);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,mix(1.065,.89,night));
    c+=vec3(.002,.003,.009)*(1.-c);
    gl_FragColor=sRGBTransferOETF(vec4(max(vec3(0.),c),1.));
    gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)/255.;
  }
`,
)
grade.uniforms.toneMappingExposure = { value: 1.04 }
const aa = temporal(pass, target, pixel, frame, graded.texture, camera)
export function resizeOptics(detail) {
  const { width, height } = renderer.domElement
  pixel.set(1 / width, 1 / height)
  aa.resize(width, height, detail)
  simpleShadows.value = detail === 2
  frame.setSize(width, height)
  graded.setSize(width, height)
  const divisor = [2, 3, 4][detail]
  occlusion.setSize(Math.ceil(width / divisor), Math.ceil(height / divisor))
  grade.uniforms.aoPixel.value.set(1 / occlusion.width, 1 / occlusion.height)
  grade.uniforms.reflectFloor.value = detail !== 2
  haze.forEach((layer, i) => layer.setSize(Math.ceil(width / 2 ** (i + 1)), Math.ceil(height / 2 ** (i + 1))))
}
function draw(shader, destination) {
  quad.material = shader
  renderer.setRenderTarget(destination)
  quad.render(renderer)
}
export function expose() {
  aa.jitter()
  reflectBank()
  renderer.setRenderTarget(frame)
  renderer.render(scene, camera)
  contact.uniforms.seconds.value = clock.value
  draw(contact, occlusion)
  let previous = frame
  for (const layer of haze) {
    reduce.uniforms.first.value = previous === frame
    reduce.uniforms.image.value = previous.texture
    reduce.uniforms.texel.value.set(1 / previous.width, 1 / previous.height)
    draw(reduce, layer)
    previous = layer
  }
  if (mischief.value > 0) grade.uniforms.heartLocal.value.copy(doors[1].pivot.matrixWorld).invert()
  grade.uniforms.dread.value = dread.value
  grade.uniforms.peril.value = peril.value
  grade.uniforms.night.value = mischief.value
  grade.uniforms.spellTime.value = clock.value
  draw(grade, graded)
  aa.resolve(draw)
}

// Two static reflection probes. Only polished surfaces need the filtered
// cubemaps. Split their instance batches at the walls in world.put().
export function captureReflections() {
  const cube = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType })
  const probe = new T.CubeCamera(0.12, 240, cube)
  const filter = new T.PMREMGenerator(renderer)
  function capture(x, y, z) {
    probe.position.set(x, y, z)
    probe.update(renderer, scene)
    return filter.fromCubemap(cube.texture).texture
  }
  const garden = capture(-1.5, 2, 6.8)
  const sittingRoom = capture(1.04, 1.64, 0.82)
  scene.traverse((object) => {
    const metal = object.material
    if (!metal || !(metal.metalness > 0.2)) return
    metal.envMap = metal.userData.indoor ? sittingRoom : garden
    metal.envMapIntensity = 0.88
    metal.needsUpdate = true
  })
  cube.dispose()
  filter.dispose()
}
