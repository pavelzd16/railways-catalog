import {
  Box3, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path,
  Raycaster, Shape, TorusGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Размеры сцены в миллиметрах, X поперёк пути, Y вверх, Z вдоль рельса.
export const steel = 0x7b91a3, bright = 0xb5c4d2, dark = 0x49657a, rubber = 0x172b32
type Point = [number, number]
type Geometry = Mesh['geometry']

export function piece(parent: Group, id: string, delta: number[], range = [0, 1]) {
  const part = new Group()
  part.userData = { part: id, explode: delta, range }
  parent.add(part)
  return part
}

function mesh(parent: Group, geometry: Geometry, color: number, x: number, y: number, z: number) {
  const surface = new MeshStandardMaterial({ color, metalness: color === rubber ? 0 : .58, roughness: color === rubber ? .76 : .39 })
  const object = new Mesh(geometry, surface)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

export function block(g: Group, color: number, x: number, y: number, z: number,
  width: number, height: number, depth: number, radius = .6) {
  return mesh(g, new RoundedBoxGeometry(width, height, depth, 2, radius), color, x, y, z)
}

export function polygon(points: Point[]) {
  const s = new Shape()
  for (const [i, [x, y]] of points.entries()) {
    if (!i) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

export function rect(x0: number, x1: number, length: number, r = 1.5) {
  const h = length / 2
  const p = new Shape()
  p.moveTo(x0 + r, -h)
  p.lineTo(x1 - r, -h)
  p.quadraticCurveTo(x1, -h, x1, -h + r)
  p.lineTo(x1, h - r)
  p.quadraticCurveTo(x1, h, x1 - r, h)
  p.lineTo(x0 + r, h)
  p.quadraticCurveTo(x0, h, x0, h - r)
  p.lineTo(x0, -h + r)
  p.quadraticCurveTo(x0, -h, x0 + r, -h)
  return p
}

// Продолговатый паз или круглое отверстие в плане.
export function hole(p: Shape, x: number, z: number, r: number, travel = 0) {
  const path = new Path()
  if (travel) {
    path.absarc(x + travel/2, -z, r, Math.PI/2, -Math.PI/2, true)
    path.absarc(x - travel/2, -z, r, -Math.PI/2, -3*Math.PI/2, true)
    path.closePath()
  } else path.absarc(x, -z, r, 0, Math.PI*2, true)
  p.holes.push(path)
}

function extrusion(s: Shape, d: number) {
  const lip = Math.min(.38, d / 6)
  return new ExtrudeGeometry(s, { depth: d - lip * 2, bevelEnabled: true, bevelSize: .18,
    bevelThickness: lip, bevelSegments: 2, curveSegments: 22 }).translate(0, 0, lip)
}
export function planar(g: Group, color: number, shape: Shape, y: number, thickness: number, x = 0, z = 0) {
  mesh(g, extrusion(shape, thickness), color, x, y, z).rotation.x = -Math.PI/2
}

export function section(g: Group, color: number, points: Point[], length: number, z = 0) {
  mesh(g, extrusion(polygon(points), length), color, 0, 0, z - length/2)
}

export function ring(g: Group, color: number, x: number, y: number, z: number,
  outer: number, inner: number, height: number, hex = false, rotation = 0) {
  const p = new Shape()
  if (hex) {
    for (let i = 0; i < 6; i++) {
      const a = rotation + i * Math.PI / 3, u = outer*Math.cos(a), v = outer*Math.sin(a)
      if (!i) p.moveTo(u, v)
      else p.lineTo(u, v)
    }
    p.closePath()
  } else p.absarc(0, 0, outer, 0, 2*Math.PI)
  hole(p, 0, 0, inner)
  planar(g, color, p, y, height, x, z)
}

export function bolt(parent: Group, x: number, z: number, diameter: number, head: number, top: number, captive: boolean) {
  const bolt = piece(parent, 'bolt', captive ? [52, 29, 0] : [0, -top - 28, 0],
    captive ? [.76, 1] : [.24, .58])
  bolt.userData.single = true
  if (captive) bolt.userData.slideFirst = .64
  const r = diameter / 2
  if (captive) block(bolt, steel, x, head - 4, z, 27, 8, 24, 2)
  else mesh(bolt, new CylinderGeometry(r*1.72, r*1.72, r*1.28, 6), steel, x, head - r*.64, z)
  mesh(bolt, new CylinderGeometry(r-.5, r-.5, top - head, 48), bright, x, (head+top)/2, z)
  for (let y = top - 1; y > Math.max(head + 1, top - 3.9*r); y -= 2.8) {
    mesh(bolt, new TorusGeometry(r-.48, .55, 6, 32), steel, x, y, z).rotation.x = Math.PI/2
  }
  return bolt
}

export function mountingPlane(rail: Group) {
  rail.scale.setScalar(1000)
  const bounds = new Box3().setFromObject(rail)
  const edge = bounds.max.x
  // Высота верхней грани подошвы берётся с той же сетки, которая видна на экране.
  const heightAt = (x: number) => {
    const ray = new Raycaster(new Vector3(x, 32, 0), new Vector3(0, -1, 0))
    const y = ray.intersectObject(rail, true)[0]?.point.y
    if (!y || y < 0) throw Error('Не найдена опорная поверхность рельса')
    return y
  }
  return { edge, heightAt }
}
