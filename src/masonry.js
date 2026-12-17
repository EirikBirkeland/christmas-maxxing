import * as T from 'three'
import { canvasMap, noise, cellar } from './world.js'

// Timber-form impressions, aggregate and little air pockets left behind when
// a concrete wall is stripped. Use metric coordinates across adjoining blocks.
function aggregate() {
  const texture = canvasMap(512, (ctx, n) => {
    const pixels = ctx.createImageData(n, n)
    let salt = 29084
    const fraction = () => (salt = (salt * 16807) % 2147483647) / 2147483647
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = x / n,
          v = y / n
        const sand = 22 * (fraction() - 0.5)
        const cloud =
          noise.noise(u * 5, v * 5, 3) * 19 +
          noise.noise(u * 19, v * 19, 1) * 12 +
          noise.noise(u * 49, v * 49, 7) * 15
        const value = 231 + sand + cloud
        const index = 4 * (x + n * y)
        pixels.data[index] = value + cloud * 0.15
        pixels.data[index + 1] = value
        pixels.data[index + 2] = value - cloud * 0.29
        pixels.data[index + 3] = 255
      }
    ctx.putImageData(pixels, 0, 0)
    for (let i = 0; i < 5100; i++) {
      const x = fraction() * n,
        y = fraction() * n
      const r = 0.37 + fraction() ** 6 * 1.31
      ctx.fillStyle = 'rgba(25,22,13,' + (0.12 + fraction() * 0.23) + ')'
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * (0.5 + fraction()), fraction() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}
const grains = aggregate()
export const masonry = new T.MeshStandardMaterial({
  map: grains,
  bumpMap: grains,
  bumpScale: 0.00093,
  roughness: 0.89,
})
masonry.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 masonryPosition; varying vec2 jointUV;\n' +
    shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      masonryPosition=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      jointUV=vec2(abs(normal.x)>.5 ? masonryPosition.z : masonryPosition.x,
                   abs(normal.y)>.5 ? masonryPosition.z : masonryPosition.y);
      vMapUv=jointUV*.78;
      vBumpMapUv=jointUV*.78;`,
    )
  shader.fragmentShader =
    'varying vec3 masonryPosition; varying vec2 jointUV;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec3 p=masonryPosition;
      float height=p.y-(${cellar.toFixed(3)});
      vec2 coord=jointUV;
      float damp=1.-smoothstep(0.,.38,height);
      float cloud=texture2D(map,coord*.22).r;
      diffuseColor.rgb*=mix(.87,1.07,cloud);
      if(height>.001 && p.y<.32){
        // Horizontal formwork seams and staggered vertical joins.
        vec2 grid=vec2((coord.x+floor(height/.24)*.32)/.64,height/.24);
        vec2 spacing=abs(fract(grid+.5)-.5)*vec2(.64,.24);
        float line=min(spacing.x,spacing.y);
        float groove=1.-smoothstep(.0015,.005+fwidth(line),line);
        diffuseColor.rgb*=1.-.135*groove;
        diffuseColor.rgb*=1.-damp*(.20+.28*(1.-cloud));
      }
      if(height<.001 && abs(p.x)<4.6 && abs(p.z)<3.41){
        float distance=min(4.41-abs(p.x),3.25-abs(p.z));
        distance=min(distance,max(abs(p.x-.62)-.055,abs(p.z-1.35)-1.93));
        distance=min(distance,max(abs(p.x+.42)-1.04,abs(p.z+.58)-.065));
        distance=min(distance,max(abs(p.x+3.52)-.91,abs(p.z+.58)-.065));
        distance=min(distance,max(abs(p.x-4.02)-.39,abs(p.z)-3.23));
        distance=min(distance,max(abs(p.x-2.12)-1.54,abs(p.z-2.86)-.375));
        distance=min(distance,max(abs(p.x-1.26)-.38,abs(p.z-1.86)-.37));
        distance=min(distance,length(p.xz-vec2(2.51,-2.7))-.42);
        distance=min(distance,length(p.xz-vec2(2.36,.76))-.08);
        float shade=1.-smoothstep(.0,.46,distance);
        diffuseColor.rgb*=1.-shade*.27-(1.-smoothstep(.0,.105,distance))*.35;
      }
    `,
    )
}
