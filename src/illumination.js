import { lightHearth } from './firelight.js'
import { light } from './evening.js'
import { shadeLamps } from './lamplight.js'
import { mischief } from './spell.js'
import * as T from 'three'

// Accumulate the small, static Christmas lights into a local irradiance field.
// Each frosted bulb illuminates the nearby needles, paint and cloth. No
// camera-facing discs, and no per-fragment loop over thousands of lights.
const resolution = 12,
  width = 288,
  height = 84,
  depth = 240
let values = new Float32Array(width * height * depth)
export function warm(x, y, z, r, power) {
  const u = (x + 12) * resolution - 0.5,
    v = y * resolution - 0.5,
    w = (z + 10) * resolution - 0.5
  // Block the wide interior halos at the wall. A lantern by a bed
  // should not light a round spot on the outside of the gable.
  const inside = Math.abs(x) < 4.4 && Math.abs(z) < 3.25
  const reach = r * resolution
  const low = (n) => Math.max(0, Math.ceil(n - reach))
  const high = (n, limit) => Math.min(limit - 1, Math.floor(n + reach))
  for (let k = low(w); k <= high(w, depth); k++) {
    for (let j = low(v); j <= high(v, height); j++) {
      const d = (k - w) ** 2 + (j - v) ** 2
      for (let i = low(u); i <= high(u, width); i++) {
        if (
          inside &&
          (Math.abs(i + 0.5 - width / 2) > 4.48 * resolution ||
            Math.abs(k + 0.5 - depth / 2) > 3.3 * resolution)
        )
          continue
        const t = (d + (i - u) ** 2) / (reach * reach)
        if (t < 1) values[i + width * (j + height * k)] += (power * (1 - t) ** 2) / (1 + 13 * t)
      }
    }
  }
}
const field = new T.Data3DTexture(null, width, height, depth)
field.format = T.RedFormat
field.minFilter = field.magFilter = T.LinearFilter
export function bakeLights() {
  // Avoid boxing almost six million values while packing the field.
  const packed = new Uint8Array(values.length)
  for (let index = 0; index < values.length; index++)
    packed[index] = Math.min(255, Math.round(values[index] * 128))
  field.image.data = packed
  field.needsUpdate = true
  values = null
}
const lit = new Set()
export function lightSurfaces(material) {
  if (!material.isMeshStandardMaterial || lit.has(material)) return
  lit.add(material)
  const previous = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-warm'
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shadeLamps(shader)
    shader.uniforms.warmthField = { value: field }
    shader.uniforms.eveningLight = { value: light }
    shader.uniforms.mischief = mischief
    shader.vertexShader =
      'varying vec3 lightUVW;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 lightPos=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        lightPos=instanceMatrix*lightPos;
      #endif
      lightUVW=((modelMatrix*lightPos).xyz+vec3(12.,0.,10.))/vec3(24.,7.,20.);
      #include <project_vertex>`,
      )
    shader.fragmentShader =
      'varying vec3 lightUVW; uniform highp sampler3D warmthField; uniform float mischief; uniform vec4 eveningLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float localLight=texture(warmthField,lightUVW).r*2.;
      localLight*=.12+.88*eveningLight.z;
      localLight*=smoothstep(-.017,.0,lightUVW.y)*(1.-smoothstep(.46,.5,max(abs(lightUVW.x-.5),abs(lightUVW.z-.5))));
      outgoingLight+=localLight*mix(vec3(1.,.48,.155),vec3(.44,.122,.046),mischief)*diffuseColor.rgb;
      #include <opaque_fragment>`,
      )
    lightHearth(shader)
  }
}
