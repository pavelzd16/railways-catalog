import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape } from 'three'
import { loadGlb } from '../../entities/drawings/model-scene.ts'
import { readContour } from '../fastenings/profiles.ts'
import type { Connection } from './options.ts'

type Joint = Extract<Connection, { kind: 'joint' }>
export type AssetUrl = (id: string, type: 'svg' | 'glb') => string

// Схематическая разрезная шайба, без имитации усилия затяжки.
function washer(light: boolean) {
  const shape = new Shape()
  const inner = light ? 13 : 14.5, outer = light ? 21 : 24
  shape.absarc(0, 0, outer, .08, 2*Math.PI-.08, false)
  shape.absarc(0, 0, inner, 2*Math.PI-.08, .08, true)
  shape.closePath()
  return new Mesh(new ExtrudeGeometry(shape, { depth: 6, bevelEnabled: false, curveSegments: 38 }),
    new MeshStandardMaterial({ color: 0xb4bdc5, metalness: .63, roughness: .37 }))
}

type Drilling = { centresMm: number[]; lengthMm: number; axisMm: number }
function drilling(group: Group): Drilling {
  const data = group.children[0]?.children[0]?.userData
  if (!data?.centresMm || !data.lengthMm || !data.axisMm) throw Error('Нет схемы отверстий')
  return data as Drilling
}

export function buildJoint(example: Joint, end: Group, plate: Group, bolt: Group, nut: Group) {
  const rail = drilling(end), bar = drilling(plate)
  const light = example.rail === 'Р50'
  const axes = bar.centresMm.map(x => x-bar.lengthMm/2)
  const perEnd = example.holes/2
  const gap = axes[perEnd] - rail.centresMm[0]
  if (axes.length !== example.holes || gap < 0 || !axes.every((x,i) => {
    const j = i < perEnd ? perEnd-1-i : i-perEnd
    return Math.abs(Math.abs(x)-gap-rail.centresMm[j]) < .01
  })) throw Error('Оси накладок и рельсов не совпадают')
  // Посадка по наклонным контактным граням упрощённых моделей, в мм.
  // Приподнимаем ось болта в пределах зазора в отверстии рельса.
  const [offset, lift, flat] = light ? [17.1, .5, 40] : example.rail === 'Р75' ? [18.6, .86, 43] : [17.4, .74, 43]
  const axis = rail.axisMm + lift, seat = offset + flat
  const root = new Group()
  root.scale.setScalar(.001)
  root.userData.joint = true
  const ring = washer(light)
  function piece(id: string, original: Group | Mesh, x: number, y: number, z: number,
    delta: number[], range: number[]) {
    const obj = original.clone()
    if (original !== ring) obj.scale.setScalar(1000) // исходные GLB в метрах
    obj.position.set(x, y, z)
    obj.userData = { part: id, explode: delta, range, single: original === bolt || original === nut || original === ring }
    root.add(obj)
    return obj
  }
  for (const sign of [-1, 1]) {
    const yaw = sign === 1 ? 0 : Math.PI
    piece('rail', end, sign*(rail.lengthMm/2 + gap), 0, 0, [sign*100,0,0],[.82,1]).rotation.y = yaw
    // Поворот второй накладки меняет местами круглые и овальные отверстия.
    piece('plates', plate, 0, axis-bar.axisMm, sign*offset, [0,0,sign*137],[.55,.9]).rotation.y = yaw
  }
  axes.forEach((x,i) => {
    const s = i%2 ? 1 : -1
    piece('bolts', bolt, x, axis, s*seat, [0,0,s*340],[.2,.56]).rotation.set(Math.PI/2, s*Math.PI/2, 0, 'YXZ')
    piece('washers', ring, x, axis, -s*seat, [0,0,-s*268],[.09,.29]).rotation.y = s === 1 ? Math.PI : 0
    piece('nuts', nut, x, axis, -s*(seat+6), [0,0,-s*378],[0,.24]).rotation.x = -s*Math.PI/2
  })
  return root
}

export async function buildConnection(example: Connection, signal: AbortSignal, url: AssetUrl) {
  if (example.kind === 'joint') {
    const [end, plate, bolt, nut] = await Promise.all([example.end, example.plate, example.bolt, example.nut]
      .map(id => loadGlb(url(id, 'glb'), signal)))
    signal.throwIfAborted()
    return buildJoint(example, end, plate, bolt, nut)
  }
  if (example.kind === 'plates' || example.kind === 'clip') {
    const [{ buildBeam }, rail] = await Promise.all([
      import('./beam.ts'), loadGlb(url(example.slug, 'glb'), signal),
    ])
    signal.throwIfAborted()
    return buildBeam(example, rail)
  }
  const light = example.rail === 'Р50'
  const [module, response] = await Promise.all([
    import('../fastenings/assembly.js'),
    fetch(url(light ? 'rels-r50-kontur' : 'rels-r65-kontur', 'svg'), { signal }),
  ])
  if (!response.ok) throw Error('Не удалось загрузить профиль')
  const contour = readContour(await response.text(), light ? 152 : 180)
  signal.throwIfAborted()
  const { root, parts } = module.fasteningParts(example.id, contour)
  root.scale.setScalar(.001)
  root.children[0].userData = { part: 'sleeper', explode: [0,0,0] }
  for (const {n, obj, diff} of parts) {
    obj.userData = { part: n === 11 ? 'rail' : String(n), explode: diff.toArray() }
  }
  return root
}
