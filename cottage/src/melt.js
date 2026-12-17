import * as T from 'three'

// The vindfang is only a few metres across. Stamp the wet tread into a local
// roughness map, so water can cross grout lines and soak into the rug.
const density = 384
const canvas = document.createElement('canvas')
canvas.width = density * 3
canvas.height = density * 2.5
const ctx = canvas.getContext('2d', { alpha: false })
const water = new T.CanvasTexture(canvas)
water.flipY = false
water.anisotropy = 4
const prints = []
let next = 0
let seed = 3317
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// R is the water film, G scattered grains of ice and B the soft, drying edge.
// The toe points towards negative Z on the canvas.
function sole() {
  const stamp = document.createElement('canvas')
  stamp.width = 122
  stamp.height = 172
  const paint = stamp.getContext('2d')
  const pixels = paint.createImageData(stamp.width, stamp.height)
  for (let k = 0; k < pixels.data.length; k += 4) {
    const i = k / 4
    const x = ((i % stamp.width) - 60) / density
    const z = (Math.floor(i / stamp.width) - 86) / density
    const front = z < 0.03
    const a = x + 0.009 * Math.cos(z * 28)
    const w = front ? 0.061 : 0.049
    const end = front ? T.MathUtils.clamp(z, -0.09, -0.032) : T.MathUtils.clamp(z, 0.085, 0.1)
    const rim =
      Math.hypot(a, z - end) - w + 0.002 * Math.sin(149 * z + 2 * Math.cos(84 * x)) + 0.004 * random()
    const groove = Math.abs(((z + 0.45 - Math.abs(a) * 0.5) % 0.027) - 0.0135)
    const lugs = groove > 0.0037 && Math.abs(a) > 0.004 && Math.abs(Math.abs(a) - 0.033) > 0.003
    const pressure = 0.74 + 0.22 * Math.sin(x * 68 - z * 45) + 0.21 * Math.sin(z * 94) + 0.3 * random()
    const wet = Math.max(0, 1 - rim * 75)
    const speck = random() < Math.max(0, 0.025 - Math.abs(rim) * 0.39)
    if (!wet && !speck) continue
    const tread = lugs || Math.abs(rim + 0.004) < 0.0027 ? 1 : 0.16
    pixels.data[k] = speck ? 165 : Math.min(wet, 1) * pressure * (rim < 0 ? 210 * tread : 55)
    pixels.data[k + 1] = speck ? 185 * random() : 0
    pixels.data[k + 2] = Math.min(wet, 1) * pressure * 99
    pixels.data[k + 3] = 255
  }
  paint.putImageData(pixels, 0, 0)
  for (let drop = 0; drop < 54; drop++) {
    const x = 60 + (random() - 0.5) * 100,
      y = 86 + (random() - 0.5) * 148
    paint.fillStyle = random() < 0.22 ? '#e6d48a' : '#a50059'
    paint.beginPath()
    paint.arc(x, y, 0.38 + 1.36 * random() ** 3, 0, 2 * Math.PI)
    paint.fill()
  }
  return stamp
}
const tread = [sole(), sole()]

export function dampPrint(x, z, angle, side, amount, time) {
  prints.push({ x, z, angle, side, amount, time })
  if (prints.length > 24) prints.shift()
  next = 0
}

// Someone has already stopped at the bench to take off their snow boots.
dampPrint(4.02, -4.43, -1.61, 1, 0.97, -16)
dampPrint(3.54, -4.62, -1.46, -1, 0.91, -14)
dampPrint(3.06, -4.5, -1.38, 1, 0.86, -11)
dampPrint(2.76, -4.85, -0.94, -1, 0.75, -8)
dampPrint(2.72, -5.14, -1.28, 1, 0.61, -5)
export function dryPrints(time) {
  if (time < next || !prints.length) return
  next = time + 1
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'lighter'
  for (const mark of prints) {
    const age = time - mark.time
    const wet = mark.amount * (1 - T.MathUtils.smoothstep(age, 9, 104))
    ctx.save()
    ctx.translate((mark.x - 1.65) * density, (mark.z + 5.74) * density)
    ctx.rotate(mark.angle)
    ctx.scale(mark.side, 1)
    ctx.globalAlpha = wet
    ctx.drawImage(tread[mark.side === 1 ? 1 : 0], -61, -86)
    ctx.restore()
  }
  while (prints.length && time - prints[0].time >= 104) prints.shift()
  ctx.globalCompositeOperation = 'source-over'
  water.needsUpdate = true
}
dryPrints(0)

export function wetSurface(material, fabric) {
  material.customProgramCacheKey = () => (fabric ? 'wet-mat' : 'wet-stone')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.melt = { value: water }
    shader.vertexShader =
      'varying vec3 atDoor;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      atDoor=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `,
      )
    shader.fragmentShader =
      'varying vec3 atDoor;uniform sampler2D melt;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      vec2 uvDoor=(atDoor.xz-vec2(1.65,-5.74))/vec2(3.,2.5);
      vec3 marks=texture2D(melt,uvDoor).rgb;
      float damp=clamp(marks.r+.25*marks.b,0.,1.);
      diffuseColor.rgb*=1.-.71*damp;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.74,.86),marks.g*.76);
      float shadeBench=length(max(abs(atDoor.xz-vec2(2.12,-5.19))-vec2(.22,.29),0.));
      float shadeTrim=min(1.35-abs(atDoor.x-3.15),1.162-abs(atDoor.z+4.49));
      diffuseColor.rgb*=(.52+.48*smoothstep(0.,.24,shadeTrim))*(.39+.61*smoothstep(0.,.35,shadeBench));
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,${fabric ? '.50' : '.135'},smoothstep(.08,.79,damp));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 reflected=reflect(normalize(atDoor-cameraPosition),normal*mat3(viewMatrix));
      vec3 sky=normalize(vec3(3.15,1.92,-5.65)-atDoor);
      float through=dot(reflected,sky);
      float window=smoothstep(.918,.983,through);
      outgoingLight+=damp*(vec3(.31,.49,.73)*window+vec3(.035,.078,.125)*marks.g)*${fabric ? '.038' : '.34'};
      #include <opaque_fragment>
      `,
        )
  }
}
