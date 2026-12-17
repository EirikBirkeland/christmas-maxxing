import * as T from 'three'
import { canvasMap, noise, put, snow, frost, PI, sin, cos, scene } from './world.js'
import { light } from './evening.js'
import { mischief } from './spell.js'

// Four sheets, each turned and reflected independently for every pane.
// Use separate channels for powder, fern spines and small facets so the
// crystals can catch the moving light without tinting the clear centre.
function frostAtlas(ctx, n) {
  let seed = 3817
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const size = n / 2
  const base = canvasMap(384, (image, width) => {
    const pixels = image.createImageData(width, width)
    for (let row = 0; row < width; row++)
      for (let col = 0; col < width; col++) {
        const x = (col / width) * 2,
          y = (row / width) * 2
        const across = Math.abs(x - Math.round(x)),
          down = Math.abs(y - Math.round(y))
        const depth = Math.min(across, down)
        const edge = Math.exp(-depth * 26)
        const corners = Math.exp(-18 * (across * across + down * down))
        const tuft = noise.noise(x * 26, y * 26, 6) + 0.47 * noise.noise(x * 83, y * 83, 4)
        const veil = (0.88 * edge + 0.55 * corners) * (0.61 + 1.07 * tuft + 0.5 * random())
        const i = 4 * (row * width + col)
        pixels.data[i] = veil * 255
        pixels.data[i + 3] = 255
      }
    image.putImageData(pixels, 0, 0)
  })
  ctx.drawImage(base.image, 0, 0, n, n)
  base.dispose()
  ctx.globalCompositeOperation = 'lighter'
  const sprays = [new Path2D(), new Path2D(), new Path2D()]
  function fern(x, y, angle, length, layer, bend) {
    const stem = sprays[layer]
    const count = [2, 7, 16][layer]
    stem.moveTo(x, y)
    for (let i = 0; i < count; i++) {
      angle += bend / count
      x += (cos(angle) * length) / count
      y += (sin(angle) * length) / count
      stem.lineTo(x, y)
      if (!layer || length < 9) continue
      const feather = (1 - i / count) ** 0.72
      for (const sign of [-1, 1]) {
        if (random() < 0.12) continue
        const size = length * (0.16 + 0.22 * random()) * feather
        const direction = angle + sign * (0.67 + 0.29 * random() + 0.16 * feather)
        fern(x, y, direction, size, layer - 1, -sign * (0.09 + 0.44 * random()))
      }
    }
  }
  for (let tile = 0; tile < 4; tile++) {
    // Each sheet has one long spray and smaller tips growing into the cold
    // corners. All new shoots follow a gradual curve along the parent spine.
    const left = (tile % 2) * size,
      top = Math.floor(tile / 2) * size
    for (let corner = 0; corner < 4; corner++) {
      const sx = corner % 2 ? -1 : 1,
        sy = corner < 2 ? 1 : -1
      const x = left + (sx === 1 ? 0 : size),
        y = top + (sy === 1 ? 0 : size)
      const theta = Math.atan2(sy, sx)
      const reach = corner === tile ? 0.471 : 0.091 + random() * 0.242
      for (let i = -1; i <= 1; i++) {
        const angle = theta + 0.35 * i + 0.36 * (random() - 0.5)
        const length = size * reach * (i === 0 ? 1 : 0.48 + 0.31 * random())
        fern(x + sx * random() * 26, y + sy * random() * 22, angle, length, 2, 1.08 * (random() - 0.5))
      }
      if (tile !== corner && random() > 0.5) {
        const root = x + sx * size * (0.08 + 0.46 * random())
        fern(
          root,
          y + sy * 3,
          theta + 0.26 * (random() - 0.5),
          size * (0.16 + 0.21 * random()),
          2,
          sy * sx * 0.51,
        )
      }
      for (let i = 0; i < 9; i++) {
        const along = random() * 0.68 + 0.105
        fern(
          x + sx * along * size,
          y + sy * 2,
          theta + 0.36 * (random() - 0.5),
          size * (0.048 + 0.128 * random()),
          1,
          0.42,
        )
        fern(
          x + sx * 2,
          y + sy * along * size,
          theta + 0.36 * (random() - 0.5),
          size * (0.048 + 0.128 * random()),
          1,
          -0.28,
        )
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = [0.97, 1.62, 2.58][i]
    ctx.strokeStyle = ['#1c6c42', '#3c7547', '#588264'][i]
    ctx.stroke(sprays[i])
    ctx.lineWidth *= 0.4
    ctx.strokeStyle = '#284457'
    ctx.stroke(sprays[i])
  }
  ctx.fillStyle = '#386baf'
  for (let i = 0; i < 12700; i++) {
    const x = random() * n,
      y = random() * n
    const rim = Math.min(Math.abs(x - size * Math.round(x / size)), Math.abs(y - size * Math.round(y / size)))
    if (rim > 67 * random() ** 2) continue
    const r = 0.43 + 1.16 * random() ** 3
    ctx.fillRect(x, y, r, r)
  }
}
const crystals = canvasMap(1024, frostAtlas)
crystals.anisotropy = 8
export const oldGlass = new T.MeshStandardMaterial({
  color: 0xebf4fc,
  metalness: 0.69,
  transparent: true,
  opacity: 0.155,
  roughness: 0.095,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
})
oldGlass.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
    diffuseColor.a+=.48*grazing;
    outgoingLight*=1.42;
    #include <opaque_fragment>
  `,
  )
}

// Old drawn glass has a shallow bow and fine optical waves. These warp
// the reflection while leaving silhouettes through the glass undisturbed.
const glass = new T.PlaneGeometry(1, 1, 21, 21)
const surface = glass.attributes.position
for (let i = 0; i < surface.count; i++) {
  const x = surface.getX(i),
    y = surface.getY(i)
  const pillow = (1 - 4 * x * x) * (1 - 4 * y * y)
  const wave = 0.00052 * noise.noise(x * 5, y * 2, 1) + 0.00019 * sin(48 * x + 1.7 * y)
  surface.setZ(i, pillow * (0.0026 + wave))
}
glass.computeVertexNormals()
const silver = oldGlass.clone()
silver.opacity = 0.103
silver.roughness = 0.118
silver.onBeforeCompile = (shader) => {
  shader.uniforms.crystals = { value: crystals }
  shader.uniforms.daylight = { value: light }
  shader.uniforms.spell = mischief
  shader.vertexShader =
    'varying vec2 crystalUV; varying vec2 paneUV;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec3 center=instanceMatrix[3].xyz;
    float seed=fract(dot(center,vec3(.6142,2.3613,5.1811)));
    vec2 q=seed>.5?uv.yx:uv;
    vec2 variation=fract(seed*vec2(6.42,13.81));
    paneUV=uv;
    vec2 turn=mix(q,1.-q,step(vec2(.5),variation));
    vec2 tile=step(vec2(.5),fract(seed*vec2(2.72,4.2)));
    crystalUV=.5*(tile+.002+.996*turn);
    #include <project_vertex>`,
    )
  shader.fragmentShader =
    `
    varying vec2 crystalUV;
    varying vec2 paneUV;
    uniform sampler2D crystals;
    uniform vec4 daylight;
    uniform float spell;
  ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 ice=texture2D(crystals,crystalUV).rgb;
    vec3 towardEye=normalize(vViewPosition);
    float incidence=min(1.,abs(dot(normal,towardEye)));
    float grazing=pow(1.-incidence,4.);
    vec2 frame=min(paneUV,1.-paneUV);
    float outer=exp(-min(frame.x,frame.y)*97.);
    float frost=clamp(ice.r*.62+ice.g*.49+outer*.22,0.,.92);
    vec3 powder=mix(vec3(.408,.556,.753),vec3(.784,.884,1.06),daylight.x);
    powder=mix(powder,vec3(.356,.467,.539),spell);
    float facets=fract(dot(floor(crystalUV*1024.),vec2(.754877666,.56984029)));
    float glint=pow(max(0.,cos(dot(towardEye,vec3(7.,-3.,4.))+6.28*facets)),18.);
    vec3 tint=powder*(.66+.37*ice.b+ice.b*glint*.98);
    float clear=diffuseColor.a+.39*grazing;
    diffuseColor.a=clear+(1.-clear)*frost;
    outgoingLight=mix(outgoingLight*1.36,tint,frost/diffuseColor.a);
    #include <opaque_fragment>`,
    )
}

export function glazing(point, angle, u, width, base, height, cols) {
  const panes = new T.InstancedMesh(glass, silver, cols * 3)
  const stamp = new T.Object3D()
  stamp.rotation.y = angle
  for (let col = 0; col < cols; col++)
    for (let row = 0; row < 3; row++) {
      const left = col === 0 ? 0.049 : 0.019,
        right = col === cols - 1 ? 0.049 : 0.019
      const lower = row === 0 ? 0.05 : 0.019,
        upper = row === 2 ? 0.05 : 0.019
      const x = u + width * ((col + 0.5) / cols - 0.5) + (left - right) * 0.5
      const y = base + (height * (row + 0.5)) / 3 + (lower - upper) * 0.5
      stamp.position.set(...point(x, y, 0))
      stamp.scale.set(width / cols - left - right, height / 3 - lower - upper, 1)
      stamp.updateMatrix()
      panes.setMatrixAt(col * 3 + row, stamp.matrix)
    }
  panes.castShadow = true
  panes.receiveShadow = true
  scene.add(panes)
}
// Gentle deformation around a seam of snow on a ledge. One shared strip
// across different lengths keeps each little scallop out of the draw list.
const bank = new T.PlaneGeometry(1, 1, 52, 10)
const p = bank.attributes.position
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
    t = p.getY(i)
  const ease = Math.sqrt(Math.max(0.01, 1 - (x * 2) ** 14))
  const r = 1 + 0.18 * noise.noise(x * 18, 1, 3) + 0.11 * noise.noise(x * 39, t * 2, 7)
  p.setXYZ(i, x, cos(t * PI) * r * ease, -sin(t * PI) * ease)
}
bank.computeVertexNormals()
export function snowCap(x, y, z, width, height, radius, angle = 0) {
  put(bank, snow, frost, [x, y, z], [width, height, radius], [0, angle, 0])
}
