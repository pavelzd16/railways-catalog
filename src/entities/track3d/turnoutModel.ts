import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, ShapeUtils, Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Project } from './turnoutProjects.ts'
import { clamp, pitchFor, type Plan, type Rail } from './turnoutPlan.ts'

type Section = [number, number][]
type Window = { start: number; end: number }

// Сечение поперёк пути (Z,Y). Вдоль каждой нити меняются смещение и ширина.
function section(plan: Plan): Section {
  const { foot, head, web, height: h } = plan
  const side: Section = [
    [foot / 2, 0], [foot / 2, h * .07], [foot * .46, h * .09],
    [web * .95, h * .17], [web * .57, h * .21], [web / 2, h * .27],
    [web / 2, h * .66], [web * .67, h * .72], [head * .46, h * .77],
    [head / 2, h * .8], [head / 2, h * .93], [head * .46, h * .968],
    [head * .36, h * .991], [head * .18, h * .997],
  ]
  return [...side, [0, h], ...side.slice().reverse().map(([z, y]): [number, number] => [-z, y])]
}

function sweep(rail: Rail, window: Window, shape: Section, material: MeshStandardMaterial, step: number) {
  const start = Math.max(window.start, rail.start)
  const end = Math.min(window.end, rail.end)
  if (end - start < .0001) return
  const segments = Math.max(2, Math.ceil((end - start) / step))
  const positions = [], indices = [], colors = [], target = []
  const n = shape.length
  const polished = new Color(rail.shift ? 0xffac55 : 0xe4edf1)
  const steel = new Color(rail.shift ? 0xb86126 : 0x647381)
  for (let i = 0; i <= segments; i++) {
    const x = start + i * (end - start) / segments
    const width = rail.width?.(x) ?? 1
    const axis = rail.z(x)
    for (let j = 0; j < n; j++) {
      const [z, y] = shape[j]
      // У пера срезана подошва. Тонкий конец скользит над подошвой рамного рельса.
      const rise = rail.part === 'blade' ? .19 * clamp((1 - width) * 4) : 0
      const level = rise ? y + rise * (shape[14][1] - y) : y
      positions.push(x, level, axis + z * width)
      if (rail.shift) target.push(x, level, axis + z * width + rail.shift(x))
      const color = j >= 11 && j <= 17 ? polished : steel
      colors.push(color.r, color.g, color.b)
      if (i < segments) {
        const a = i * n + j, b = i * n + (j + 1) % n
        indices.push(a, a + n, b, b, a + n, b + n)
      }
    }
  }
  for (const [a, b, c] of ShapeUtils.triangulateShape(shape.map(([z, y]) => new Vector2(z, y)), [])) {
    const last = segments * n
    indices.push(a, b, c, last + c, last + b, last + a)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  if (target.length) geometry.morphAttributes.position = [new Float32BufferAttribute(target, 3)]
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, material)
  mesh.name = rail.part ?? 'rail'
  return mesh
}

function hardware(group: Group, p: Project, plan: Plan, window: Window) {
  const concrete = p.foundation === 'concrete'
  const narrow = p.gauge < 1
  const thickness = narrow ? .13 : concrete ? .204 : .18
  const pitch = pitchFor(p)
  const width = narrow ? .198 : .26
  const pad = .032
  const supports: Matrix4[] = [], plates: Matrix4[] = [], clamps: Matrix4[] = [], bolts: Matrix4[] = []
  const transform = (x: number, y: number, z: number, a: number, b: number, c: number) =>
    new Matrix4().makeScale(a, b, c).setPosition(x, y, z)
  const count = Math.round(p.length / pitch)
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * p.length / count
    if (x < window.start + width / 2 || x > window.end - width / 2) continue
    const seats = plan.rails.filter(r => r.start <= x && r.end >= x)
      .flatMap(r => r.shift ? [r.z(x), r.z(x) + r.shift(x)] : [r.z(x)]).sort((a, b) => a - b)
    if (!seats.length) continue
    const overhang = narrow ? .305 : .57
    for (let j = 0; j < seats.length; j++) {
      const first = seats[j]
      while (j + 1 < seats.length && seats[j + 1] - seats[j] < 2 * overhang + p.gauge / 2) j++
      const last = seats[j]
      supports.push(transform(x, -pad - thickness / 2, (first + last) / 2, width, thickness, last - first + overhang * 2))
    }
    // Одна общая подкладка под близкими нитями и под остряком.
    for (let j = 0; j < seats.length; j++) {
      const low = seats[j]
      while (j + 1 < seats.length && seats[j + 1] - seats[j] < plan.foot + .24) j++
      const high = seats[j]
      plates.push(transform(x, -pad / 2, (low + high) / 2, width * .8, pad, high - low + plan.foot + .215))
      for (const side of [-1, 1]) {
        const edge = (side === -1 ? low : high) + side * plan.foot / 2
        clamps.push(transform(x, .015, edge + side * .038, .074, .03, .076))
        bolts.push(transform(x, .041, edge + side * .044, .044, .022, .044))
      }
    }
  }
  function batch(name: string, array: Matrix4[], geometry: BufferGeometry, color: number, metalness: number) {
    const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ color, metalness, roughness: metalness ? .48 : .88 }), array.length)
    mesh.name = name
    array.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    group.add(mesh)
  }
  batch('bearers', supports, new RoundedBoxGeometry(1, 1, 1, 1, .035), concrete ? 0xb5b2a7 : 0x86593e, 0)
  batch('plates', plates, new BoxGeometry(), 0x454e57, .56)
  batch('clips', clamps, new BoxGeometry(), 0x76604a, .54)
  batch('bolts', bolts, new CylinderGeometry(.5, .5, 1, 6), 0x88939c, .7)
}

function movingParts(group: Group, plan: Plan, window: Window) {
  const paint = new MeshStandardMaterial({ color: 0xc9742f, metalness: .48, roughness: .38 })
  const pin = new MeshStandardMaterial({ color: 0xa2adb8, metalness: .66, roughness: .32 })
  for (const { x, low, high, travel } of plan.rods) {
    if (x < window.start || x > window.end) continue
    const linkage = new Group()
    const bar = new Mesh(new BoxGeometry(.06, .038, high - low + .085), paint)
    bar.position.set(x, .013, (low + high) / 2)
    linkage.add(bar)
    for (const z of [low, high]) {
      const joint = new Mesh(new CylinderGeometry(.043, .043, .064, 12), pin)
      joint.position.set(x, .04, z)
      linkage.add(joint)
    }
    linkage.userData.travel = travel
    group.add(linkage)
  }
  if (window.start !== 0) return
  const y = plan.height + .025
  const w = plan.head * .85
  for (const path of plan.paths) {
    const color = new MeshStandardMaterial({ color: 0xf98a21, emissive: 0xf46009, emissiveIntensity: .65,
      transparent: true, depthWrite: false })
    const ribbon = sweep(path, window, [[-w, y], [w, y], [w, y + .009], [-w, y + .009]], color, .24)
    if (!ribbon) continue
    ribbon.userData.state = path.state
    ribbon.name = 'route'
    group.add(ribbon)
  }
}

export function changeRoute(group: Group, fraction: number) {
  const t = clamp(fraction)
  group.traverse(part => {
    if (part.userData.travel) part.position.z = part.userData.travel * t
    if (part instanceof Mesh && part.morphTargetInfluences) part.morphTargetInfluences[0] = t
    if (part instanceof Mesh && part.userData.state !== undefined) {
      part.material.opacity = .94 * (1 - Math.abs(part.userData.state - t))
      part.visible = part.material.opacity > .001
    }
  })
}

export function buildModel(p: Project, source: Plan, window: Window, focus?: number, includeHardware = true) {
  const close = focus !== undefined && (p.layout === 'scissors' || p.layout === 'crossover')
  const plan = close ? { ...source, rails: source.rails.filter(r => r.z(focus) < 0),
    rods: source.rods.filter(r => r.high < 0) } : source
  const group = new Group()
  const material = new MeshStandardMaterial({ vertexColors: true, metalness: .68, roughness: .33, flatShading: true })
  const profile = section(plan)
  for (const rail of plan.rails) {
    const mesh = sweep(rail, window, profile, material, rail.part ? .083 : .3)
    if (mesh) group.add(mesh)
  }
  if (includeHardware) hardware(group, p, plan, window)
  movingParts(group, plan, window)
  changeRoute(group, 0)
  return group
}
