import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap, PI, sin, cos, noise } from './world.js'

let state = 14237
export const jitter = () => (state = (state * 16807) % 2147483647) / 2147483647
export const patina = canvasMap(512, (ctx, n) => {
  const pixels = ctx.createImageData(n, n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const gouge = noise.noise(x * 0.084, y * 0.006, 3)
      const wear = noise.noise(x * 0.023, y * 0.021, 10)
      const strength = 212 + wear * 62 + gouge * 42 + 28 * (jitter() - 0.5)
      const i = 4 * (x + n * y)
      pixels.data[i] = strength + 6
      pixels.data[i + 1] = strength
      pixels.data[i + 2] = strength - 6
      pixels.data[i + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 760; i++) {
    ctx.fillStyle = i % 2 ? '#67443144' : '#f5e6c13a'
    ctx.fillRect(jitter() * n, jitter() * n, 0.52 + jitter(), jitter() * 24)
  }
  function branch(x, y, length, angle, count) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    const forks = []
    for (let i = 0; i < 7; i++) {
      angle += (jitter() - 0.5) * 1.3
      x += cos(angle) * length
      y += sin(angle) * length
      ctx.lineTo(x, y)
      if (count && jitter() > 0.67) forks.push([x, y, length * 0.54, angle + 1.07, count - 1])
    }
    ctx.strokeStyle = '#3e221ee5'
    ctx.lineWidth = 0.53 + count * 0.31
    ctx.stroke()
    for (const fork of forks) branch(...fork)
  }
  for (let i = 0; i < 60; i++) branch(jitter() * n, jitter() * n, jitter() * 10, PI * 0.57, 2)
})
patina.colorSpace = T.SRGBColorSpace
patina.wrapS = patina.wrapT = T.RepeatWrapping
patina.anisotropy = 4

// The pursuer is often in deep moon shadow. Add a narrow cold rim and a
// dim raking light so the patterned wool and carved relief stay readable.
export function rim(surface, carved) {
  surface.customProgramCacheKey = () => (carved ? 'carved-mask' : 'sentinel')
  surface.onBeforeCompile = (shader) => {
    if (carved) {
      // The head is batched in local space. Run continuous grain over the
      // separate carvings and leave soot deep in the cuts around the eyes.
      shader.vertexShader =
        'varying vec3 maskPoint;\n' +
        shader.vertexShader.replace(
          '#include <uv_vertex>',
          `
        #include <uv_vertex>
        maskPoint=position;
        vMapUv=vec2(position.x+.26*position.z,position.y)*2.45+.5;
        vBumpMapUv=vMapUv;`,
        )
      shader.fragmentShader =
        'varying vec3 maskPoint;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        float grain=texture2D(map,vMapUv*2.12).r;
        vec2 q=vec2(abs(maskPoint.x)-.066,maskPoint.y-.01);
        float recess=length(q*vec2(17.,20.))+.22*(grain-.54);
        float ash=1.-smoothstep(.52,1.33,recess);
        float runoff=exp(-abs(q.x-.007)*79.)*(1.-smoothstep(.02,.135,abs(q.y)));
        float shade=(1.-.93*ash)*(1.-.76*runoff)*(.55+.69*grain);
        diffuseColor.rgb*=shade;
        totalEmissiveRadiance*=shade;`,
        )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye=normalize(vViewPosition);
      float edge=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
      float carving=max(0.,dot(normal,normalize(vec3(-.66,.76,.21))));
      outgoingLight+=edge*vec3(.034,.048,.081)+diffuseColor.rgb*.32*carving;
      outgoingLight+=vec3(.69,.73,.92)*.17*metalnessFactor*pow(carving,4.);
      outgoingLight+=.106*diffuseColor.rgb*edge;
      #include <opaque_fragment>
    `,
    )
  }
}

// Collapse fixed pieces locally, keeping articulated joints independent.
export function batch(group) {
  const groups = new Map()
  for (const child of [...group.children]) {
    if (child.isGroup) {
      batch(child)
      continue
    }
    if (!child.isMesh || child.isInstancedMesh || child.material.isShaderMaterial) continue
    if (!groups.has(child.material)) groups.set(child.material, [])
    groups.get(child.material).push(child)
  }
  for (const [material, parts] of groups) {
    if (parts.length === 1) continue
    const merged = mergeGeometries(
      parts.map((mesh) => {
        mesh.updateMatrix()
        group.remove(mesh)
        const source = mesh.geometry
        return (source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(mesh.matrix)
      }),
    )
    group.add(new T.Mesh(merged, material))
  }
}
