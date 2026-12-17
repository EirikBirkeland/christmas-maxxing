import * as T from 'three'
import winterFox from '../art/fox-midnight.jpg'
import { clock, mischief } from './spell.js'

// Locations are in pixels of the original artwork. vMapUv includes the
// frame's crop, so these details stay registered even at a grazing angle.
const pigment = `
uniform float midnightAmount;
uniform float pictureTime;
float softEdge(float d) {
  return 1.-smoothstep(-.85,.85,d);
}
float brush(vec2 p){
  return fract(52.982*fract(dot(floor(p),vec2(.06711,.005837))));
}
float glimmer(vec2 p, vec2 center, float radius){
  float r=length(p-center)/radius;
  return exp(-r*r)+.052*exp(-r*.52);
}
`

// A dark wool coat and a drooping, pointed cap. Modulate the silhouette
// with the underlying brushwork so that it belongs to the painted surface.
const visitor = `
vec3 visitor(vec3 paint,vec2 q,float strength) {
  if(abs(q.x)>.43 || q.y<-.09 || q.y>1.04)return paint;
  float grain=brush(310.*q);
  q.x+=.007*(grain-.5);
  float head=length((q-vec2(0.,.285))*vec2(1.,.91))-.13;
  float cap=max(abs(q.x-.078*pow(max(0.,1.-4.*q.y),2.))-.04-.46*q.y,abs(q.y-.133)-.12);
  float coat=max(abs(q.x)-.112-.167*(q.y-.32),abs(q.y-.636)-.306);
  float feet=max(abs(abs(q.x)-.081)-.044,abs(q.y-.94)-.058);
  float shape=min(min(head,cap),min(coat,feet));
  float mask=softEdge(shape*39.);
  vec3 dark=vec3(.003,.002,.005)+paint*(.06+.07*grain);
  dark+=vec3(.049,.001,.003)*softEdge(cap*38.)*(.55+grain*.46);
  dark+=vec3(.16,.075,.032)*glimmer(vec2(abs(q.x),q.y),vec2(.052,.297),.016);
  return mix(paint,dark,mask*strength);
}
`
const details = {
  moonlight: `
    // The curtain behind one pane parts for a few seconds, then closes.
    vec2 q=(p-vec2(1106.,553.))/61.;
    float behindPane=softEdge(abs(p.x-1106.)-9.)*softEdge(abs(p.y-585.)-29.);
    float reveal=smoothstep(-.55,.34,cos(.51*pictureTime));
    c=visitor(c,q,behindPane*(.18+.74*reveal));
  `,
  sleigh: `
    vec2 q=(p-vec2(696.,534.))/81.;
    c=visitor(c,q,.81);
    float shade=length((p-vec2(705.,615.))*vec2(.06,.37));
    c*=1.-.24*exp(-shade*shade);
  `,
  fjord: `
    // The boat is empty. Its reflection has a passenger.
    vec2 q=(p-vec2(875.,998.))/vec2(137.,-143.);
    q.x+=.024*sin(p.y*.84+pictureTime*.78)+.03*(brush(vec2(floor(p.y*.45),1.))-.5);
    c=visitor(c,q,.91*(.78+.22*sin(.92*p.y)) * smoothstep(841.,888.,p.y));
  `,
  birds: `
    // Two tiny catchlights slip sideways together and occasionally go dark.
    vec2 eye=p.x<800.?p-vec2(598.,199.):p-vec2(1031.,465.);
    if(length(eye)<11.){
      float shut=pow(max(0.,cos(pictureTime*.86)),280.);
      float look=3.9*sin(pictureTime*.65+.8*sin(pictureTime*.47));
      c*=1.-.84*softEdge(length(eye)-8.);
      c+=vec3(.32,.205,.126)*glimmer(eye,vec2(look,-1.6),1.82)*(1.-shut);
      c=mix(c,vec3(.017,.008,.012),shut*softEdge(length(eye)-9.));
    }
  `,
  deer: `
    float shine=glimmer(p,vec2(569.,489.),3.1)+glimmer(p,vec2(609.,613.),2.4)
      +glimmer(p,vec2(865.,597.),2.8)+glimmer(p,vec2(1090.,467.),3.)
      +glimmer(p,vec2(1125.,469.),3.);
    c*=vec3(.85,.82,.92);
    c+=vec3(.47,.052,.023)*shine*(.76+.24*sin(.68*pictureTime));
  `,
}

// Both canvases have the same dimensions. Keep the frame's crop and let
// the painted face change in the darkest part of the transition.
function hauntFox(material) {
  const night = new T.TextureLoader().load(winterFox)
  night.colorSpace = T.SRGBColorSpace
  night.anisotropy = 8
  material.customProgramCacheKey = () => 'fox-midnight'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.midnightAmount = mischief
    shader.uniforms.winterFox = { value: night }
    shader.fragmentShader =
      'uniform sampler2D winterFox; uniform float midnightAmount;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          vec3 dusk=texture2D(map,vMapUv).rgb;
          vec3 nightPaint=texture2D(winterFox,vMapUv).rgb;
          float turn=smoothstep(.32,.66,midnightAmount);
          vec3 oil=mix(dusk,nightPaint,turn);
          diffuseColor.rgb*=oil;
        `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          totalEmissiveRadiance*=oil;
          vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1536.,1024.);
          vec2 eye=p-(p.x<887.?vec2(847.,332.):vec2(926.,332.));
          float shine=1.-smoothstep(6.,14.,length(eye));
          totalEmissiveRadiance+=turn*nightPaint*(.48+shine*2.7);
        `,
        )
  }
}

export function hauntPainting(material, subject) {
  if (subject === 'fox') return hauntFox(material)
  const effect = details[subject]
  const figure = effect.includes('visitor(') ? visitor : ''
  material.customProgramCacheKey = () => 'painting-' + subject
  material.onBeforeCompile = (shader) => {
    shader.uniforms.midnightAmount = mischief
    shader.uniforms.pictureTime = clock
    shader.fragmentShader =
      pigment +
      figure +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(midnightAmount>0.){
        vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*vec2(textureSize(map,0));
        vec3 c=outgoingLight;
        ${effect}
        outgoingLight=mix(outgoingLight,c,midnightAmount);
      }
      #include <opaque_fragment>`,
      )
  }
}
