import { fastenings, type Fastening } from '../fastenings/registry.ts'
import { beamConnections, type BeamConnection } from './crane-options.ts'
import { composition } from '../fastenings/composition.ts'

export type Part = { id: string; count: number; name: string; note: string }
export type Example = {
  id: string
  rail: string
  label: string
  title: string
  description: string
  parts: Part[]
  focus: string
}
export type Connection = BeamConnection | Example & (
  | { kind: 'support'; fastening: Fastening }
  | { kind: 'joint'; end: string; plate: string; bolt: string; nut: string; holes: number }
)

function support(f: Fastening): Connection {
  const parts = composition(f).map(p => ({
    id: p.key === 11 ? 'rail' : String(p.key), name: p.name, note: p.note, count: p.key === 11 ? 1 : p.count,
  }))
  parts.push({ id: 'sleeper', count: 1, name: f.support, note: 'Шпала служит опорой для скрепления и рельса. Показан фрагмент.' })
  return {
    id: f.slug, kind: 'support', fastening: f, rail: f.rail, label: f.name, title: f.name + ' · ' + f.support,
    description: f.description, parts, focus: String(f.focus),
  }
}

// ГОСТ 33184-2014. Для каждой марки показаны только исполнения с подходящей схемой отверстий.
function joint(rail: 'Р50' | 'Р65' | 'Р75', plate: '1Р50' | '1Р65' | '2Р65'): Connection {
  const light = rail === 'Р50'
  const thread = light ? 'М24' : 'М27'
  const bolt = light ? 'М24×150' : 'М27×160'
  const holes = plate === '2Р65' ? 4 : 6
  const label = rail + ' · ' + plate
  const end = 'otverstiya-r' + rail.slice(1)
  const code = plate.replace('Р', 'r')
  const plateId = 'nakladka-' + code
  return {
    kind: 'joint', id: 'styk-r' + rail.slice(1) + '-' + code, rail, end, plate: plateId,
    bolt: light ? 'bolt-m24x150' : 'bolt-m27x160', nut: light ? 'gaika-m24' : 'gaika-m27',
    holes, label, title: label + ' · ' + holes + ' ' + (holes === 4 ? 'болта' : 'болтов'),
    description: 'Две накладки соединяют концы рельсов. Каждый болт проходит через обе накладки и шейку рельса.' +
      (holes === 4 ? ' В этом примере у каждого торца задействованы два отверстия из трёх.' : ''),
    focus: 'plates',
    parts: [
      { id: 'rail', count: 2, name: 'Рельсы ' + rail, note: 'Между торцами виден зазор. На каждый рельс приходится по ' + holes / 2 + ' болта.' },
      { id: 'plates', count: 2, name: 'Накладки ' + plate, note: 'Пара накладок охватывает стык с двух сторон. Напротив круглого отверстия одной накладки находится овальное отверстие другой.' },
      { id: 'bolts', count: holes, name: 'Болты ' + bolt, note: 'Овальный подголовок входит в овальное отверстие накладки. Головки соседних болтов расположены с разных сторон рельса.' },
      { id: 'washers', count: holes, name: 'Пружинные шайбы', note: 'На каждом болте между гайкой и накладкой показана пружинная шайба.' },
      { id: 'nuts', count: holes, name: 'Гайки ' + thread, note: 'Гайка навинчена на резьбовой конец болта. Вместе с головкой болта она стягивает накладки.' },
    ],
  }
}

const supports = fastenings.map(support)
const joints = [
  joint('Р65','1Р65'), joint('Р65','2Р65'), joint('Р50','1Р50'),
  joint('Р75','1Р65'), joint('Р75','2Р65'),
]
const kits: Record<string, string> = {
  'uzel-kb65': 'kb-65', 'uzel-ars4': 'ars-4', 'uzel-zhbr65psh': 'zhbr-65psh',
  'podkladka-kb65': 'kb-65', 'podkladka-kb50': 'kb-50',
  'podkladka-kd65': 'kd-65', 'podkladka-kd50': 'kd-50',
}
export function connectionsFor(slug: string, welded = false) {
  const rail = /^rels-r(50|65|75)$/.exec(slug)?.[1]
  if (rail) return [...supports, ...joints].filter(c => c.rail === 'Р' + rail && !(welded && c.kind === 'joint'))
  if (slug.startsWith('rels-')) return beamConnections.filter(c => c.slug === slug)
  if (kits[slug]) return supports.filter(c => c.id === kits[slug])
  return joints.filter(c => c.kind === 'joint' && [c.plate, c.end, c.bolt, c.nut].includes(slug))
}

export function initialPart(c: Connection, slug: string) {
  if (c.kind === 'support') return slug.startsWith('podkladka-') ? '2' : c.focus
  if (c.kind !== 'joint') return c.focus
  if (c.bolt === slug) return 'bolts'
  if (c.nut === slug) return 'nuts'
  if (c.end === slug) return 'rail'
  return c.focus
}
