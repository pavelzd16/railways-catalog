// Модель TM-0018 по контуру собственного листа. Масштаб исходника 6 единиц на мм.
import fs from 'node:fs/promises'
import { Shape, Mesh, ExtrudeGeometry, MeshStandardMaterial } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

const folder = 'public/drawings/'
const id = 'rels-r33-tm0018'
const svg = await fs.readFile(folder + 'full/' + id + '.svg', 'utf8')
const path = svg.match(/<path d="([^"]+)" fill="url\(#hatch\)"/)[1]
const shape = new Shape()
const x = v => (v - 550) / 6000
const y = v => (1043 - v) / 6000
for (const part of path.match(/[A-Za-z][^A-Za-z]*/g)) {
  const [a,b,c,d] = part.slice(1).trim().split(/[, ]+/).map(Number)
  switch (part[0]) {
    case 'M': shape.moveTo(x(a), y(b)); break
    case 'L': shape.lineTo(x(a), y(b)); break
    case 'H': shape.lineTo(x(a), shape.currentPoint.y); break
    case 'V': shape.lineTo(shape.currentPoint.x, y(a)); break
    case 'Q': shape.quadraticCurveTo(x(a), y(b), x(c), y(d)); break
    case 'Z': shape.closePath(); break
    default: throw new Error(part)
  }
}
const geometry = new ExtrudeGeometry(shape, { depth: .25, bevelEnabled: false, curveSegments: 16 })
geometry.translate(0,0,-.125)
const mesh = new Mesh(geometry, [
  new MeshStandardMaterial({ color: 0xc3cdd5, metalness: .47, roughness: .47 }),
  new MeshStandardMaterial({ color: 0xa2adb7, metalness: .74, roughness: .36 }),
])
mesh.name = 'Р33 · TM-0018'
// GLTFExporter использует FileReader для буфера GLB и в Node.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const glb = await new GLTFExporter().parseAsync(mesh, { binary: true })
await fs.writeFile(folder + id + '.glb', new Uint8Array(glb))
