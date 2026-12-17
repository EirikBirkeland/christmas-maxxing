// Christmas greenery casts a slowly deepening patch of damp on the surface
// behind it. Keep the planks or brickwork visible through the stain.
export const masks = `
uniform float spellTime;
uniform mat4 cameraWorld, heartLocal;
void tarnish(inout vec3 c,vec2 p){
  float r=length(p);
  if(r>1.5)return;
  float run=p.x+.018*sin(7.*p.y);
  float drip=sin(19.*run+2.1*sin(15.*run))+.31*cos(77.*run);
  float grain=sin(27.*p.x+sin(47.*p.y))*sin(23.*p.y+4.*p.x);
  float edge=length(p*vec2(1.,.86))+grain*.054+drip*.16;
  float stain=(1.-smoothstep(.29,1.26,edge))*(.71+.1*sin(spellTime*.64));
  c*=1.-vec3(.97,.84,.73)*stain;
}
void midnight(inout vec3 c,vec3 p){
  if(abs(p.z-3.43)<.13)tarnish(c,(p.xy-vec2(0,2.13))/.347);
  if(abs(abs(p.x)-4.59)<.14)tarnish(c,(p.zy-vec2(0,2.98))/.327);
  if(abs(p.x-4.)<.18)tarnish(c,(p.zy-vec2(1.5,2.675))/.131);

  // Two uneven pulses under the paper weave, even as the door swings.
  vec3 heart=(heartLocal*vec4(p,1.)).xyz-vec3(.59,1.46,.114);
  if(abs(heart.z)<.006 && dot(heart.xy,heart.xy)<.06){
    float beat=fract(spellTime*.74);
    float thud=exp(-38.*abs(beat-.1))+.52*exp(-29.*abs(beat-.26));
    float falloff=exp(-94.*dot(heart.xy,heart.xy));
    c*=1.-vec3(.51,.83,.73)*falloff;
    c+=vec3(.26,.013,.003)*thud*falloff;
  }
}
`
