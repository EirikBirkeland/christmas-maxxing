import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Reflective shadow map. Each texel records the first opaque surface reached
// by a small cone of light escaping the firebox. Keep the surface normal
// scaled by its diffuse reflectance and the axial distance to the surface.
const opening = new T.Vector3(3.505, 1.01, 1.5)
const spread = 125
const rays = 32
const sampleRoom = {
  vertexShader: `
    varying vec3 bounce;
    varying float depth;
    void main(){
      vec4 hit=instanceMatrix*vec4(position,1.);
      mat3 axes=mat3(instanceMatrix);
      vec3 local=normal/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
      float reflectance=dot(instanceColor,vec3(.6,.34,.06));
      bounce=normalize(mat3(modelMatrix)*axes*local)*clamp(reflectance,.045,.77);
      vec4 eye=modelViewMatrix*hit;
      depth=-eye.z;
      gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader: `
    varying vec3 bounce;
    varying float depth;
    void main(){gl_FragColor=vec4(bounce,depth);}
  `,
}

// Gather once into 12 cm cells. The incident direction and total flux fit
// together in a half-float texel. The running cost is two linear lookups.
const size = new T.Vector3(72, 24, 54)
const dimensions = new T.Vector3(9, 2.76, 6.666667)
const lower = new T.Vector3(-4.5, 0.36, -3.333333)
const lightGrid = new T.WebGLRenderTarget(size.x * size.z, size.y, {
  type: T.HalfFloatType,
  depthBuffer: false,
})
const pulse = { value: 1 }
let flame

function gather(reflectors) {
  const shader = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      reflectors: { value: reflectors },
      size: { value: size },
      dimensions: { value: dimensions },
      lower: { value: lower },
      opening: { value: opening },
      tangent: { value: Math.tan((spread * Math.PI) / 360) },
    },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      uniform sampler2D reflectors;
      uniform vec3 size,dimensions,lower,opening;
      uniform float tangent;
      void main() {
        vec3 index=vec3(mod(gl_FragCoord.x,size.x),gl_FragCoord.y,floor(gl_FragCoord.x/size.x)+.5);
        vec3 point=lower+dimensions*index/size;
        const float pitch=2./${rays}.;
        vec4 sum=vec4(0.);
        for(int y=0;y<${rays};y++)for(int x=0;x<${rays};x++) {
          vec4 sampleHit=texelFetch(reflectors,ivec2(x,y),0);
          if(sampleHit.a<.04)continue;
          vec2 uv=((vec2(x,y)+.5)*pitch-1.)*tangent;
          vec3 ray=vec3(-1.,uv.y,-uv.x);
          float cosine=inversesqrt(dot(ray,ray));
          float area=pitch*tangent;
          // The solid angle of a pixel on the plane falls as cos^3.
          float flux=area*area*cosine*cosine*cosine;
          vec3 toward=opening+ray*sampleHit.w-point;
          float d2=dot(toward,toward);
          float footprint=.09+.62*area*sampleHit.w;
          vec3 axis=toward*inversesqrt(d2+.0001);
          float outgoing=max(0.,-dot(axis,sampleHit.rgb));
          sum+=vec4(axis,1.)*(outgoing*flux/(d2+footprint*footprint));
        }
        gl_FragColor=sum;
      }`,
  })
  const quad = new FullScreenQuad(shader)
  return quad
}

export function bakeFirelight(scene, renderer) {
  const capture = new T.WebGLRenderTarget(rays, rays, { type: T.HalfFloatType })
  const lens = new T.PerspectiveCamera(spread, 1, 0.055, 8.15)
  lens.position.copy(opening)
  lens.lookAt(opening.x - 1, opening.y, opening.z)
  lens.layers.set(30)
  const receivers = []
  scene.traverse((o) => {
    if (o.isPointLight && o.castShadow) flame = o
    if (!o.isInstancedMesh || !o.instanceColor || !o.castShadow || o.material.transparent) return
    receivers.push(o)
    o.layers.enable(30)
  })
  const oldTarget = renderer.getRenderTarget()
  const background = scene.background
  const alpha = renderer.getClearAlpha()
  const enabled = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = false
  scene.background = null
  renderer.setClearAlpha(0)
  scene.overrideMaterial = new T.ShaderMaterial(sampleRoom)
  renderer.setRenderTarget(capture)
  renderer.render(scene, lens)
  scene.overrideMaterial.dispose()
  scene.overrideMaterial = null
  scene.background = background
  for (const mesh of receivers) mesh.layers.disable(30)
  renderer.setClearAlpha(alpha)
  const field = gather(capture.texture)
  renderer.setRenderTarget(lightGrid)
  field.render(renderer)
  renderer.setRenderTarget(oldTarget)
  renderer.shadowMap.enabled = enabled
  field.material.dispose()
  field.dispose()
  capture.dispose()
}
export function firelight() {
  pulse.value = flame.intensity / 2.45
}

const bounce = `
  uniform sampler2D bounced;
  uniform vec3 gridSize,roomCorner,roomSize;
  uniform float firePulse;
  vec3 hearthBounce(vec3 point,vec3 normal){
    vec3 uv=(point-roomCorner)/roomSize;
    if(any(lessThan(uv,vec3(.004)))||any(greaterThan(uv,vec3(.996))))return vec3(0.);
    // Offset the lookup into the room, clear of the reflecting surface.
    vec3 cell=clamp(uv*gridSize+normal*.52,vec3(.5),gridSize-.5);
    vec2 address=vec2((floor(cell.z-.5)+cell.x/gridSize.x)/gridSize.z,cell.y/gridSize.y);
    vec4 first=texture2D(bounced,address);
    vec4 second=texture2D(bounced,address+vec2(1./gridSize.z,0.));
    vec4 incoming=mix(first,second,fract(cell.z-.5));
    float facing=dot(normal,incoming.xyz)/max(incoming.w,.001);
    float response=.25*(1.+facing)*(1.+facing);
    float energy=min(1.,incoming.w*response*1.4);
    vec3 honey=mix(vec3(1.,.331,.067),vec3(.53,.079,.018),mischief);
    return honey*(energy*firePulse);
  }
`
export function lightHearth(shader) {
  shader.uniforms.bounced = { value: lightGrid.texture }
  shader.uniforms.gridSize = { value: size }
  shader.uniforms.roomCorner = { value: lower }
  shader.uniforms.roomSize = { value: dimensions }
  shader.uniforms.firePulse = pulse
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', bounce + '\nvoid main() {').replace(
    '#include <opaque_fragment>',
    `
      vec3 inRoom=lightUVW*vec3(24.,7.,20.)-vec3(12.,0.,10.);
      vec3 hearth=hearthBounce(inRoom,normal*mat3(viewMatrix));
      outgoingLight+=hearth*diffuseColor.rgb*(1.-metalnessFactor);
      #include <opaque_fragment>
    `,
  )
}
