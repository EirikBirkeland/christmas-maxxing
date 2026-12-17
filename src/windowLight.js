import { loftSteps, floor, loft, half } from './world.js'

// Use wall-local coordinates for both the openings and the light they admit.
// Each line gives centre, width, sill height, height and number of lights across.
export const openings = {
  dining: [-2.32, 2.03, 1.28, 1.18, 6],
  tree: [2.43, 1.28, 1.24, 1.22, 4],
  kitchen: [2.5, 1.54, 1.35, 1.1, 4],
  gable: [1.03, 1.04, 1.25, 1.16, 3],
  loft: [0, 0.87, 3.86, 1, 2],
  porch: [0, 0.82, 1.35, 1.1, 2],
}

function pane([u, width, base, height, cols]) {
  return `vec4(${u},${base + height / 2},${width},${height}),${cols}.0`
}
const stairs = [loftSteps.start, loftSteps.end, loftSteps.z, loftSteps.width / 2]

export const windowLight = `
  // A broad, cold patch from the sky and the snow immediately below the sill.
  // Fold wall coordinates into (across, up, depth) to share the same model.
  float reveal(vec3 local, vec3 face, vec4 frame, float cols) {
    vec3 delta=vec3(frame.xy-local.xy,local.z);
    float area=frame.z*frame.w;
    float r2=dot(delta,delta)+.28*area;
    float angle=max(0.,dot(face,delta));
    float through=local.z*inversesqrt(r2);
    return (.27+.73*through)*(.14+angle*inversesqrt(r2))*area/(.33*area+r2);
  }

  // Trace toward the light, intersect the glass, then filter the painted
  // muntins analytically. The penumbra widens with distance into the room.
  float sash(vec2 p,float reach,vec4 frame,float cols) {
    vec2 halfSize=.5*frame.zw;
    vec2 rel=p-frame.xy;
    vec2 rim=halfSize-abs(rel);
    float blur=.011+reach*.014;
    if(min(rim.x,rim.y)<-blur) return 0.;
    vec2 edge=smoothstep(vec2(.055-blur),vec2(.055+blur),rim);
    vec2 pitch=frame.zw/vec2(cols,3.);
    vec2 bar=abs(fract((rel+halfSize)/pitch+.5)-.5)*pitch;
    vec2 transmission=smoothstep(vec2(.022-blur),vec2(.022+blur),bar);
    float tie=(rel.y/frame.w+.14)*5.;
    float curtain=smoothstep(.155-blur,.248+blur,rim.x+.154*exp(-tie*tie));
    return edge.x*edge.y*transmission.x*transmission.y*mix(.16,1.,curtain);
  }

  float furniture(vec3 p,vec3 ray) {
    float visibility=1.;
    // The tabletop blocks a patch of the lower steps and rug.
    if(p.y<1.14){
      float t=(1.14-p.y)/ray.y;
      vec2 gap=abs(p.xz+ray.xz*t-vec2(-2.5,1.71))-vec2(1.01,.495);
      visibility=.12+.88*smoothstep(-.076,.076,max(gap.x,gap.y));
    }
    // Intersect the inclined run of the stairs.
    const vec4 stair=vec4(${stairs.join(',')});
    const float gradient=${loft - floor}/(stair.y-stair.x);
    float t=(${floor}+gradient*(p.x-stair.x)-p.y)/(ray.y-gradient*ray.x);
    vec2 crossing=p.xz+t*ray.xz;
    float side=stair.w-abs(crossing.y-stair.z);
    float end=min(crossing.x-stair.x,stair.y-crossing.x);
    visibility*=1.-.91*smoothstep(.01,.16,t)*smoothstep(-.04,.07,min(side,end));
    return visibility;
  }

  vec3 windowBounce(vec3 p, vec3 face, vec3 color, vec4 sky, vec3 sunDir) {
    bool porch=p.x>1.84 && p.x<4.46 && p.z< -3.34 && p.z>-5.6 && p.y>=.35 && p.y<2.85;
    if(!porch && (abs(p.x)>4.46 || abs(p.z)>${half - 0.04} || p.y< -2.33 || p.y>5.6))return vec3(0.);
    float day=sky.x;
    vec3 snowColor=mix(vec3(.032,.066,.135),vec3(.216,.32,.51),day);
    vec3 diffuse=min(vec3(.84),sqrt(max(vec3(0.),color))+.041);
    if(porch){
      float frost=reveal(vec3(3.15-p.x,p.y,5.65+p.z),vec3(-face.x,face.y,-face.z),${pane(openings.porch)});
      return snowColor*diffuse*frost;
    }
    float side=sign(p.x);
    vec3 end=vec3(-side*p.z,p.y,4.5-abs(p.x));
    vec3 normalEnd=vec3(-side*face.z,face.y,side*face.x);
    if(p.y<.32){
      if(p.y>-.057 || p.x>-.75) return vec3(0.);
      float cold=reveal(end,normalEnd,vec4(-2.16,-.565,.53,.53),2.);
      cold+=reveal(end,normalEnd,vec4(-.42,-.675,1.06,.75),2.);
      return snowColor*diffuse*cold;
    }

    // Afternoon sun hangs above the garden. Moonlight comes from across
    // the back stairs. The last rays leave the timber before twilight.
    vec3 ray=day>.12 ? sunDir : normalize(vec3(-.68,.46,-.75));
    float sunlight=day*smoothstep(.008,.106,ray.y);
    vec3 beam=day>.12 ? mix(vec3(1.72,1.24,.749),vec3(1.66,.671,.257),sky.y)*sunlight
                      : vec3(.046,.104,.227)*sky.w;
    float west=(4.5+p.x)/(-ray.x);
    vec2 gable=p.zy+west*ray.zy;
    float bounce=0.,pattern=0.;
    if(p.y>=3.07) {
      if(p.x>-2.76 && p.x<2.32) return vec3(0.);
      bounce=reveal(end,normalEnd,${pane(openings.loft)});
      if(p.x<0.)pattern=sash(gable,west,${pane(openings.loft)});
    } else {
      bounce=reveal(end,normalEnd,${pane(openings.gable)});
      vec3 front=vec3(p.xy,${half}-p.z);
      vec3 back=vec3(-p.x,p.y,${half}+p.z);
      bounce+=reveal(front,face,${pane(openings.dining)})+reveal(front,face,${pane(openings.tree)});
      bounce+=reveal(back,vec3(-face.x,face.y,-face.z),${pane(openings.kitchen)});
      float reach=day>.12 ? front.z/ray.z : -back.z/ray.z;
      if(west<reach) pattern=sash(gable,west,${pane(openings.gable)});
      else if(day>.12) {
        vec2 q=p.xy+reach*ray.xy;
        pattern=q.x<0. ? sash(q,reach,${pane(openings.dining)}) : sash(q,reach,${pane(openings.tree)});
      } else {
        vec2 q=p.xy+reach*ray.xy;
        pattern=sash(vec2(-q.x,q.y),reach,${pane(openings.kitchen)});
      }
      if(pattern>0. && ray.y>.001) pattern*=furniture(p,ray);
    }
    return diffuse*(snowColor*bounce+beam*pattern*max(dot(face,ray),0.));
  }
`
