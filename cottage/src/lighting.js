import * as T from 'three'
import { floor, wood, loft, loftSteps } from './world.js'

// Bake soft occlusion into one world-space texture. Furniture is represented
// by boxes, including the air gap under the seats and the dining table.
const surfaces = [
  [0, 1.5, 3.33, 9, 3, 0.16],
  [0, 1.5, -3.33, 9, 3, 0.16],
  [-4.5, 1.5, 0, 0.16, 3, 6.66],
  [4.5, 1.5, 0, 0.16, 3, 6.66],
  [2.48, 0.72, -1.74, 2.25, 0.52, 0.78],
  [2.48, 1.14, -2.05, 2.24, 0.8, 0.22],
  [2.48, 0.83, -0.63, 1.44, 0.09, 0.66],
  [-2.5, 1.115, 1.71, 2.02, 0.09, 0.99],
  [-1.74, 0.82, -2.89, 5.16, 0.87, 0.8],
  [4.05, 0.88, 1.5, 1, 1.27, 1.92],
  [1.36, 1.15, 2.136, 1.23, 1.4, 1.2],
]
for (const x of [-3.05, -1.98]) for (const z of [0.95, 2.47]) surfaces.push([x, 0.81, z, 0.5, 0.08, 0.47])
const run = (loftSteps.end - loftSteps.start) / 6
for (let section = 0; section < 6; section++) {
  const x = loftSteps.start + (section + 0.5) * run
  const y = floor + 0.13 + (section * (loft - floor)) / 6
  surfaces.push([x, y, loftSteps.z, run + 0.01, 0.3, loftSteps.width - 0.04])
}

function bake() {
  const width = 192,
    height = 144,
    samples = 48
  const pixels = new Uint8Array(width * height)
  const bounds = surfaces.map(([x, y, z, w, h, d]) => [
    x - w / 2,
    x + w / 2,
    y - h / 2,
    y + h / 2,
    z - d / 2,
    z + d / 2,
  ])
  const occlusion = new Float32Array(width * height)
  const distance = new Float32Array(width * height)
  // Cosine-weighted hemisphere of rays. Project each box onto the floor
  // along this ray to restrict intersection work to its possible shadow.
  for (let i = 0; i < samples; i++) {
    const radius = Math.sqrt((i + 0.5) / samples)
    const dx = Math.cos((i + 0.5) * 2.4) * radius,
      dz = Math.sin((i + 0.5) * 2.4) * radius,
      dy = Math.sqrt(1 - radius * radius)
    distance.fill(1.45)
    for (const [x0, x1, y0, y1, z0, z1] of bounds) {
      const near = Math.max(0, (y0 - floor) / dy),
        far = Math.min(1.45, (y1 - floor) / dy)
      if (near > far) continue
      const left = Math.max(0, Math.floor(((x0 - Math.max(dx * near, dx * far) + 4.5) * width) / 9))
      const right = Math.min(width, Math.ceil(((x1 - Math.min(dx * near, dx * far) + 4.5) * width) / 9))
      for (let row = 0; row < height; row++) {
        const z = ((row + 0.5) * 6.75) / height - 3.375
        const a = (z0 - z) / dz,
          b = (z1 - z) / dz
        const first = Math.max(near, Math.min(a, b)),
          last = Math.min(far, Math.max(a, b))
        if (first >= last) continue
        for (let col = left; col < right; col++) {
          const x = ((col + 0.5) * 9) / width - 4.5
          const c = (x0 - x) / dx,
            d = (x1 - x) / dx
          const start = Math.max(first, Math.min(c, d)),
            end = Math.min(last, Math.max(c, d))
          const index = row * width + col
          if (start < end) distance[index] = Math.min(distance[index], start)
        }
      }
    }
    for (let j = 0; j < distance.length; j++) occlusion[j] += 1 - distance[j] / 1.45
  }
  for (let j = 0; j < pixels.length; j++)
    pixels[j] = 255 * Math.max(0.16, 1 - (occlusion[j] * 1.35) / samples)
  const map = new T.DataTexture(pixels, width, height, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const map = bake()
export const floorWood = wood.clone()
export function shadeFloor(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roomShade = { value: map }
    shader.vertexShader =
      'varying vec3 floorPosition;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      floorPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      )
    shader.fragmentShader =
      'uniform sampler2D roomShade; varying vec3 floorPosition;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(floorPosition.y<.41)outgoingLight*=texture2D(roomShade,floorPosition.xz/vec2(9.,6.75)+.5).r;
      #include <opaque_fragment>`,
      )
  }
}
shadeFloor(floorWood)
