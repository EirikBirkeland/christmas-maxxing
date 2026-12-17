import * as T from 'three'

// A scrambled subpixel pattern samples the thin tinsel, branches and ironwork
// over eight frames. Limit history to the current neighbourhood so moving
// flames, ornaments and snow can replace it without leaving long trails.
const pattern = [
  [-3, 1],
  [5, -5],
  [-7, -3],
  [1, 7],
  [7, 3],
  [-1, -1],
  [3, -7],
  [-5, 5],
]
export function temporal(pass, target, pixel, frame, image, camera) {
  const histories = [target(), target()]
  const previous = new T.Matrix4()
  const reprojection = new T.Matrix4()
  const sampleOffset = new T.Vector2()
  let enabled = false
  let tick = 0
  const combine = pass(
    {
      image,
      history: null,
      depth: frame.depthTexture,
      pixel,
      reprojection,
      sampleOffset,
      projection: camera.projectionMatrix,
      first: true,
    },
    `
    uniform sampler2D image,history,depth;
    uniform mat4 reprojection,projection;
    uniform vec2 pixel,sampleOffset;
    uniform bool first;
    // Five bilinear taps approximate a bicubic reconstruction. Without this
    // a stationary view gets slightly softer with every sample.
    vec3 historyAt(vec2 uv){
      vec2 pos=uv/pixel;
      vec2 base=floor(pos-.5)+.5;
      vec2 f=pos-base;
      vec2 w0=f*(-.5+f*(1.-.5*f));
      vec2 w1=1.+f*f*(-2.5+1.5*f);
      vec2 w2=f*(.5+f*(2.-1.5*f));
      vec2 w3=f*f*(-.5+.5*f);
      vec2 middle=w1+w2;
      vec2 c=(base+w2/middle)*pixel;
      vec2 a=(base-1.)*pixel,b=(base+2.)*pixel;
      vec3 sum=texture2D(history,c).rgb*middle.x*middle.y;
      sum+=(texture2D(history,vec2(a.x,c.y)).rgb*w0.x+texture2D(history,vec2(b.x,c.y)).rgb*w3.x)*middle.y;
      sum+=(texture2D(history,vec2(c.x,a.y)).rgb*w0.y+texture2D(history,vec2(c.x,b.y)).rgb*w3.y)*middle.x;
      return sum/(1.-(w0.x+w3.x)*(w0.y+w3.y));
    }
    void main(){
      float z=texture2D(depth,v).r*2.-1.;
      float linear=projection[3][2]/(z+projection[2][2]);
      vec4 oldClip=reprojection*vec4(v*2.-1.,z,1.);
      vec2 uv=.5+.5*oldClip.xy/oldClip.w;
      // Both history and output live on the fixed display grid. Only the
      // newly rendered scene was sampled away from the pixel centre.
      vec3 now=texture2D(image,v-sampleOffset).rgb;
      if(first || oldClip.w<=0. || any(greaterThan(abs(uv-.5),vec2(.4999)))){
        gl_FragColor=vec4(now,linear);
        return;
      }
      vec4 old=texture2D(history,uv);
      vec3 lo=now,hi=now;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec3 tap=texture2D(image,v+vec2(i,j)*pixel).rgb;
        lo=min(lo,tap);
        hi=max(hi,tap);
      }
      float motion=length((uv-v)/pixel);
      float disocclusion=smoothstep(.008,.064,abs(old.a-linear*oldClip.w)/max(.7,linear));
      float weight=mix(.819,.57,smoothstep(.8,14.,motion));
      weight*=1.-disocclusion*smoothstep(.92,2.,motion);
      vec3 prior=clamp(historyAt(uv),lo-.008,hi+.008);
      float delta=length(prior-now);
      weight*=1.-.44*smoothstep(.32,1.,delta);
      gl_FragColor=vec4(mix(now,prior,weight),linear);
    }
  `,
  )
  const present = pass(
    { result: null, pixel },
    `
    uniform sampler2D result;
    uniform vec2 pixel;
    void main(){
      vec3 c=texture2D(result,v).rgb;
      vec3 around=texture2D(result,v+vec2(pixel.x,0.)).rgb
        +texture2D(result,v-vec2(pixel.x,0.)).rgb
        +texture2D(result,v+vec2(0.,pixel.y)).rgb
        +texture2D(result,v-vec2(0.,pixel.y)).rgb;
      // Low-contrast sharpening restores detail on fabrics and wood.
      gl_FragColor=vec4(c+clamp((c-.25*around)*.37,-.027,.027),1.);
    }
  `,
  )
  // At reduced resolution a subpixel shift can span several display pixels.
  // Smooth across stair steps along the edge, once, with no history buffers.
  const spatial = pass(
    { image, pixel },
    `
    uniform sampler2D image;
    uniform vec2 pixel;
    const vec3 luma=vec3(.299,.587,.114);
    void main(){
      vec3 center=texture2D(image,v).rgb;
      float nw=dot(texture2D(image,v+vec2(-.5,.5)*pixel).rgb,luma);
      float ne=dot(texture2D(image,v+vec2(.5,.5)*pixel).rgb,luma);
      float sw=dot(texture2D(image,v+vec2(-.5,-.5)*pixel).rgb,luma);
      float se=dot(texture2D(image,v+vec2(.5,-.5)*pixel).rgb,luma);
      float low=min(min(nw,ne),min(sw,se));
      float high=max(max(nw,ne),max(sw,se));
      if(high-low<max(.027,high*.115)){
        gl_FragColor=vec4(center,1.);
        return;
      }
      vec2 tangent=vec2(nw+ne-sw-se,nw+sw-ne-se);
      float slope=max(abs(tangent.x),abs(tangent.y));
      vec2 stepUV=pixel*tangent*(.72/(slope+.035));
      vec3 along=texture2D(image,v-stepUV).rgb+texture2D(image,v+stepUV).rgb;
      gl_FragColor=vec4(mix(center,.5*along,.58),1.);
    }
  `,
  )
  return {
    resize(width, height, detail) {
      enabled = detail === 0
      for (const buffer of histories) {
        if (enabled) buffer.setSize(width, height)
        else buffer.setSize(1, 1)
      }
      tick = 0
    },
    jitter() {
      if (!enabled) return
      const [x, y] = pattern[tick % pattern.length]
      sampleOffset.set((x * pixel.x) / 16, (y * pixel.y) / 16)
      camera.projectionMatrix.elements[8] = sampleOffset.x * 2
      camera.projectionMatrix.elements[9] = sampleOffset.y * 2
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    },
    resolve(draw) {
      if (!enabled) return draw(spatial, null)
      // Undo the sampling offset before computing camera motion. This also
      // keeps it out of gameplay, frustum queries and the next detail level.
      camera.updateProjectionMatrix()
      reprojection.multiplyMatrices(previous, camera.matrixWorld).multiply(camera.projectionMatrixInverse)
      previous.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const current = histories[tick % 2]
      combine.uniforms.history.value = histories[(tick + 1) % 2].texture
      combine.uniforms.first.value = tick === 0
      draw(combine, current)
      present.uniforms.result.value = current.texture
      draw(present, null)
      tick++
    },
  }
}
