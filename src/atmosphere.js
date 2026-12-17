import * as T from 'three'
import { noise } from './world.js'

// Periodic noise shared by the moving air and the curtains of northern light.
const size = 256
const cells = new Uint8Array(size * size)
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const u = x / size,
      v = y / size
    const layer = (x, y) =>
      noise.noise(x * 9, y * 9, 2) +
      0.45 * noise.noise(x * 23, y * 23, 19) +
      0.17 * noise.noise(x * 58, y * 58, 6)
    const a = (1 - u) * layer(u, v) + u * layer(u - 1, v)
    const b = (1 - u) * layer(u, v - 1) + u * layer(u - 1, v - 1)
    cells[x + size * y] = Math.max(0, Math.min(255, 127 + 158 * ((1 - v) * a + v * b)))
  }
}
export const air = new T.DataTexture(cells, size, size, T.RedFormat)
air.wrapS = air.wrapT = T.RepeatWrapping
air.magFilter = air.minFilter = T.LinearFilter
air.needsUpdate = true

export const aurora = `
  vec3 borealis(vec3 v,float a,float t){
    vec2 horizon=normalize(v.xz+vec2(.0001));
    float h=v.y;
    vec3 glow=vec3(0.);
    float ripples=texture2D(air,horizon*.43+t*.018).r;
    float wind=.10*sin(4.*a+t*.61)+.05*cos(a*9.-t*.45)+.063*ripples;
    for(int band=0;band<4;band++){
      float k=float(band);
      float sway=.07*sin(a*6.+t+.48*k)+.018*sin(18.*a-.81*t+k);
      vec2 p=horizon*(1.+.018*k)+wind*.34+sway*.16;
      float base=.256+.046*k+wind+sway;
      float y=h-base;
      vec2 fold=p+vec2(sway*.28+y*.03,wind*.1)+.025*t;
      float pleat=texture2D(air,fold*2.15).r;
      float ray=texture2D(air,fold*9.7).r;
      float curtain=exp(-max(y,0.)*10.8)*smoothstep(-.022,.044,y);
      float exposure=.51+.37*cos(a*5.+k*.7+t*.36)+.21*ripples;
      vec3 colors=mix(vec3(.013,.202,.142),vec3(.119,.035,.242),smoothstep(.026,.24,y));
      glow+=colors*curtain*exposure*(.2+.99*pleat+.57*ray);
    }
    return glow*smoothstep(.08,.21,h)*(1.-smoothstep(.67,.91,h));
  }
`

// A distant world in the other sky. Project the surface onto a sphere so
// that the crust, faults and cloud bands all foreshorten at the limb.
export const otherWorld = `
  float rockField(vec3 p) {
    return texture2D(air,p.xy+.41*p.z).r*.58+
           texture2D(air,p.yz-.29*p.x).r*.42;
  }
  vec3 planet(vec3 sky,vec3 ray,vec3 axis,float distanceToAxis) {
    if(distanceToAxis>.38) return sky;
    vec3 east=normalize(cross(axis,vec3(0.,1.,0.)));
    vec2 q=vec2(dot(ray,east),dot(ray,cross(east,axis)))/.081;
    float r=length(q);
    vec3 lightDir=normalize(vec3(-.68,.56,-.34));
    float grazing=max(0.,dot(q,lightDir.xy)/max(.001,r));
    float halo=exp(-2.7*abs(r-1.))+.54*exp(-17.*abs(r-1.));
    sky+=vec3(.29,.037,.016)*halo*(.18+.82*grazing);
    if(r>1.04) return sky;

    vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));
    float angle=.003*time;
    vec3 p=n;
    p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
    vec3 warp=vec3(rockField(p*.22),rockField(p.zxy*.36),rockField(p.yzx*.65));
    p+=.29*(warp-.5);
    float basalt=rockField(p*.35)+.51*rockField(p*.94)+.25*rockField(p*2.7)+.13*rockField(p*7.2);
    float fissure=abs(basalt-.94);
    float lava=(exp(-53.*fissure)+.18*exp(-13.*fissure))*smoothstep(.51,.71,warp.y);
    float sun=dot(n,lightDir);
    float lit=smoothstep(-.08,.72,sun+.39*(basalt-.94));
    vec3 crust=vec3(.012,.004,.014)+vec3(.046,.008,.009)*basalt*basalt;
    crust+=vec3(.84,.127,.035)*lit*(.21+.83*basalt);
    crust+=vec3(1.58,.246,.038)*lava;
    float limb=pow(1.-n.z,3.);
    crust+=vec3(1.56,.36,.091)*limb*(.045+grazing*grazing);
    float edge=max(.006,1.1*fwidth(r));
    return mix(crust,sky,smoothstep(1.-edge,1.+edge,r));
  }
`

// March the visible part of each ray, stopping at the first opaque surface.
// The last two channels of the half-resolution contact pass store luminance
// for cold ground haze and the spill of lamplight in snow and wood smoke.
export const airLight = `
  uniform sampler2D air;
  uniform mat4 eyeToWorld;
  uniform float seconds;
  float pool(vec3 d){
    float r=dot(d,d);
    return max(0.,1./(.67+r)-.081);
  }
  vec2 scatteredLight(vec3 p){
    float len=length(p);
    vec3 eye=eyeToWorld[3].xyz;
    vec3 ray=mat3(eyeToWorld)*(p/len);
    float span=min(30.,len);
    float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float stepSize=span/14.;
    vec2 drift=seconds*vec2(-.0051,.0017);
    vec2 sum=vec2(0.);
    for(int j=0;j<14;j++){
      vec3 world=eye+ray*stepSize*(float(j)+dust);
      vec2 q=abs(world.xz);
      bool house=q.x<4.61&&q.y<3.48;
      bool lobby=world.x>1.68&&world.x<4.64&&abs(world.z+4.49)<1.32;
      if(house||lobby){
        if(world.y>.4&&world.y<3.){
          float cone=pool((world-vec3(3.46,.94,1.51))*vec3(1.18,.71,1.));
          sum.y+=cone*.034;
          if(car.w>0.)sum.x+=sweep(world)*.083;
        }
        continue;
      }
      float edge=smoothstep(6.,16.,length(q));
      float wind=texture2D(air,world.xz*.041+world.y*.019+drift).r;
      float height=world.y-max(0.,q.x-11.)*.28;
      float low=1.-smoothstep(.15,2.8+3.*wind,height);
      sum.x+=low*(.05+.95*edge)*wind*wind*.016;
      if(q.x<10.&&q.y<12.){
        float windows=pool(world-vec3(-2.32,1.67,3.52))+pool(world-vec3(2.43,1.67,3.52));
        float tree=pool((world-vec3(-6.,2.1,5.5))*vec3(.81,.45,.81));
        float porch=pool(world-vec3(4.89,1.91,-4.49));
        sum.y+=(windows*1.71+.74*tree+porch)*(.006+.012*wind);
      }
    }
    return sum*stepSize;
  }
`

// Above the western hills the last sunlight picks out the lower edges of
// two slowly separating layers of cloud. Celestial colours stay in HDR.
export const twilight = `
  uniform vec4 eveningLight;
  uniform vec3 sunRay;
  vec3 daylightSky(vec3 v,vec3 night){
    float day=eveningLight.x;
    float dusk=eveningLight.y;
    float h=max(0.,v.y);
    float alignment=dot(v,sunRay);
    float r=length(v-sunRay);
    float west=pow(max(0.,alignment),4.);
    vec3 blue=mix(vec3(1.45,1.66,1.91),vec3(.071,.248,.58),1.-exp(-h*3.8));
    vec3 sunset=mix(vec3(.86,.405,.34)+vec3(.95,.30,.044)*west,
                    vec3(.029,.061,.199),1.-exp(-h*5.1));
    vec3 col=mix(night,blue,day);
    col=mix(col,sunset,dusk);
    vec2 p=v.xz/(.09+h)*vec2(.067,.119);
    float weather=texture2D(air,p+vec2(time*.0013,0.)).r;
    float lace=texture2D(air,p*3.4-vec2(time*.0015,time*.0009)).r;
    float cloud=smoothstep(.43,.79,weather*.84+lace*.36)*smoothstep(.0,.16,h);
    vec3 silver=mix(vec3(1.63,1.58,1.48),vec3(.27,.189,.27),dusk);
    silver+=vec3(1.8,.6,.22)*west*(.26+dusk)*exp(-6.*h);
    col=mix(col,silver,cloud*(day+.22*dusk)*.84);
    vec3 warmth=mix(vec3(1.3,.92,.59),vec3(1.9,.58,.15),dusk);
    col+=day*warmth*(.42*west+1.38*exp(-r*12.)+9.*exp(-r*90.)
          +14.*(1.-smoothstep(.014,.016,r)))*(1.-.76*cloud);
    return col;
  }
`

// Project the fan of light caught by the west gable back through the nine
// panes. The projected mullions travel across the room with the car.
export const passingLight = `
  uniform vec4 car;
  float sweep(vec3 p) {
    if(car.w==0. || abs(p.z)>3.33 || abs(p.x)>4.5 || p.y<.36 || p.y>3.1) return 0.;
    vec3 source=vec3(car.x+sin(car.z)*2.23,.91,car.y+cos(car.z)*2.23);
    float forward=(1.03-source.z)*cos(car.z);
    float glancing=smoothstep(-1.1,4.,forward)*(1.-smoothstep(5.,17.,forward));
    if(glancing==0.)return 0.;
    vec3 delta=p-source;
    vec2 window=source.zy+delta.zy*((-4.5-source.x)/delta.x)-vec2(1.03,1.83);
    vec2 cell=window/vec2(1.04,1.16);
    float edge=max(abs(cell.x),abs(cell.y));
    vec2 grid=abs(fract(cell*3.)-.5);
    float panes=smoothstep(.017,.12,min(grid.x,grid.y));
    float depth=clamp((p.x+4.5)*.12,0.,1.);
    return (1.-smoothstep(.42,.52+.083*depth,edge))*(.33+.67*panes)*glancing*car.w*(1.-depth*.45);
  }
`
