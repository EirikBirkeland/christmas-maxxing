import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { put, wood, gold } from './world.js'

// Miniature joinery uses millimetres. Bake the pieces and their paint into
// a single mesh for each finish, keeping separate only the parts that move.
const varnish = wood.clone()
varnish.vertexColors = true
varnish.bumpScale = 0.00018
const leaf = gold.clone()
leaf.vertexColors = true
leaf.roughness = 0.34
const painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52 })
const up = new T.Vector3(0, 1, 0)
const unit = new T.Vector3(1, 1, 1)
function transform(position, rotation) {
  const turn = rotation.isQuaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation))
  return new T.Matrix4().compose(new T.Vector3(...position), turn, unit)
}

export class Carving {
  constructor(parts = [], frame = new T.Matrix4()) {
    this.parts = parts
    this.frame = frame
  }
  at(x, y, z, rotation = []) {
    return new Carving(this.parts, this.frame.clone().multiply(transform([x, y, z], rotation)))
  }
  add(shape, color) {
    shape.applyMatrix4(this.frame)
    const { position, uv, normal } = shape.attributes
    const pigment = new T.Color(color)
    const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let $_ = 0; $_ < position.count; $_++) {
      const x = position.getX($_),
        y = position.getY($_),
        z = position.getZ($_)
      uv.setXY($_, (x + 0.48 * z) / 280, (y + 0.32 * z) / 135)
      const shade = 0.91 + 0.09 * normal.getY($_)
      colors.setXYZ($_, pigment.r * shade, pigment.g * shade, pigment.b * shade)
    }
    shape.setAttribute('color', colors)
    if (!shape.index) shape.setIndex(Array.from({ length: position.count }, ($_, i) => i))
    this.parts.push(shape)
  }
  oval(x, y, z, w, h, d, color, rotation = [], segments = 16) {
    this.at(x, y, z, rotation).add(
      new T.SphereGeometry(1, segments, Math.ceil(segments * 0.65)).scale(w, h, d),
      color,
    )
  }
  block(x, y, z, w, h, d, color, radius = 1.4, rotation = []) {
    const shape = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new T.BoxGeometry(w, h, d)
    this.at(x, y, z, rotation).add(shape, color)
  }
  rail(from, to, width, depth, color, radius = 1.3) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to)
    const axis = b.clone().sub(a)
    const rotation = new T.Quaternion().setFromUnitVectors(up, axis.clone().normalize())
    this.block(...a.lerp(b, 0.5).toArray(), width, axis.length(), depth, color, radius, rotation)
  }
  stroke(points, radius, color, segments = 12, sides = 6) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    this.add(new T.TubeGeometry(path, segments, radius, sides), color)
  }
  geometry() {
    return mergeGeometries(this.parts)
  }
  mount(position, angle, gilded = false) {
    put(this.geometry(), gilded ? leaf : varnish, 0xffffff, position, [0.001, 0.001, 0.001], [0, angle, 0])
  }
  movable(parent, x, y, z, material = painted) {
    const part = new T.Mesh(this.geometry(), material)
    part.position.set(x, y, z)
    parent.add(part)
    return part
  }
}
