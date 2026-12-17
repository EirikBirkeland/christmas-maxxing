// Work in metres on each face. The long axis follows the grain even when
// the plank is used vertically. Adjacent boards start on different cuts.
export function mill(material) {
  const previous = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-sawn'
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    const vary = 'varying vec2 boardExtent,cut; varying float stain;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 anchor=instanceMatrix[3].xyz;
      float knot=fract(dot(anchor,vec3(5.68,14.26,3.61)));
      vec2 faceSize=abs(normal.z)>.5?size.xy:abs(normal.x)>.5?size.zy:size.xz;
      vec2 local=(uv-.5)*faceSize;
      cut=faceSize.x<faceSize.y?local.yx:local;
      boardExtent=max(faceSize.x,faceSize.y)==faceSize.y?faceSize.yx:faceSize;
      vec2 offset=vec2(knot,fract(knot*37.15));
      stain=.93+.105*knot;
      vMapUv=cut*vec2(.328,1.47)*(.91+.18*offset.y)+offset;
      vBumpMapUv=vMapUv;
    `,
      )
    shader.fragmentShader =
      vary +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec2 edge=boardExtent*.5-abs(cut);
        float nearestEdge=min(edge.x,edge.y);
        float bevel=1.-smoothstep(.0,.0032,nearestEdge);
        float fibres=texture2D(map,vMapUv*vec2(1.86,4.1)+.48).g;
        diffuseColor.rgb*=stain*(.76+.28*fibres)*(1.-.14*bevel);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.42*(.84-fibres),.33,.89);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        // Round the edges in the shading normal without beveling every box.
        vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition);
        vec2 uvX=dFdx(cut),uvY=dFdy(cut);
        vec2 shift=sign(cut)*(1.-smoothstep(vec2(0.),vec2(.0027),edge));
        float coverage=1.-smoothstep(.002,.012,max(length(uvX),length(uvY)));
        vec3 roll=a*dot(shift,uvX)/max(dot(a,a),.00000001)+b*dot(shift,uvY)/max(dot(b,b),.00000001);
        normal=normalize(normal+.48*coverage*roll);
      `,
        )
  }
}
