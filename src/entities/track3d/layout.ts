import type { TrackItem } from './types.ts'
import { kits } from './bearers.ts'
import { sets } from './bearerConcrete.ts'
import { makePlan, pitchFor, type Plan } from './turnoutPlan.ts'
import { projectFor, type Project } from './turnoutProjects.ts'

// Demonstration geometry for kits sold without a specific turnout drawing.
// Long-radius examples use illustrative spacing and do not specify a supply project.
function reference(item: TrackItem): Project {
  switch (item.sku) {
    case 'TM-0093': case 'TM-0094':
      return { ...projectFor('TM-0252'), code: '', length: 76.5, mark: 22, blade: 17 }
    case 'TM-0095': case 'TM-0096':
      return { ...projectFor('TM-0252'), code: '', length: 62, mark: 18, blade: 15 }
    case 'TM-0097': case 'TM-0098': return projectFor('TM-0252')
    case 'TM-0099': case 'TM-0100': return projectFor('TM-0271')
    case 'TM-0101': case 'TM-0102': return projectFor('TM-0258')
    case 'TM-0103': case 'TM-0104': return projectFor('TM-0256')
    case 'TM-0924': return { ...projectFor('TM-0271'), code: '', length: 1.18 }
    case 'TM-0111': return { ...projectFor('TM-0253'), profile: 65, code: '', foundation: 'concrete' }
    case 'TM-0114': return projectFor('TM-0273')
    case 'TM-0126': return projectFor('TM-0254')
    case 'TM-0923': return projectFor('TM-0250')
    default: return projectFor(item.sku)
  }
}

function straight(p: Project): Plan {
  const plan = makePlan(projectFor('TM-0271'))
  return { ...plan, rods: [], toe: 0, frog: 0, paths: [],
    rails: [-1, 1].map(side => ({ start: 0, end: p.length, z: () => side * (p.gauge + plan.head) / 2 })) }
}

export type Row = { x: number; z: number; length: number; seats: number[] }
export const positions = (plan: Plan, x: number) => plan.rails.filter(r => x >= r.start && x <= r.end)
  .flatMap(r => r.shift ? [r.z(x), r.z(x) + r.shift(x)] : [r.z(x)]).sort((a,b) => a-b)

export function layout(item: TrackItem) {
  if (item.condition !== 'new') throw new Error('Для просмотра требуется новый товар')
  const p = reference(item)
  const solo = item.sku === 'TM-0924'
  const plan = solo ? straight(p) : makePlan(p)
  const kit = kits.find(k => k.sku.includes(item.sku))
  const isKit = item.family !== 'turnout'
  const concrete = p.foundation === 'concrete'
  const narrow = p.gauge < 1
  const first = !kit || kit.sku[0] === item.sku
  const sizes = kit?.counts.flatMap((n,i) => Array<number>(n).fill(3+i*.25))
  const series = sets[item.sku as keyof typeof sets]?.lengths
  const count = solo ? 1 : sizes?.length ?? Math.round(p.length / pitchFor(p))
  const pitch = p.length / count
  const rows: Row[] = []
  const clearance = narrow ? .32 : .57
  const thickness = concrete ? .185 : narrow ? .13 : first ? .18 : .16
  const double = ['scissors','crossover'].includes(p.layout)
  for (let i=0; i<count; i++) {
    const x = (i+.5)*pitch
    const seats = positions(plan,x)
    // Parallel tracks can have separate bearers. Shared members span both
    // tracks only where the connecting rails bring the seats together.
    for (let j=0; j<seats.length; j++) {
      const start = j
      while (j+1<seats.length && (!double || seats[j+1]-seats[j] < p.gauge/2 + 2*clearance)) j++
      const low = seats[start], high = seats[j]
      const needed = high-low+2*clearance
      const length = solo ? 4.5 : sizes?.[i] ?? (series ?
        (p.layout === 'trap' ? series[Math.round(i*(series.length-1)/(count-1))] :
          series.find(s => s >= needed) ?? Math.ceil(needed*10)/10) :
        Math.ceil(needed*20)/20)
      const z = solo ? length/2-1.35 : (low+high)/2
      rows.push({ x, z, length, seats: seats.slice(start,j+1) })
    }
  }
  const min = Math.min(...rows.map(r=>r.z-r.length/2))
  const max = Math.max(...rows.map(r=>r.z+r.length/2))
  const middle = (x: number) => {
    const s = positions(plan, Math.max(0, Math.min(x,p.length)))
    return solo ? rows[0].z : s.length ? (s[0]+s[s.length-1])/2 : 0
  }
  const primary = p.layout === 'scissors' ? -2.65 : p.layout === 'crossover' ? -2.116 : 0
  const frog = p.layout === 'scissors' ? p.length/2 : plan.frog
  const nose = plan.rails.find(r=> r.part === 'nose' && Math.abs(r.start-frog)<.6)
  const frogZ = p.layout === 'scissors' ? 0 : nose?.z(nose.start) ?? middle(frog)
  const steps = solo ? ['Подкладки','Рельсы','Крепления'] :
    p.layout === 'trap' ? ['Подкладки','Рамные рельсы','Остряк и тяга','Крепления'] :
    ['Подкладки','Наружные рельсы','Остряки и тяга','Соединительные рельсы','Крестовина и контррельсы','Крепления']
  return { item, p, plan, rows, pitch, min, max, primary, middle, frog, frogZ,
    isKit, solo, first, concrete, thickness, narrow, double, steps }
}
export type Layout = ReturnType<typeof layout>
