import * as T from 'three'

// Static point-light shadows. Render the walls and furniture just once into
// a row of six depth views per lamp. This keeps the cost independent of
// the number of trees, needles, flames, wires and other moving details.
const resolution = 192
const faces = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]
let atlas
export function bakeLampShadows(scene, renderer) {
  const lights = []
  const casters = []
  const scale = new T.Vector3()
  const matrix = new T.Matrix4()
  scene.traverse((mesh) => {
    if (mesh.isPointLight) lights.push(mesh)
    if (!mesh.isInstancedMesh || !mesh.castShadow || mesh.material.transparent) return
    if (mesh.geometry.type !== 'BoxGeometry') return
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const position = matrix.elements
      if (Math.abs(position[12]) > 11 || Math.abs(position[14]) > 11) continue
      scale.setFromMatrixScale(matrix)
      if (Math.max(scale.x, scale.z, scale.y) < 0.19) continue
      if (scale.x * scale.y + scale.y * scale.z + scale.z * scale.x < 0.046) continue
      casters.push(matrix.clone())
    }
  })
  // Three puts the shadow-casting hearth light first, preserving scene order
  // for the other point lights. The hearth keeps its animated shadow.
  lights.sort((a, b) => Number(b.castShadow) - Number(a.castShadow))
  const depth = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying float distanceToFace;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        distanceToFace=-v.z;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying float distanceToFace;
      void main(){ gl_FragColor=vec4(distanceToFace,0.,0.,1.); }`,
  })
  const room = new T.Scene()
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), depth, casters.length)
  casters.forEach((m, i) => mesh.setMatrixAt(i, m))
  room.add(mesh)
  atlas = new T.WebGLRenderTarget(6 * resolution, lights.length * resolution, {
    format: T.RedFormat,
    type: T.HalfFloatType,
  })
  const view = new T.PerspectiveCamera(90, 1, 0.165, 10)
  const oldColor = renderer.getClearColor(new T.Color())
  const oldAlpha = renderer.getClearAlpha()
  const oldShadows = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = false
  renderer.setClearColor(new T.Color(12, 0, 0))
  atlas.scissorTest = true
  lights.forEach((light, row) => {
    if (light.castShadow) return
    view.position.copy(light.position)
    faces.forEach(([x, y, z], face) => {
      if (y) view.up.set(0, 0, -y)
      else view.up.set(0, 1, 0)
      view.lookAt(x + view.position.x, y + view.position.y, z + view.position.z)
      atlas.viewport.set(face * resolution, row * resolution, resolution, resolution)
      atlas.scissor.copy(atlas.viewport)
      renderer.setRenderTarget(atlas)
      renderer.render(room, view)
    })
  })
  renderer.setRenderTarget(null)
  renderer.setClearColor(oldColor, oldAlpha)
  renderer.shadowMap.enabled = oldShadows
  mesh.geometry.dispose()
  mesh.dispose()
  depth.dispose()
}

// Same axes as the six cameras above. Use a small contact bias, then soften
// the shadow as the surface separates from its blocker.
export const simpleShadows = { value: false }
const sampleLamp = `
uniform bool simpleShadows;
uniform sampler2D lampDepth;
float lampVisibility(vec3 ray,int row,float cosine){
  vec3 r=abs(ray);
  float distanceToFace=max(max(r.x,r.y),r.z);
  if(distanceToFace<.2)return 1.;
  vec2 local;
  float face;
  if(r.x==distanceToFace){
    face=ray.x>0.?0.:1.;
    local=vec2(sign(ray.x)*ray.z,ray.y);
  } else if(r.y==distanceToFace){
    face=ray.y>0.?2.:3.;
    local=vec2(-ray.x,-sign(ray.y)*ray.z);
  } else {
    face=ray.z>0.?4.:5.;
    local=vec2(-sign(ray.z)*ray.x,ray.y);
  }
  vec2 grid=1./vec2(6.,float(NUM_POINT_LIGHTS));
  vec2 uv=vec2(face,float(row))+.5+local*(.5/distanceToFace);
  float limit=distanceToFace-(.016+.022*(1.-cosine))*distanceToFace-.014;
  float blocker=texture2D(lampDepth,uv*grid).r;
  float radius=mix(.005,.023,smoothstep(.02,.94,limit-blocker));
  // The smaller kernel keeps a soft edge on the low-resolution path.
  if(simpleShadows){
    vec2 base=vec2(face,float(row));
    vec2 shift=vec2(.85,.53)*radius*.62;
    float a=texture2D(lampDepth,clamp(uv+shift,base+.003,base+.997)*grid).r;
    float b=texture2D(lampDepth,clamp(uv-shift,base+.003,base+.997)*grid).r;
    vec3 lit=smoothstep(vec3(-.062),vec3(.002),vec3(a,b,blocker)-limit);
    return .23+.77*dot(lit,vec3(1./3.));
  }
  float sum=0.;
  vec2 axis=vec2(.957,.29);
  for(int tap=0;tap<8;tap++){
    vec2 q=uv+axis*radius*(.34+.087*float(tap));
    q=clamp(q,vec2(face,float(row))+.003,vec2(face,float(row))+.997);
    float depth=texture2D(lampDepth,q*grid).r;
    sum+=smoothstep(-.062,.002,depth-limit);
    axis=mat2(-.737,.675,-.675,-.737)*axis;
  }
  return .23+.77*sum*.125;
}
`
// Keep the shadow samplers for the hearth statically indexed. Run the other
// point lights in a single loop, with an early out before BRDF evaluation.
const lamps = T.ShaderChunk.lights_fragment_begin
  .replace(
    '#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {',
    '#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {',
  )
  .replace(
    '#pragma unroll_loop_end',
    `#pragma unroll_loop_end
  for(int lightIndex=NUM_POINT_LIGHT_SHADOWS;lightIndex<NUM_POINT_LIGHTS;lightIndex++){
    pointLight=pointLights[lightIndex];
    vec3 delta=geometryPosition-pointLight.position;
    if(dot(delta,delta)>=pointLight.distance*pointLight.distance || dot(delta,geometryNormal)>=0.)continue;
    getPointLightInfo(pointLight,geometryPosition,directLight);
    vec3 ray=delta*mat3(viewMatrix);
    float cosine=saturate(dot(geometryNormal,directLight.direction));
    float visible=lampVisibility(ray,lightIndex,cosine);
    directLight.color*=visible;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
`,
  )

export function shadeLamps(shader) {
  shader.uniforms.simpleShadows = simpleShadows
  shader.uniforms.lampDepth = { value: atlas.texture }
  shader.fragmentShader =
    sampleLamp + shader.fragmentShader.replace('#include <lights_fragment_begin>', lamps)
}
